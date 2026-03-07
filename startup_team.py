"""
Serial Startup Agent Team
=========================
Orchestrates a crew of sub-agents to rapidly evaluate startup concepts.
If a concept isn't profitable, the team pivots to the next.

Architecture
------------
- 3 evaluation lanes run in PARALLEL each cycle (horse-racing)
- market-validator uses live WebSearch for real data
- tech-assessor scores build complexity and time-to-ship
- mvp-builder scaffolds actual code files when a concept wins
- pitch-writer generates an investor-ready pitch after scaffold
- Every verdict is appended to deal_log.json
- Human must approve before scaffolding begins

Sub-agents
----------
- idea-scout       : Generates startup concepts
- market-validator : Live web research — competition, demand, TAM
- revenue-analyst  : Unit economics, LTV/CAC, time to $10k MRR
- tech-assessor    : Build complexity, time-to-ship, tech risk
- mvp-builder      : Writes real project files (Write + Bash)
- pitch-writer     : Generates investor pitch outline after scaffold

Usage
-----
    pip install claude-agent-sdk
    export ANTHROPIC_API_KEY=sk-...
    python startup_team.py

    # More pivot cycles
    python startup_team.py --cycles 5

    # Focus on a specific vertical
    python startup_team.py --domain fintech

    # Resume from a previous run (skips already-evaluated concepts)
    python startup_team.py --resume

    # Pretty-print the deal log as a table
    python startup_team.py --report

    # Dry run — no API calls, mock scores, tests the loop end-to-end
    python startup_team.py --dry-run
    python startup_team.py --dry-run --cycles 5 --resume --report
"""

import anyio
import argparse
import json
import os
import random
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
GO_THRESHOLD = 18  # out of 30 (min 6 per axis enforced separately)

# ── Prompts ───────────────────────────────────────────────────────────────────

EVALUATOR_PROMPT = """
You are a fast startup evaluator. You will receive ONE concept to score.

Steps (do them in order):
1. Pass the concept to idea-scout to sharpen the concept description
2. Pass the sharpened concept to market-validator  → get MARKET SCORE /10
3. Pass the sharpened concept to revenue-analyst   → get PROFIT SCORE /10
4. Pass the sharpened concept to tech-assessor     → get TECH SCORE /10

Output EXACTLY this block (no extra lines inside it):
CONCEPT: <name>
MARKET SCORE: <n>/10
PROFIT SCORE: <n>/10
TECH SCORE: <n>/10
COMBINED: <sum>/30
SUMMARY: <two sentences on why it scored this way>
"""

IDEA_SCOUT_PROMPT_BASE = """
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

TECH_ASSESSOR_PROMPT = """
You are a senior technical co-founder assessing build feasibility. Given a startup concept:
1. Identify the 3 hardest technical problems to solve
2. Estimate total engineering hours for a solo founder MVP
3. List required third-party services/APIs and their cost
4. Flag any regulatory or compliance risks (HIPAA, GDPR, PCI-DSS, etc.)
5. Rate the technical moat: is this defensible or easily cloned?

Scoring guide:
- 8-10: Simple CRUD/integration; buildable in < 2 weeks; no compliance burden; real moat
- 5-7 : Moderate complexity; 2-4 weeks; manageable compliance; some differentiation
- 1-4 : Hard ML/hardware/regulatory problem; months to ship; easily commoditised

End with a TECH SCORE from 1–10.
Under 150 words.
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

PITCH_WRITER_PROMPT = """
You are a seed-stage investor pitch expert. Given a startup concept that has already
been validated and scaffolded, produce a concise investor pitch outline:

1. One-liner (elevator pitch, max 15 words)
2. Problem (2 sentences)
3. Solution (2 sentences)
4. Market size (TAM / SAM with source)
5. Business model (pricing, unit economics)
6. Why now (market timing, tailwinds)
7. Unfair advantage (moat, founder fit)
8. Ask (amount, use of funds if seed)

Format as a clean markdown document.
Keep it punchy — investors read hundreds of these.
"""

# ── Shared agent definitions ──────────────────────────────────────────────────

def make_eval_agents(domain: str | None) -> dict[str, AgentDefinition]:
    idea_prompt = IDEA_SCOUT_PROMPT_BASE
    if domain:
        idea_prompt += f"\nFocus specifically on the **{domain}** vertical.\n"
    return {
        "idea-scout": AgentDefinition(
            description="Sharpens startup concepts into a tight one-pager.",
            prompt=idea_prompt,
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
        "tech-assessor": AgentDefinition(
            description=(
                "Assesses build complexity, time-to-ship, tech risk, and defensibility."
            ),
            prompt=TECH_ASSESSOR_PROMPT,
            tools=[],
        ),
    }


POST_GO_AGENTS: dict[str, AgentDefinition] = {
    "pitch-writer": AgentDefinition(
        description="Writes a concise seed-stage investor pitch outline.",
        prompt=PITCH_WRITER_PROMPT,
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


def human_checkpoint(concept: str, dry_run: bool = False) -> bool:
    print(f"\n{'─'*50}")
    print(f"  HUMAN CHECKPOINT — concept: {concept}")
    if dry_run:
        print("  (dry-run) Auto-skipping scaffold.")
        return False
    print(f"  Scores passed. Approve scaffold? [y/N] ", end="", flush=True)
    try:
        return input().strip().lower() == "y"
    except EOFError:
        print("n  (non-interactive — defaulting to skip)")
        return False


def print_report() -> None:
    """Pretty-print deal_log.json as a formatted table then exit."""
    log = load_deal_log()
    if not log:
        print(f"  No entries found in {DEAL_LOG_PATH}")
        return

    W = 70
    print("=" * W)
    print(f"  DEAL LOG REPORT  —  {DEAL_LOG_PATH}  ({len(log)} entries)")
    print("=" * W)
    hdr = f"  {'#':>3}  {'CYC':>3}  {'CONCEPT':<30}  {'MKT':>3}  {'REV':>3}  {'TEC':>3}  {'TOT':>3}  {'VERDICT':<7}"
    print(hdr)
    print("  " + "─" * (W - 2))
    for i, e in enumerate(log, 1):
        ts = e.get("timestamp", "")[:10]
        verdict = e.get("verdict", "")
        tag = "✓ GO  " if verdict == "GO" else "✗ PIVOT"
        print(
            f"  {i:>3}  {e.get('cycle', '?'):>3}  "
            f"{e.get('concept', '')[:30]:<30}  "
            f"{e.get('market_score', 0):>3}  "
            f"{e.get('profit_score', 0):>3}  "
            f"{e.get('tech_score', 0):>3}  "
            f"{e.get('combined', 0):>3}  "
            f"{tag}  {ts}"
        )
    print("=" * W)


def resume_state() -> tuple[list[str], int]:
    """Return (pivoted concept names, next cycle number) from deal_log."""
    log = load_deal_log()
    if not log:
        return [], 1
    concepts = [e["concept"] for e in log]
    next_cycle = max(e.get("cycle", 0) for e in log) + 1
    return concepts, next_cycle

# ── Dry-run mocks ────────────────────────────────────────────────────────────

_DRY_RUN_CONCEPTS = [
    "AI Invoice Tracker", "Compliance Copilot", "Micro-SaaS Launcher",
    "Churn Predictor Pro", "API Cost Guard", "Niche Job Board Kit",
    "Solo Founder CRM", "Waitlist Engine", "B2B Referral Rails",
    "DocuSign Rival Lite",
]
_dry_run_used: list[str] = []


def _mock_lane(slot: int, avoid: list[str]) -> dict:
    """Return a deterministic-ish mock evaluation result without any API call."""
    pool = [c for c in _DRY_RUN_CONCEPTS if c not in avoid and c not in _dry_run_used]
    if not pool:
        pool = _DRY_RUN_CONCEPTS  # exhausted; allow repeats
    concept = pool[slot % len(pool)]
    _dry_run_used.append(concept)
    rng = random.Random(concept + str(slot))
    m, p, t = rng.randint(4, 10), rng.randint(4, 10), rng.randint(4, 10)
    print(f"  [Lane {slot}] (dry-run) mock concept: {concept}  MKT={m} REV={p} TEC={t}", flush=True)
    return {
        "slot": slot,
        "concept": concept,
        "market_score": m,
        "profit_score": p,
        "tech_score":   t,
        "combined": m + p + t,
        "text": f"CONCEPT: {concept}\nMARKET SCORE: {m}/10\nPROFIT SCORE: {p}/10\nTECH SCORE: {t}/10",
    }


# ── Agent runners ─────────────────────────────────────────────────────────────

# Shared print lock so parallel lanes don't interleave output lines
_print_lock: anyio.abc.Lock | None = None


def _progress(slot: int, text: str) -> None:
    """Print a live progress line from a lane, prefixed by lane number."""
    snippet = text.strip()[:100].replace("\n", " ")
    if snippet:
        print(f"  [Lane {slot}] {snippet}", flush=True)


async def evaluate_lane(slot: int, avoid: list[str], eval_agents: dict, dry_run: bool = False) -> dict:
    """One parallel lane: generate a concept + validate it across three axes."""
    if dry_run:
        await anyio.sleep(0.05 * slot)  # slight stagger so output is readable
        return _mock_lane(slot, avoid)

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
            max_turns=20,
            agents=eval_agents,
        ),
    ):
        if isinstance(msg, ResultMessage):
            text = msg.result
        else:
            # Live progress: emit any streamed text as a brief update
            raw = ""
            if hasattr(msg, "content") and isinstance(msg.content, list):
                for block in msg.content:
                    if hasattr(block, "text"):
                        raw += block.text
            elif hasattr(msg, "text"):
                raw = msg.text
            elif hasattr(msg, "result"):
                raw = msg.result
            if raw:
                async with _print_lock:
                    _progress(slot, raw)

    market = _int(text, "MARKET")
    profit = _int(text, "PROFIT")
    tech   = _int(text, "TECH")
    return {
        "slot": slot,
        "concept": _field(text, "CONCEPT") or f"Lane-{slot}",
        "market_score": market,
        "profit_score": profit,
        "tech_score":   tech,
        "combined": market + profit + tech,
        "text": text,
    }


async def scaffold_mvp(concept: str, cycle: int, dry_run: bool = False) -> str:
    """Run mvp-builder with Write + Bash in a dedicated output directory."""
    safe = re.sub(r"[^\w]", "_", concept[:30])
    output_dir = os.path.join(MVP_OUTPUT_DIR, f"cycle_{cycle}_{safe}")
    os.makedirs(output_dir, exist_ok=True)
    print(f"\n  Scaffolding into ./{output_dir} ...")
    if dry_run:
        print("  (dry-run) Skipping mvp-builder API call — no files written.")
        return output_dir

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
    return output_dir


async def write_pitch(concept: str, output_dir: str, dry_run: bool = False) -> None:
    """Run pitch-writer and save the pitch to the scaffold directory."""
    print(f"\n  Generating investor pitch for: {concept} ...")
    if dry_run:
        print("  (dry-run) Skipping pitch-writer API call.")
        return
    pitch_text = ""
    async for msg in query(
        prompt=f"Write an investor pitch for: {concept}",
        options=ClaudeAgentOptions(
            allowed_tools=["Agent"],
            model="claude-opus-4-6",
            max_turns=6,
            agents=POST_GO_AGENTS,
        ),
    ):
        if isinstance(msg, ResultMessage):
            pitch_text = msg.result

    if pitch_text:
        pitch_path = os.path.join(output_dir, "PITCH.md")
        with open(pitch_path, "w") as f:
            f.write(f"# Investor Pitch — {concept}\n\n")
            f.write(pitch_text)
        print(f"  Pitch saved to ./{pitch_path}")

# ── Main loop ─────────────────────────────────────────────────────────────────

async def run_cycle(
    cycle_num: int,
    pivoted: list[str],
    eval_agents: dict,
    dry_run: bool = False,
) -> tuple[dict, bool]:
    """Horse-race 3 lanes in parallel, return (winner, is_go)."""
    lanes: list[dict] = []

    async with anyio.create_task_group() as tg:
        async def run(slot: int) -> None:
            result = await evaluate_lane(slot, pivoted, eval_agents, dry_run)
            lanes.append(result)

        for s in range(1, 4):
            tg.start_soon(run, s)

    lanes.sort(key=lambda r: r["slot"])

    # Print race table
    print(f"\n  {'LANE':<6} {'CONCEPT':<32} {'MKT':>4} {'REV':>4} {'TEC':>4} {'TOT':>4}")
    print(f"  {'─'*6} {'─'*32} {'─'*4} {'─'*4} {'─'*4} {'─'*4}")
    for r in lanes:
        tag = " ✗" if r["concept"] in pivoted else ""
        print(
            f"  {r['slot']:<6} {r['concept'][:32]:<32} "
            f"{r['market_score']:>4} {r['profit_score']:>4} "
            f"{r['tech_score']:>4} {r['combined']:>4}{tag}"
        )

    candidates = [r for r in lanes if r["concept"] not in pivoted]
    winner = max(candidates or lanes, key=lambda r: r["combined"])
    is_go = (
        winner["combined"] >= GO_THRESHOLD
        and winner["market_score"] >= 6
        and winner["profit_score"] >= 6
        and winner["tech_score"] >= 6
    )

    return winner, is_go


async def main(max_cycles: int, domain: str | None, resume: bool, dry_run: bool = False) -> None:
    global _print_lock
    _print_lock = anyio.Lock()

    eval_agents = make_eval_agents(domain)

    if resume:
        pivoted, start_cycle = resume_state()
        print(f"  Resuming: skipping {len(pivoted)} previously evaluated concept(s).")
        print(f"  Starting at cycle {start_cycle}.")
    else:
        pivoted, start_cycle = [], 1

    print("=" * 60)
    print("  SERIAL STARTUP TEAM  —  race · validate · pivot")
    print(f"  GO threshold: {GO_THRESHOLD}/30 (min 6 per axis)")
    if domain:
        print(f"  Domain filter: {domain}")
    if dry_run:
        print("  *** DRY RUN — no API calls, mock scores ***")
    print("=" * 60)

    for cycle in range(start_cycle, start_cycle + max_cycles):
        print(f"\n{'═'*60}")
        print(f"  CYCLE {cycle}  —  racing 3 concepts in parallel")
        print(f"{'═'*60}")

        winner, is_go = await run_cycle(cycle, pivoted, eval_agents, dry_run)
        verdict = "GO" if is_go else "PIVOT"

        print(f"\n  Winner : {winner['concept']}")
        print(
            f"  Scores : market {winner['market_score']}/10  "
            f"profit {winner['profit_score']}/10  "
            f"tech {winner['tech_score']}/10  "
            f"→ {winner['combined']}/30"
        )
        print(f"  Verdict: {verdict}")

        # ── Persist ──
        append_deal({
            "cycle": cycle,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "concept": winner["concept"],
            "market_score": winner["market_score"],
            "profit_score": winner["profit_score"],
            "tech_score":   winner["tech_score"],
            "combined": winner["combined"],
            "verdict": verdict,
            **({"domain": domain} if domain else {}),
        })

        if is_go:
            # ── Human checkpoint ──
            if human_checkpoint(winner["concept"], dry_run):
                output_dir = await scaffold_mvp(winner["concept"], cycle, dry_run)
                await write_pitch(winner["concept"], output_dir, dry_run)
                print(f"\n✓ MVP + pitch ready. Check ./{MVP_OUTPUT_DIR}/")
            else:
                print("  Scaffold skipped — marking as pivot.")
                pivoted.append(winner["concept"])
                cycle_rel = cycle - start_cycle + 1
                if cycle_rel < max_cycles:
                    print(f"\n↺ Continuing ({len(pivoted)} ruled out)...")
                    continue
            break

        pivoted.append(winner["concept"])
        cycle_rel = cycle - start_cycle + 1
        if cycle_rel < max_cycles:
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
    parser.add_argument(
        "--cycles", type=int, default=3,
        help="Max pivot cycles before stopping (default: 3)",
    )
    parser.add_argument(
        "--domain", type=str, default=None,
        help="Vertical to focus on (e.g. fintech, health, SaaS, edtech)",
    )
    parser.add_argument(
        "--resume", action="store_true",
        help="Load deal_log.json and skip already-evaluated concepts",
    )
    parser.add_argument(
        "--report", action="store_true",
        help="Pretty-print deal_log.json as a table and exit",
    )
    parser.add_argument(
        "--dry-run", action="store_true", dest="dry_run",
        help="Mock all API calls with random scores — no ANTHROPIC_API_KEY needed",
    )
    args = parser.parse_args()

    if args.report:
        print_report()
    else:
        anyio.run(main, args.cycles, args.domain, args.resume, args.dry_run)
