"""Use Claude to distill raw scraped items into a polished daily digest."""
import json
import anthropic
from config import ANTHROPIC_API_KEY, CLAUDE_MODEL

client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)

_SYSTEM = """\
You are a senior tech journalist and AI researcher. Your job is to produce a
concise, insightful daily tech digest aimed at software engineers and tech
enthusiasts. Tone: professional but conversational. Be specific – no vague
marketing language. Highlight why something matters and include practical
takeaways where possible.
"""

_USER_TEMPLATE = """\
Below is raw data scraped today from GitHub Trending, Hacker News, Reddit,
Dev.to, RSS tech feeds, and X/Twitter. Group the most important items into
sections, remove duplicates, and produce a structured JSON digest with the
schema below.

### RAW DATA (JSON)
{raw_json}

### OUTPUT SCHEMA
Return ONLY valid JSON (no markdown fences) matching this structure:
{{
  "headline": "One punchy sentence summarising today's biggest theme",
  "sections": [
    {{
      "title": "Section title (e.g. AI & LLMs, Open Source, Web Dev, Security, etc.)",
      "items": [
        {{
          "title": "Short descriptive title",
          "summary": "2-4 sentence explanation: what it is, why it matters, practical takeaway",
          "how_to_links": [{{"label": "...", "url": "..."}}],
          "source": "source name",
          "url": "primary URL"
        }}
      ]
    }}
  ],
  "quick_links": [
    {{"label": "...", "url": "..."}}
  ],
  "editors_pick": {{
    "title": "...",
    "reason": "1-2 sentences on why this is the must-read of the day",
    "url": "..."
  }}
}}

Rules:
- Maximum 4 sections, 4 items each.
- quick_links: up to 8 curated "how-to" or tutorial links from the data.
- editors_pick: the single most significant story of the day.
- Keep summaries tight – max 60 words each.
- Do NOT invent URLs; only use URLs from the raw data.
"""


def summarize_report(raw_items: list[dict]) -> dict:
    """
    Send scraped items to Claude and return a structured digest dict.
    Falls back to a minimal digest if the API call fails.
    """
    raw_json = json.dumps(raw_items, ensure_ascii=False)

    # Truncate if too large (stay well within context limits)
    if len(raw_json) > 80_000:
        raw_json = raw_json[:80_000] + "...]"

    try:
        message = client.messages.create(
            model=CLAUDE_MODEL,
            max_tokens=4096,
            system=_SYSTEM,
            messages=[{"role": "user", "content": _USER_TEMPLATE.format(raw_json=raw_json)}],
        )
        content = message.content[0].text.strip()
        # Strip markdown fences if the model wraps output in ```json ... ```
        if content.startswith("```"):
            # Remove opening fence (```json or ```)
            content = content.lstrip("`")
            if content.startswith("json"):
                content = content[4:]
            # Remove closing fence
            if content.rstrip().endswith("```"):
                content = content.rstrip()[:-3]
            content = content.strip()
        return json.loads(content)
    except Exception as exc:
        print(f"[summarizer] Claude API error: {exc}")
        return _fallback_digest(raw_items)


def _fallback_digest(items: list[dict]) -> dict:
    """Minimal digest built directly from raw items when Claude is unavailable."""
    by_source: dict[str, list] = {}
    for item in items:
        src = item.get("source", "Other")
        by_source.setdefault(src, []).append(item)

    sections = []
    for src, src_items in list(by_source.items())[:4]:
        sections.append({
            "title": src,
            "items": [
                {
                    "title": i.get("title") or i.get("name", ""),
                    "summary": i.get("description", "")[:200],
                    "how_to_links": i.get("how_to_links", []),
                    "source": src,
                    "url": i.get("url", ""),
                }
                for i in src_items[:4]
            ],
        })

    first = items[0] if items else {}
    return {
        "headline": "Today's top tech stories – AI-powered summary unavailable.",
        "sections": sections,
        "quick_links": [{"label": i.get("title", "")[:50], "url": i.get("url", "")} for i in items[:8]],
        "editors_pick": {
            "title": first.get("title") or first.get("name", "Top Story"),
            "reason": "Highest-signal item collected today.",
            "url": first.get("url", ""),
        },
    }
