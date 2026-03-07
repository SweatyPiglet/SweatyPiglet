"""
Serial Startup Agent Team
=========================
Orchestrates a crew of sub-agents to rapidly evaluate startup concepts.
If a concept isn't profitable, the team pivots to the next.

Architecture
------------
- 3 evaluation lanes run in PARALLEL each cycle (horse-racing)
- market-validator uses live WebSearch for real data
- mvp-builder scaffolds actual code files when a concept wins
- Every verdict is appended to deal_log.json
- Human must approve before scaffolding begins

Sub-agents
----------
- idea-scout       : Generates startup concepts
- market-validator : Live web research — competition, demand, TAM
- revenue-analyst  : Unit economics, LTV/CAC, time to $10k MRR
- mvp-builder      : Writes real project files (Write + Bash)

Usage
-----
    pip install claude-agent-sdk
    export ANTHROPIC_API_KEY=sk-...
    python startup_team.py

    # More pivot cycles
    python startup_team.py --cycles 5
"""

import anyio
import argparse
import json
import os
import re
from datetime import datetime, timezone

from claude_agent_sdk import (
    query,
    ClaudeAgentOptions,
    AgentDefinition,
    ResultMessage,
)

DEAL_LOG_PATH = "deal_log.json"
MVP_OUTPUT_DIR = "mvp_output"

# ── Prompts ───────────────────────────────────────────────────────────────────

EVALUATOR_PROMPT = """
You are a fast startup evaluator. You will receive ONE concept to score.

Steps (do them in order):
1. Pass the concept to market-validator  → get MARKET SCORE /10
2. Pass the concept to revenue-analyst   → get PROFIT SCORE /10

Output EXACTLY this block (no extra lines inside it):
CONCEPT: <name>
MARKET SCORE: <n>/10
PROFIT SCORE: <n>/10
COMBINED: <sum>/20
SUMMARY: <two sentences on why it scored this way>
"""

IDEA_SCOUT_PROMPT = """
You are a startup idea generator. Produce ONE specific startup concept:
- Name (2-4 words)
- Problem it solves (1 sentence)
- Target customer (1 sentence)
- Core value proposition (1 sentence)
- Monetization model (e.g. SaaS $29/mo, marketplace 5% take rate)

Requirements:
- Buildable as MVP in 2 weeks
- Targets an underserved niche
- Immediately monetizable
"""

MARKET_VALIDATOR_PROMPT = """
You are a market research expert with live web access. Given a startup concept:
1. Search for the top 3 competitors — find their actual pricing pages and note weaknesses.
2. Search for demand signals: relevant subreddits, job postings, Google Trends proxies,
   or recent news/funding rounds in the space.
3. Estimate TAM/SAM in USD, citing any sources you find.
4. Find at least one data point on customer willingness to pay (forum posts, competitor
   pricing, survey results, etc.).

Use WebSearch actively — do not rely on training-data assumptions when you can verify.
Cite URLs inline (e.g. "competitor X charges $49/mo — <url>").

End with a MARKET SCORE from 1–10.
Be concise — 300 words max.
"""

REVENUE_ANALYST_PROMPT = """
You are an early-stage startup financial analyst. Given a concept + market data:
1. Estimate CAC (customer acquisition cost)
2. Estimate LTV (lifetime value)
3. LTV/CAC ratio
4. Months to $10k MRR at a realistic growth rate
5. Gross margin estimate

End with a PROFIT SCORE from 1–10 based on unit economics.
Be specific with numbers. Under 150 words.
"""

MVP_BUILDER_PROMPT = """
You are a technical co-founder scaffolding an APPROVED startup. Use your tools to
create a real, runnable project in the current directory RIGHT NOW.

Steps:
1. Write README.md — concept overview, tech stack, setup steps, required env vars
2. Write the main entry point (app.py / index.ts — pick the simplest path to revenue)
3. Write the package manifest (requirements.txt or package.json)
4. Run: git init && git add -A && git commit -m "Initial scaffold"

Rules:
- B2B SaaS → Python + FastAPI + Stripe
- Consumer app → Next.js + Supabase + Stripe
- Keep files small and actually runnable; no TODO placeholders
- Create real files — do not just describe what you would do
"""

# ── Shared agent definitions ──────────────────────────────────────────────────

EVAL_AGENTS = {
    "idea-scout": AgentDefinition(
        description="Generates creative, immediately-buildable startup concepts.",
        prompt=IDEA_SCOUT_PROMPT,
        tools=[],
    ),
    "market-validator": AgentDefinition(
        description="Validates market size, competition, and demand using live web search.",
        prompt=MARKET_VALIDATOR_PROMPT,
        tools=["WebSearch"],
    ),
    "revenue-analyst": AgentDefinition(
        description="Estimates unit economics, LTV/CAC, and path to profitability.",
        prompt=REVENUE_ANALYST_PROMPT,
        tools=[],
    ),
}

# ── Helpers ───────────────────────────────────────────────────────────────────

def _int(text: str, label: str) -> int:
    m = re.search(rf"{label}\s*SCORE\s*:\s*(\d+)", text, re.IGNORECASE)
    return int(m.group(1)) if m else 0


def _field(text: str, field: str) -> str:
    m = re.search(rf"^{field}\s*:\s*(.+)$", text, re.IGNORECASE | re.MULTILINE)
    return m.group(1).strip() if m else ""


def load_deal_log() -> list:
    if os.path.exists(DEAL_LOG_PATH):
        with open(DEAL_LOG_PATH) as f:
            return json.load(f)
    return []


def append_deal(entry: dict) -> None:
    log = load_deal_log()
    log.append(entry)
    with open(DEAL_LOG_PATH, "w") as f:
        json.dump(log, f, indent=2)
    print(f"  [deal_log.json — {len(log)} entries]")


def human_checkpoint(concept: str) -> bool:
    print(f"\n{'─'*50}")
    print(f"  HUMAN CHECKPOINT — concept: {concept}")
    print(f"  Scores passed. Approve scaffold? [y/N] ", end="", flush=True)
    return input().strip().lower() == "y"

# ── Agent runners ─────────────────────────────────────────────────────────────

async def evaluate_lane(slot: int, avoid: list[str]) -> dict:
    """One parallel lane: generate a concept + validate it."""
    avoid_note = (
        f"\nDo NOT generate any of these already-rejected concepts: {', '.join(avoid)}"
        if avoid else ""
    )
    prompt = f"[Lane {slot}] Generate and evaluate a new startup concept.{avoid_note}"

    text = ""
    async for msg in query(
        prompt=prompt,
        options=ClaudeAgentOptions(
            allowed_tools=["Agent"],
            system_prompt=EVALUATOR_PROMPT,
            model="claude-opus-4-6",
            max_turns=14,
            agents=EVAL_AGENTS,
        ),
    ):
        if isinstance(msg, ResultMessage):
            text = msg.result

    market = _int(text, "MARKET")
    profit = _int(text, "PROFIT")
    return {
        "slot": slot,
        "concept": _field(text, "CONCEPT") or f"Lane-{slot}",
        "market_score": market,
        "profit_score": profit,
        "combined": market + profit,
        "text": text,
    }


async def scaffold_mvp(concept: str, cycle: int) -> None:
    """Run mvp-builder with Write + Bash in a dedicated output directory."""
    safe = re.sub(r"[^\w]", "_", concept[:30])
    output_dir = os.path.join(MVP_OUTPUT_DIR, f"cycle_{cycle}_{safe}")
    os.makedirs(output_dir, exist_ok=True)
    print(f"\n  Scaffolding into ./{output_dir} ...")

    async for msg in query(
        prompt=f"Scaffold the MVP for: {concept}",
        options=ClaudeAgentOptions(
            allowed_tools=["Write", "Bash"],
            system_prompt=MVP_BUILDER_PROMPT,
            model="claude-opus-4-6",
            max_turns=15,
            cwd=output_dir,
            permission_mode="acceptEdits",
        ),
    ):
        if isinstance(msg, ResultMessage):
            preview = msg.result[:300].replace("\n", " ")
            print(f"  mvp-builder: {preview}...")

    print(f"  Files written to ./{output_dir}")

# ── Main loop ─────────────────────────────────────────────────────────────────

async def run_cycle(cycle_num: int, pivoted: list[str]) -> tuple[dict, bool]:
    """Horse-race 3 lanes in parallel, return (winner, is_go)."""
    lanes: list[dict] = []

    async with anyio.create_task_group() as tg:
        async def run(slot: int) -> None:
            result = await evaluate_lane(slot, pivoted)
            lanes.append(result)

        for s in range(1, 4):
            tg.start_soon(run, s)

    lanes.sort(key=lambda r: r["slot"])

    # Print race table
    print(f"\n  {'LANE':<6} {'CONCEPT':<32} {'MKT':>4} {'REV':>4} {'TOT':>4}")
    print(f"  {'─'*6} {'─'*32} {'─'*4} {'─'*4} {'─'*4}")
    for r in lanes:
        tag = " ✗" if r["concept"] in pivoted else ""
        print(f"  {r['slot']:<6} {r['concept'][:32]:<32} {r['market_score']:>4} {r['profit_score']:>4} {r['combined']:>4}{tag}")

    candidates = [r for r in lanes if r["concept"] not in pivoted]
    winner = max(candidates or lanes, key=lambda r: r["combined"])
    is_go = winner["market_score"] >= 6 and winner["profit_score"] >= 6

    return winner, is_go


async def main(max_cycles: int = 3) -> None:
    pivoted: list[str] = []

    print("=" * 60)
    print("  SERIAL STARTUP TEAM  —  race · validate · pivot")
    print("=" * 60)

    for cycle in range(1, max_cycles + 1):
        print(f"\n{'═'*60}")
        print(f"  CYCLE {cycle}/{max_cycles}  —  racing 3 concepts in parallel")
        print(f"{'═'*60}")

        winner, is_go = await run_cycle(cycle, pivoted)
        verdict = "GO" if is_go else "PIVOT"

        print(f"\n  Winner : {winner['concept']}")
        print(f"  Scores : market {winner['market_score']}/10  profit {winner['profit_score']}/10")
        print(f"  Verdict: {verdict}")

        # ── Persist ──
        append_deal({
            "cycle": cycle,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "concept": winner["concept"],
            "market_score": winner["market_score"],
            "profit_score": winner["profit_score"],
            "combined": winner["combined"],
            "verdict": verdict,
        })

        if is_go:
            # ── Human checkpoint ──
            if human_checkpoint(winner["concept"]):
                await scaffold_mvp(winner["concept"], cycle)
                print(f"\n✓ MVP scaffolded. Check ./{MVP_OUTPUT_DIR}/")
            else:
                print("  Scaffold skipped — marking as pivot.")
                pivoted.append(winner["concept"])
                if cycle < max_cycles:
                    print(f"\n↺ Continuing ({len(pivoted)} ruled out)...")
                    continue
            break

        pivoted.append(winner["concept"])
        if cycle < max_cycles:
            print(f"\n↺ Pivoting ({len(pivoted)} ruled out so far)...")
        else:
            print(f"\n✗ Reached max cycles ({max_cycles}). Use --cycles to extend.")

    print("\n" + "=" * 60)
    print("  SESSION COMPLETE")
    log = load_deal_log()
    print(f"  Deal log: {DEAL_LOG_PATH} ({len(log)} total entries)")
    print("=" * 60)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serial startup agent team")
    parser.add_argument("--cycles", type=int, default=3,
                        help="Max pivot cycles before stopping (default: 3)")
    args = parser.parse_args()
    anyio.run(main, args.cycles)
