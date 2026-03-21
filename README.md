# N8N Autonomous Income System

A production-ready suite of **5 N8N workflow automations** that run 24/7 to generate income across multiple revenue streams simultaneously.

Built for self-hosting on any VPS with Docker. Import into N8N and configure your API keys — the system does the rest.

---

## Revenue Streams

| Strategy | Schedule | Revenue Model | Est. Monthly |
|---|---|---|---|
| Crypto Arbitrage Scanner | Every 30s | Alerts for manual execution across 5 exchanges | Depends on execution |
| Sports Surebetting Scanner | Every 5min | Guaranteed profit on mismatched bookmaker odds | 2-5% ROI on bankroll |
| Amazon Affiliate Blog | Daily 8am | SEO content + affiliate commissions | $100-2,000 |
| B2B Lead Gen & Outreach | Weekdays 9am | Sell automation consulting at $500-2,000/mo | $1,000-10,000 |
| Digital Product Factory | Weekly | Passive Etsy/Gumroad sales | $200-2,000 |

---

## Quick Start

### Prerequisites
- VPS with Docker + Docker Compose (DigitalOcean $24/mo Droplet works great)
- Domain name pointed at your server
- API keys (see `.env.example` for full list)

### Deploy in 3 Steps

```bash
# 1. Clone & configure
git clone https://github.com/SweatyPiglet/SweatyPiglet.git
cd SweatyPiglet
cp .env.example .env
nano .env  # Fill in your values

# 2. Launch N8N
docker-compose up -d

# 3. Open N8N and import workflows
# Visit https://your-domain.com
# Settings -> Import Workflow
# Import each file from the /workflows folder
```

---

## Strategy Details

### Strategy 1: Multi-Exchange Crypto Arbitrage Scanner

**How it works:** Every 30 seconds, fetches live bid/ask prices from Binance, Kraken, Coinbase, Bybit, and OKX simultaneously. Calculates net profit after exchange fees for every possible buy/sell pair. When spread exceeds your threshold (default 0.5% net), sends immediate Telegram + email alert with stake calculations.

**Exchanges & fees covered:**
- Binance: 0.10% taker
- Kraken: 0.26% taker
- Coinbase: 0.60% taker
- Bybit: 0.10% taker
- OKX: 0.10% taker

**Assets monitored:** BTC, ETH, SOL (all vs USD/USDT)

**API keys required:** None for price data (public endpoints). Exchange keys only needed for trade execution.

---

### Strategy 2: Sports Arbitrage (Surebetting) Scanner

**How it works:** Every 5 minutes, queries The Odds API for live odds from 40+ bookmakers across 7 sports (NFL, NBA, EPL, Tennis, NHL, MLB, MMA). Finds 2-way surebetting opportunities where combined implied probabilities are under 100%, guaranteeing profit regardless of match outcome.

**Example:**
```
NFL: Chiefs vs Eagles
  Chiefs @ DraftKings: 2.10 odds -> stake $47.62
  Eagles @ FanDuel:    2.15 odds -> stake $46.51
  Total: $94.13 in -> $100.00 guaranteed out = $5.87 profit (6.2% ROI)
```

**Requirements:** The Odds API key (free: 500 req/month, paid: $19/month for 30k), accounts at multiple bookmakers.

---

### Strategy 3: Amazon Affiliate Content Machine

**How it works:** Every morning, fetches Amazon Best Seller RSS feeds across 5 categories. GPT-4o generates 1,200-word SEO review articles for top products. Auto-publishes to WordPress with affiliate links. Posts tweet to drive traffic.

**Revenue path:** SEO traffic -> affiliate clicks -> Amazon purchases -> 1-10% commission.

**Setup:** WordPress blog, Amazon Associates account (free), OpenAI API key (~$0.01/article).

**Timeline:** 2-8 weeks for SEO traction. Daily posting compounds over time.

---

### Strategy 4: B2B Lead Generation & Outreach Automation

**How it works:** Every weekday, searches Google Maps for local businesses (restaurants, dentists, salons, plumbers). Scores and enriches leads with Hunter.io email finder. GPT-4o writes personalized cold emails referencing their specific business. Runs 3-touch follow-up sequences automatically at Day +2, +5, +10.

**What you're selling:** N8N automation services at $497 setup + $197/month. Offer them appointment reminders, review automation, social posting, monthly reports.

**Expected results:** 100 emails/week -> 2-5% reply rate -> 1+ client/month -> $2,400+/year per client retained.

---

### Strategy 5: AI Digital Product Factory

**How it works:** Every Monday, AI generates 3 trending digital product concepts (planners, templates, checklists). Creates complete product content, then auto-creates draft listings on Gumroad and Etsy. Sends Telegram notification with all details. You format into PDF via Canva and activate listings.

**Revenue path:** Etsy/Gumroad organic search -> instant digital sale -> no inventory, no shipping.

---

## Architecture

```
VPS (Ubuntu 22.04)
  Docker Compose
    n8n         <- all workflows run here (port 5678)
    PostgreSQL  <- workflow data & execution history
    Caddy       <- HTTPS reverse proxy

workflows/
  strategy-1-crypto-arbitrage.json
  strategy-2-sports-arbitrage.json
  strategy-3-amazon-affiliate.json
  strategy-4-lead-generation.json
  strategy-5-digital-product-factory.json
```

---

## Required API Keys

See `.env.example` for the complete list with acquisition links.

**Core (all strategies):**
- Telegram Bot Token + Chat ID (free, 5 min setup via @BotFather)
- Google Sheets Service Account (free via Google Cloud Console)
- Gmail OAuth2 (free)

**Per strategy:**
- OpenAI API key - Strategies 3, 4, 5
- The Odds API key - Strategy 2
- Google Maps API key - Strategy 4
- Hunter.io API key - Strategy 4
- Amazon Associates tag - Strategy 3
- WordPress URL + App Password - Strategy 3
- Gumroad + Etsy API keys - Strategy 5

---

## Importing Workflows

1. Open N8N at `https://your-domain.com`
2. Click `+` -> `Workflow` -> `Import from file`
3. Import each `.json` from `workflows/`
4. Add credentials (Telegram, Gmail, Google Sheets, OpenAI)
5. Set env vars in N8N Settings -> Environment Variables
6. Test with "Execute Workflow"
7. Toggle "Active" when ready

---

## Infrastructure Costs

| Service | Monthly Cost |
|---|---|
| VPS 4GB RAM (DigitalOcean) | $24 |
| OpenAI API | ~$10-50 |
| The Odds API (paid) | $19 |
| Hunter.io (starter) | $34 |
| Everything else | Free tiers |
| **Total** | **~$90-130/month** |

One consulting client at $197/month recurring covers all infrastructure costs.

---

## Legal Notes

- **Cold email:** Complies with CAN-SPAM for B2B outreach. Unsubscribe handled via reply detection.
- **Affiliate content:** FTC disclosure included automatically in every article.
- **Sports arbitrage:** Legal activity. Bookmakers may limit accounts; use multiple and stake responsibly.
- **Crypto arbitrage:** This system alerts only. Execute trades manually or extend with exchange trading APIs.
