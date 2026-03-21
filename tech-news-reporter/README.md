# ⚡ TechDaily – Automated Tech News Digest

A fully automated pipeline that scrapes the day's top tech stories from multiple
sources, distils them with **Claude AI**, and emails a beautifully formatted
HTML digest every morning. Runs on a built-in scheduler, via **Docker + n8n**,
or as a simple HTTP webhook that any automation tool can trigger.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     SOURCES (parallel)                  │
│  GitHub Trending · HackerNews · RSS Feeds (8 outlets)   │
│  Reddit (r/programming, r/ML, …) · Dev.to · X/Twitter   │
└───────────────────────┬─────────────────────────────────┘
                        │ raw JSON items
                        ▼
            ┌───────────────────────┐
            │   Claude AI (Opus)    │  ← ai/summarizer.py
            │  • De-duplicates      │
            │  • Groups by topic    │
            │  • Writes summaries   │
            │  • Picks Editor's Pick│
            └───────────┬───────────┘
                        │ structured digest
                        ▼
        ┌───────────────────────────────┐
        │   Email Builder + Sender      │
        │   HTML (dark-mode) + plain    │
        │   text fallback via Jinja2    │
        └──────────────┬────────────────┘
                       │
           ┌───────────┴────────────┐
           │  SMTP (Gmail / any)    │
           └────────────────────────┘
```

**Scheduler / Trigger options:**
| Mode | How |
|---|---|
| Built-in scheduler | `python main.py` — fires at `SEND_TIME` daily |
| One-shot | `python main.py --now` |
| HTTP webhook | `python main.py --webhook` then POST `/trigger` |
| Docker + n8n | `docker compose up` — n8n fires the webhook daily |
| Dry-run (no email) | add `--dry-run` flag |

---

## Quick Start

### 1 · Clone & configure

```bash
git clone <repo-url>
cd tech-news-reporter
cp .env.example .env
# Fill in your values (see Configuration section below)
```

### 2 · Install dependencies

```bash
pip install -r requirements.txt
```

### 3 · Test immediately

```bash
python main.py --now --dry-run
# → output/<today>.html and output/<today>.txt are generated
```

### 4 · Send a real email

```bash
python main.py --now
```

### 5 · Start the daily scheduler

```bash
python main.py           # runs at SEND_TIME UTC every day
```

---

## Docker + n8n (Recommended for production)

```bash
cp .env.example .env
# Edit .env with your secrets

docker compose up -d
```

- **TechDaily** service: `http://localhost:8080`
- **n8n** UI: `http://localhost:5678`

Import `n8n/techdaily_workflow.json` into n8n to get the pre-built workflow
(daily schedule → webhook trigger → optional Slack notification + health alert).

---

## Configuration (`.env`)

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ | Your Anthropic API key |
| `SMTP_HOST` | ✅ | SMTP server (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` | ✅ | Usually `587` |
| `SMTP_USER` | ✅ | SMTP login email |
| `SMTP_PASSWORD` | ✅ | App password (Gmail: enable 2FA → App Passwords) |
| `EMAIL_RECIPIENTS` | ✅ | Comma-separated list of recipient emails |
| `SEND_TIME` | ✅ | 24h UTC time, e.g. `07:00` |
| `REDDIT_CLIENT_ID` | optional | Enables PRAW (richer Reddit data) |
| `REDDIT_CLIENT_SECRET` | optional | Required with `REDDIT_CLIENT_ID` |
| `X_BEARER_TOKEN` | optional | X API Basic plan ($100/mo) for Twitter data |
| `MAX_ITEMS_PER_SOURCE` | optional | Default: `5` |
| `REPORT_TITLE` | optional | Default: `Tech Daily Digest` |

### Gmail setup

1. Enable 2-Step Verification on your Google account
2. Go to **Google Account → Security → App passwords**
3. Create an app password for "Mail"
4. Use that 16-character password as `SMTP_PASSWORD`

---

## Data Sources

| Source | Auth needed | Notes |
|---|---|---|
| **GitHub Trending** | None | Scrapes `github.com/trending` |
| **Hacker News** | None | Firebase public API |
| **RSS Feeds** | None | TechCrunch, Verge, Ars Technica, Wired, MIT TR, VentureBeat, GitHub Blog |
| **Reddit** | None (or PRAW) | Falls back to public JSON API; PRAW gives richer data |
| **Dev.to** | None | Public API |
| **X / Twitter** | Bearer Token ($) | Optional; Basic plan required for read access |

---

## Adding Custom RSS Feeds

Edit `config.py` → `RSS_FEEDS` list:

```python
RSS_FEEDS = [
    {"name": "My Blog", "url": "https://myblog.com/feed.xml"},
    ...
]
```

---

## Webhook API

When running with `--webhook`:

| Endpoint | Method | Description |
|---|---|---|
| `/trigger` | POST | Run report now (async) |
| `/health` | GET | Returns `{"status":"ok"}` |

---

## Output Files

Every run saves to `output/`:
- `YYYY-MM-DD.html` – full HTML report (open in any browser)
- `YYYY-MM-DD.txt` – plain-text version (Markdown-friendly)

---

## Project Structure

```
tech-news-reporter/
├── main.py                   # CLI entry point + scheduler + webhook server
├── config.py                 # All configuration
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── .env.example
│
├── scrapers/
│   ├── github_trending.py
│   ├── hackernews.py
│   ├── rss_feeds.py
│   ├── reddit.py
│   ├── devto.py
│   └── x_twitter.py
│
├── ai/
│   └── summarizer.py         # Claude API integration
│
├── emailer/
│   ├── sender.py             # SMTP sending + local save
│   └── templates/
│       ├── report.html       # Dark-mode HTML email
│       └── report.txt        # Plain-text fallback
│
├── report/
│   └── builder.py            # Parallel scrape → summarise orchestrator
│
└── n8n/
    └── techdaily_workflow.json  # Ready-to-import n8n workflow
```
