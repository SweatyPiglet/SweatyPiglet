"""
Serial Startup Agent Team
=========================
Team Leader (CEO) orchestrates a crew of sub-agents to rapidly evaluate
startup concepts. If a concept isn't profitable, the team pivots to the next.

Sub-agents
----------
- idea-scout       : Generates startup concepts
- market-validator : Checks market size, competition, demand
- mvp-builder      : Designs the leanest possible product
- revenue-analyst  : Estimates unit economics and path to profit

Usage
-----
    pip install claude-agent-sdk
    export ANTHROPIC_API_KEY=sk-...
    python startup_team.py

    # Run multiple pivot cycles (default: 3)
    python startup_team.py --cycles 5
"""

import anyio
import argparse
from claude_agent_sdk import (
    query,
    ClaudeAgentOptions,
    AgentDefinition,
    ResultMessage,
    SystemMessage,
)

TEAM_LEADER_PROMPT = """
You are the CEO of a lean serial startup team. Your mandate:

1. Pick ONE startup concept (use idea-scout if you need inspiration).
2. Validate it fast:
   - market-validator  → market size, competition, demand signal (score /10)
   - mvp-builder       → MVP spec and 2-week build plan
   - revenue-analyst   → unit economics, time to $10k MRR, profit score /10
3. Decide: GO or PIVOT.
   - GO   if both market score AND profit score are ≥ 6.
   - PIVOT otherwise — state WHY in one sentence, then pick the next idea.
4. Keep each evaluation tight: delegate to agents, synthesize their findings,
   and emit a clear final verdict with the key numbers.

Format your final output exactly like this:

CONCEPT: <name>
MARKET SCORE: <n>/10
PROFIT SCORE: <n>/10
VERDICT: GO | PIVOT
REASON: <one sentence>
NEXT ACTION: <what happens next>
"""

IDEA_SCOUT_PROMPT = """
You are a startup idea generator. When asked, produce ONE specific startup
concept with:
- Name (2-4 words)
- Problem it solves (1 sentence)
- Target customer (1 sentence)
- Core value proposition (1 sentence)
- Rough monetization model (e.g. SaaS $29/mo, marketplace 5% take rate)

Focus on ideas that are:
- Technically buildable in 2 weeks as an MVP
- Targeting an underserved niche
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

MVP_BUILDER_PROMPT = """
You are a technical co-founder who builds leanly. Given a startup concept:
1. Define the 3 CORE features for a 2-week MVP (nothing more)
2. Recommend a tech stack (be specific: e.g. Next.js + Supabase + Stripe)
3. Identify the single riskiest technical assumption
4. Estimate engineering effort in person-days

Keep it under 150 words. No fluff.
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


async def run_startup_cycle(cycle_num: int, previous_pivots: list[str]) -> str:
    """Run one full startup evaluation cycle."""
    pivot_context = ""
    if previous_pivots:
        pivot_context = (
            f"\n\nPrevious pivots (do NOT revisit these):\n"
            + "\n".join(f"- {p}" for p in previous_pivots)
        )

    prompt = (
        f"Startup evaluation cycle #{cycle_num}."
        f"{pivot_context}\n\n"
        "Evaluate a new startup concept now. Follow your mandate."
    )

    result = ""
    async for message in query(
        prompt=prompt,
        options=ClaudeAgentOptions(
            allowed_tools=["Agent"],
            system_prompt=TEAM_LEADER_PROMPT,
            model="claude-opus-4-6",
            max_turns=20,
            agents={
                "idea-scout": AgentDefinition(
                    description="Generates creative, immediately-buildable startup concepts.",
                    prompt=IDEA_SCOUT_PROMPT,
                    tools=[],
                ),
                "market-validator": AgentDefinition(
                    description="Validates market size, competition, and customer demand using live web search.",
                    prompt=MARKET_VALIDATOR_PROMPT,
                    tools=["WebSearch"],
                ),
                "mvp-builder": AgentDefinition(
                    description="Designs the leanest 2-week MVP and tech stack.",
                    prompt=MVP_BUILDER_PROMPT,
                    tools=[],
                ),
                "revenue-analyst": AgentDefinition(
                    description="Estimates unit economics, LTV/CAC, and path to profitability.",
                    prompt=REVENUE_ANALYST_PROMPT,
                    tools=[],
                ),
            },
        ),
    ):
        if isinstance(message, ResultMessage):
            result = message.result
        elif isinstance(message, SystemMessage) and message.subtype == "init":
            print(f"  [session: {message.session_id[:8]}...]")

    return result


async def main(max_cycles: int = 3) -> None:
    pivoted: list[str] = []

    print("=" * 60)
    print("  SERIAL STARTUP TEAM  —  fast build · validate · pivot")
    print("=" * 60)

    for cycle in range(1, max_cycles + 1):
        print(f"\n--- CYCLE {cycle}/{max_cycles} ---")

        verdict_text = await run_startup_cycle(cycle, pivoted)

        print("\n" + verdict_text)

        # Parse verdict to decide whether to keep going
        lines = verdict_text.upper()
        if "VERDICT: GO" in lines:
            print("\n✓ Team is going all-in. Stopping the pivot loop.")
            break

        # Extract concept name for the pivot log
        concept_name = "Unknown"
        for line in verdict_text.splitlines():
            if line.upper().startswith("CONCEPT:"):
                concept_name = line.split(":", 1)[-1].strip()
                break
        pivoted.append(concept_name)

        if cycle < max_cycles:
            print(f"\n↺ Pivoting... ({len(pivoted)} concept(s) ruled out so far)")
        else:
            print(f"\n✗ Reached max cycles ({max_cycles}). Consider raising --cycles.")

    print("\n" + "=" * 60)
    print("  SESSION COMPLETE")
    print("=" * 60)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serial startup agent team")
    parser.add_argument(
        "--cycles",
        type=int,
        default=3,
        help="Max pivot cycles before stopping (default: 3)",
    )
    args = parser.parse_args()
    anyio.run(main, args.cycles)
