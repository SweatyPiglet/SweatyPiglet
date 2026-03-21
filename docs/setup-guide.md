# Setup Guide

## Step 1: Provision a VPS

Recommended: DigitalOcean Droplet, $24/month (4GB RAM, 2 vCPUs)

- Ubuntu 22.04 LTS
- Enable SSH key authentication
- Point your domain's A record to the server IP

SSH in and install Docker:

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

## Step 2: Configure Environment

```bash
git clone https://github.com/SweatyPiglet/SweatyPiglet.git
cd SweatyPiglet
cp .env.example .env
```

Edit `.env` and fill in:
1. `N8N_HOST` = your domain (e.g., `n8n.yourdomain.com`)
2. `N8N_ENCRYPTION_KEY` = run `openssl rand -hex 16` to generate
3. `POSTGRES_PASSWORD` = strong random password
4. `N8N_BASIC_AUTH_PASSWORD` = your N8N login password
5. All API keys (see sections below)

## Step 3: Launch N8N

```bash
docker-compose up -d
docker-compose logs -f n8n  # Watch startup logs
```

Visit `https://your-domain.com` — login with your credentials from `.env`.

## Step 4: Import Workflows

In N8N UI:
1. Click **"+" (New Workflow)** -> **"..."** -> **"Import from file"**
2. Import `workflows/strategy-1-crypto-arbitrage.json`
3. Repeat for all 5 workflow files

## Step 5: Add Credentials

Go to **Settings -> Credentials -> New Credential** for each:

### Telegram Bot
1. Message @BotFather on Telegram
2. Send `/newbot` and follow prompts
3. Copy the API token
4. Message @userinfobot to get your Chat ID
5. In N8N: Credential Type = "Telegram API", paste token

### Gmail OAuth2
1. Go to console.cloud.google.com
2. Create project -> Enable Gmail API
3. Create OAuth2 credentials (Desktop application)
4. In N8N: Credential Type = "Gmail OAuth2 API"
5. Follow the OAuth flow

### Google Sheets
1. In Google Cloud Console -> Enable Sheets API
2. Create Service Account -> Download JSON key
3. Share your Google Sheet with the service account email
4. In N8N: Credential Type = "Google Sheets OAuth2 API"

### OpenAI
1. Go to platform.openai.com -> API Keys
2. Create new secret key
3. In N8N: Credential Type = "OpenAI API", paste key

## Step 6: Create Google Sheets

Create 3 Google Sheets and copy their IDs into `.env`:

1. **Crypto Arbitrage Log** - Sheets: "Opportunities", "Scan Log"
2. **Sports Arbitrage Log** - Sheet: "Surebets"
3. **Leads CRM** - Sheet: "Leads CRM"

Sheet ID is in the URL: `docs.google.com/spreadsheets/d/[SHEET_ID]/edit`

## Step 7: Activate Workflows

In each workflow:
1. Click **"Execute Workflow"** once to test manually
2. Check execution logs for errors
3. Fix any credential or configuration issues
4. Toggle the **"Active"** switch

## Strategy-Specific Setup

### Strategy 1 (Crypto) - No extra setup needed
Public APIs used. Just activate and watch your Telegram.

### Strategy 2 (Sports)
1. Get API key at `the-odds-api.com`
2. Set `THE_ODDS_API_KEY` in N8N environment variables
3. Open accounts at bookmakers (DraftKings, FanDuel, BetMGM, etc.)

### Strategy 3 (Affiliate)
1. Set up WordPress blog (Bluehost, SiteGround, or self-hosted)
2. Create Amazon Associates account at `affiliate-program.amazon.com`
3. Generate WordPress Application Password: Users -> Your Profile -> Application Passwords
4. Set `WORDPRESS_URL`, `WORDPRESS_USERNAME`, `WORDPRESS_APP_PASSWORD`
5. Create Twitter developer account at `developer.twitter.com`

### Strategy 4 (Lead Gen)
1. Enable Google Maps Places API in Google Cloud Console
2. Sign up at `hunter.io` (50 free searches/month)
3. Set target cities and business categories in `.env`
4. Create a Google Sheet for the CRM (share with service account)

### Strategy 5 (Digital Products)
1. Create Etsy seller account and get API key at `developers.etsy.com`
2. Create Gumroad account and get API token at `app.gumroad.com/api`
3. Create Pinterest business account and apply for API access

## Monitoring

Watch workflow executions:
- N8N UI -> Executions (left sidebar)
- Check for red (failed) executions
- Each failed execution shows the exact error

Set up error notifications:
- In N8N Settings -> Workflows -> Error Workflow
- Create an "Error Handler" workflow that sends Telegram on failure

## Troubleshooting

**N8N won't start:**
```bash
docker-compose logs postgres  # Check database health
docker-compose logs n8n       # Check N8N startup
```

**Workflow not triggering:**
- Check workflow is "Active" (green toggle)
- Check Schedule node configuration
- Verify timezone in N8N matches your `.env` TIMEZONE

**API errors:**
- Check credentials are correctly configured
- Test API key with curl before adding to N8N
- Check rate limits (especially Google Maps, Hunter.io)

**Emails not sending:**
- Gmail OAuth2 tokens expire - re-authenticate in N8N Credentials
- Check Gmail sending limits (500/day for regular accounts)
