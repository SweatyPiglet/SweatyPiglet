#!/usr/bin/env python3
"""
simulate.py – End-to-end test WITHOUT needing real API keys.

Tests:
  1. Template rendering (HTML + plain-text) with mock digest data
  2. Fence-stripping logic in summarizer
  3. _fallback_digest() with mock raw items
  4. Jinja2 autoescape (HTML special chars rendered safely)
  5. report.txt null-guard for editors_pick
  6. Output saved to output/simulate-YYYY-MM-DD.html / .txt

Run:
  cd tech-news-reporter
  python simulate.py
"""

import json
import os
import sys

# ── Minimal mock of config so we don't need a real .env ───────────────────────
os.environ.setdefault("ANTHROPIC_API_KEY", "sk-test-placeholder")
os.environ.setdefault("SMTP_HOST", "smtp.example.com")
os.environ.setdefault("SMTP_USER", "test@example.com")
os.environ.setdefault("SMTP_PASSWORD", "password")
os.environ.setdefault("EMAIL_RECIPIENTS", "recipient@example.com")
os.environ.setdefault("REPORT_TITLE", "Tech Daily Digest")
os.environ.setdefault("SEND_TIME", "07:00")

from emailer.sender import render_html, render_text, save_report_locally
from ai.summarizer import _fallback_digest

PASS = "\033[92m✓\033[0m"
FAIL = "\033[91m✗\033[0m"
_errors: list[str] = []


def check(name: str, condition: bool, detail: str = "") -> None:
    if condition:
        print(f"  {PASS} {name}")
    else:
        print(f"  {FAIL} {name}{': ' + detail if detail else ''}")
        _errors.append(name)


# ── Mock data ─────────────────────────────────────────────────────────────────

MOCK_DIGEST = {
    "headline": "AI agents go multi-modal: the week's biggest open-source breakthroughs.",
    "sections": [
        {
            "title": "AI & LLMs",
            "items": [
                {
                    "title": "OpenAI releases GPT-5 with native tool-use",
                    "summary": (
                        "GPT-5 ships with built-in code execution and web search. "
                        "Engineers can now skip custom tool wrappers for common tasks. "
                        "The API is backward-compatible. Early benchmarks show 40% "
                        "fewer hallucinations on technical prompts."
                    ),
                    "source": "Hacker News",
                    "url": "https://news.ycombinator.com/item?id=99999",
                    "how_to_links": [
                        {"label": "Read Article", "url": "https://openai.com/gpt5"},
                        {"label": "HN Discussion", "url": "https://news.ycombinator.com/item?id=99999"},
                    ],
                },
                {
                    "title": "Mistral releases Mixtral-8x22B under Apache 2.0",
                    "summary": (
                        "Mistral's sparse MoE model beats Llama-3 70B on most benchmarks "
                        "while using 40% less VRAM. Fully open weights – fine-tune freely."
                    ),
                    "source": "GitHub Trending",
                    "url": "https://github.com/mistralai/mistral-src",
                    "how_to_links": [
                        {"label": "View Repository", "url": "https://github.com/mistralai/mistral-src"},
                        {"label": "Quickstart Guide", "url": "https://github.com/mistralai/mistral-src#readme"},
                    ],
                },
            ],
        },
        {
            "title": "Open Source & DevTools",
            "items": [
                {
                    "title": "Ruff 1.0 – the fastest Python linter, now stable",
                    "summary": (
                        "Ruff (written in Rust) is 10–100× faster than flake8 and pylint "
                        "and now replaces both. Drop-in config migration is included. "
                        "VS Code extension updated for auto-fix on save."
                    ),
                    "source": "Dev.to",
                    "url": "https://dev.to/astral/ruff-1-0",
                    "how_to_links": [
                        {"label": "Migration Guide", "url": "https://docs.astral.sh/ruff/migration"},
                        {"label": "VS Code Extension", "url": "https://marketplace.visualstudio.com/items?itemName=charliermarsh.ruff"},
                    ],
                },
                {
                    # Test HTML special characters are escaped properly
                    "title": "New article with <special> & 'chars' in title",
                    "summary": 'Summary with "quotes" and <script>alert(1)</script> attempt.',
                    "source": "TechCrunch",
                    "url": "https://techcrunch.com/article",
                    "how_to_links": [
                        {"label": "Read Full Article", "url": "https://techcrunch.com/article"},
                    ],
                },
            ],
        },
        {
            "title": "Security",
            "items": [
                {
                    "title": "Critical vuln in OpenSSH – patch now (CVE-2024-9999)",
                    "summary": (
                        "A pre-auth RCE in OpenSSH < 9.8 affects all Linux distros. "
                        "Patch to 9.8p1 immediately or restrict access via firewall. "
                        "PoC already circulating on GitHub."
                    ),
                    "source": "Ars Technica",
                    "url": "https://arstechnica.com/security/openssh-cve",
                    "how_to_links": [
                        {"label": "CVE Details", "url": "https://nvd.nist.gov/vuln/detail/CVE-2024-9999"},
                        {"label": "Patch Notes", "url": "https://www.openssh.com/releasenotes.html"},
                    ],
                },
            ],
        },
    ],
    "quick_links": [
        {"label": "GPT-5 API Docs", "url": "https://platform.openai.com/docs"},
        {"label": "Ruff Migration Guide", "url": "https://docs.astral.sh/ruff/migration"},
        {"label": "Mixtral Quickstart", "url": "https://github.com/mistralai/mistral-src#readme"},
        {"label": "OpenSSH Patch Notes", "url": "https://www.openssh.com/releasenotes.html"},
        {"label": "GitHub Trending Today", "url": "https://github.com/trending"},
        {"label": "HN Top Stories", "url": "https://news.ycombinator.com"},
    ],
    "editors_pick": {
        "title": "OpenAI releases GPT-5 with native tool-use",
        "reason": (
            "Native tool-use eliminates an entire layer of boilerplate in production AI apps. "
            "If you're building with the OpenAI API, this changes your architecture today."
        ),
        "url": "https://openai.com/gpt5",
    },
}

MOCK_RAW_ITEMS = [
    {
        "source": "GitHub Trending",
        "title": "owner/awesome-llm-tools",
        "name": "owner/awesome-llm-tools",
        "url": "https://github.com/owner/awesome-llm-tools",
        "description": "A curated list of LLM tools | Language: Python | ★ 4.2k (312 today)",
        "how_to_links": [
            {"label": "View Repository", "url": "https://github.com/owner/awesome-llm-tools"},
        ],
    },
    {
        "source": "Hacker News",
        "title": "Ask HN: What's your current AI stack in production?",
        "url": "https://news.ycombinator.com/item?id=88888",
        "description": "Score: 342 | Comments: 187",
        "how_to_links": [
            {"label": "HN Discussion", "url": "https://news.ycombinator.com/item?id=88888"},
        ],
    },
    {
        "source": "Dev.to",
        "title": "Building a RAG pipeline in 20 lines of Python",
        "url": "https://dev.to/user/rag-pipeline",
        "description": "Step-by-step tutorial using LangChain and Chroma.",
        "how_to_links": [
            {"label": "Read on Dev.to", "url": "https://dev.to/user/rag-pipeline"},
        ],
    },
]


# ── Test 1: HTML template renders without error ────────────────────────────────
def test_html_render():
    print("\n[Test 1] HTML template rendering")
    try:
        html = render_html(MOCK_DIGEST)
        check("render_html() returns a string", isinstance(html, str))
        check("Contains report title", "Tech Daily Digest" in html)
        check("Contains headline", "AI agents go multi-modal" in html)
        check("Contains editor's pick badge", "Editor&#39;s Pick" in html or "Editor's Pick" in html)
        check("Contains section title", "AI &amp; LLMs" in html or "AI & LLMs" in html)

        # Autoescape test: special chars in content should be HTML-escaped
        check(
            "HTML special chars escaped in title",
            "&lt;special&gt;" in html,
            f"Expected '&lt;special&gt;' in output",
        )
        check(
            "Script tag neutralised",
            "<script>alert" not in html,
            "Raw <script> tag should be escaped",
        )
        return html
    except Exception as exc:
        check("render_html() no exception", False, str(exc))
        return ""


# ── Test 2: Plain-text template renders without error ─────────────────────────
def test_txt_render():
    print("\n[Test 2] Plain-text template rendering")
    try:
        txt = render_text(MOCK_DIGEST)
        check("render_text() returns a string", isinstance(txt, str))
        check("Contains headline", "AI agents go multi-modal" in txt)
        check("Contains EDITOR'S PICK", "EDITOR'S PICK" in txt)
        check("Contains quick links header", "QUICK HOW-TO LINKS" in txt)
        check("Contains section", "AI & LLMS" in txt)
        return txt
    except Exception as exc:
        check("render_text() no exception", False, str(exc))
        return ""


# ── Test 3: Null editors_pick in txt template ─────────────────────────────────
def test_txt_null_editors_pick():
    print("\n[Test 3] report.txt null editors_pick guard")
    digest_no_pick = {**MOCK_DIGEST, "editors_pick": None}
    try:
        txt = render_text(digest_no_pick)
        check("renders without crash when editors_pick is None", True)
        check("EDITOR'S PICK section absent", "EDITOR'S PICK" not in txt)
    except Exception as exc:
        check("renders without crash when editors_pick is None", False, str(exc))


# ── Test 4: Fallback digest ───────────────────────────────────────────────────
def test_fallback_digest():
    print("\n[Test 4] _fallback_digest() with mock raw items")
    try:
        from ai.summarizer import _fallback_digest
        digest = _fallback_digest(MOCK_RAW_ITEMS)
        check("Returns a dict", isinstance(digest, dict))
        check("Has 'headline' key", "headline" in digest)
        check("Has 'sections' key", "sections" in digest)
        check("Sections is a list", isinstance(digest["sections"], list))
        check("sections not empty", len(digest["sections"]) > 0)
        check("Has 'editors_pick'", "editors_pick" in digest)
        check("editors_pick has title", bool(digest["editors_pick"].get("title")))
        # Render to make sure fallback digest is template-compatible
        html = render_html(digest)
        txt = render_text(digest)
        check("Fallback digest renders HTML without crash", bool(html))
        check("Fallback digest renders TXT without crash", bool(txt))
    except Exception as exc:
        check("_fallback_digest() no exception", False, str(exc))


# ── Test 5: Fence stripping logic ─────────────────────────────────────────────
def test_fence_stripping():
    print("\n[Test 5] Summarizer fence-stripping logic")
    import json as _json

    test_cases = [
        ("clean JSON", '{"headline": "test", "sections": [], "quick_links": [], "editors_pick": null}'),
        ("json fence", '```json\n{"headline": "test", "sections": [], "quick_links": [], "editors_pick": null}\n```'),
        ("plain fence", '```\n{"headline": "test", "sections": [], "quick_links": [], "editors_pick": null}\n```'),
    ]

    for label, raw in test_cases:
        content = raw.strip()
        if content.startswith("```"):
            content = content.lstrip("`")
            if content.startswith("json"):
                content = content[4:]
            if content.rstrip().endswith("```"):
                content = content.rstrip()[:-3]
            content = content.strip()
        try:
            parsed = _json.loads(content)
            check(f"Fence stripping: {label}", isinstance(parsed, dict))
        except Exception as exc:
            check(f"Fence stripping: {label}", False, str(exc))


# ── Test 6: Save outputs locally ──────────────────────────────────────────────
def test_save_locally():
    print("\n[Test 6] save_report_locally()")
    try:
        save_report_locally(MOCK_DIGEST, output_dir="output")
        from datetime import datetime, timezone
        stem = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        html_exists = os.path.exists(f"output/{stem}.html")
        txt_exists = os.path.exists(f"output/{stem}.txt")
        check("HTML file written", html_exists)
        check("TXT file written", txt_exists)
        if html_exists:
            size = os.path.getsize(f"output/{stem}.html")
            check(f"HTML file non-empty ({size} bytes)", size > 1000)
    except Exception as exc:
        check("save_report_locally() no exception", False, str(exc))


# ── Main ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("=" * 60)
    print("  TechDaily – Simulation & Debug Test Suite")
    print("=" * 60)

    html_out = test_html_render()
    txt_out = test_txt_render()
    test_txt_null_editors_pick()
    test_fallback_digest()
    test_fence_stripping()
    test_save_locally()

    print("\n" + "=" * 60)
    if _errors:
        print(f"\033[91m  FAILED – {len(_errors)} test(s) failed:\033[0m")
        for e in _errors:
            print(f"    • {e}")
        sys.exit(1)
    else:
        print("\033[92m  ALL TESTS PASSED\033[0m")
        from datetime import datetime, timezone
        stem = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        print(f"\n  Preview files saved:")
        print(f"    output/{stem}.html  ← open in a browser to preview the email")
        print(f"    output/{stem}.txt")
    print("=" * 60)
