"""Central configuration – reads from environment / .env file."""
import os
from dotenv import load_dotenv

load_dotenv()

# ── Claude AI ──────────────────────────────────────────────────────────────────
ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "")
CLAUDE_MODEL: str = "claude-opus-4-6"

# ── Email ──────────────────────────────────────────────────────────────────────
SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER: str = os.getenv("SMTP_USER", "")
SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
EMAIL_FROM: str = os.getenv("EMAIL_FROM", SMTP_USER)
EMAIL_RECIPIENTS: list[str] = [
    e.strip() for e in os.getenv("EMAIL_RECIPIENTS", "").split(",") if e.strip()
]

# ── Reddit ─────────────────────────────────────────────────────────────────────
REDDIT_CLIENT_ID: str = os.getenv("REDDIT_CLIENT_ID", "")
REDDIT_CLIENT_SECRET: str = os.getenv("REDDIT_CLIENT_SECRET", "")
REDDIT_USER_AGENT: str = os.getenv("REDDIT_USER_AGENT", "TechDailyBot/1.0")

# ── X / Twitter ────────────────────────────────────────────────────────────────
X_BEARER_TOKEN: str = os.getenv("X_BEARER_TOKEN", "")

# ── Scheduler ─────────────────────────────────────────────────────────────────
SEND_TIME: str = os.getenv("SEND_TIME", "07:00")

# ── Report ─────────────────────────────────────────────────────────────────────
MAX_ITEMS_PER_SOURCE: int = int(os.getenv("MAX_ITEMS_PER_SOURCE", "5"))
REPORT_TITLE: str = os.getenv("REPORT_TITLE", "Tech Daily Digest")

# ── RSS feeds ─────────────────────────────────────────────────────────────────
RSS_FEEDS: list[dict] = [
    {"name": "Hacker News",        "url": "https://news.ycombinator.com/rss"},
    {"name": "TechCrunch",         "url": "https://techcrunch.com/feed/"},
    {"name": "The Verge",          "url": "https://www.theverge.com/rss/index.xml"},
    {"name": "Ars Technica",       "url": "https://feeds.arstechnica.com/arstechnica/index"},
    {"name": "MIT Tech Review",    "url": "https://www.technologyreview.com/feed/"},
    {"name": "Wired",              "url": "https://www.wired.com/feed/rss"},
    {"name": "VentureBeat AI",     "url": "https://venturebeat.com/category/ai/feed/"},
    {"name": "GitHub Blog",        "url": "https://github.blog/feed/"},
]

# ── Reddit subreddits ──────────────────────────────────────────────────────────
SUBREDDITS: list[str] = [
    "programming",
    "MachineLearning",
    "artificial",
    "technology",
    "openai",
]
