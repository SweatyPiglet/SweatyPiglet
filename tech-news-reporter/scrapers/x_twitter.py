"""Fetch trending tech content from X (Twitter).

NOTE: The X API v2 requires a paid subscription (Basic at $100/mo or higher)
for read access. If X_BEARER_TOKEN is not configured, this module returns an
empty list and the report continues with other sources.

Alternatively, the tool can pull tech tweets from curated lists or searches
once a valid bearer token is provided.
"""
import requests
from config import X_BEARER_TOKEN, MAX_ITEMS_PER_SOURCE

X_API_BASE = "https://api.twitter.com/2"
TECH_QUERY = (
    "(AI OR MachineLearning OR #OpenSource OR #Python OR #LLM OR #GenAI OR GitHub) "
    "lang:en -is:retweet -is:reply min_faves:100"
)


def fetch_x_trending() -> list[dict]:
    if not X_BEARER_TOKEN:
        print("[x_twitter] X_BEARER_TOKEN not set – skipping X data source.")
        return []

    headers = {"Authorization": f"Bearer {X_BEARER_TOKEN}"}
    params = {
        "query": TECH_QUERY,
        "max_results": MAX_ITEMS_PER_SOURCE,
        "tweet.fields": "public_metrics,author_id,created_at,entities",
        "expansions": "author_id",
        "user.fields": "name,username",
    }

    try:
        resp = requests.get(
            f"{X_API_BASE}/tweets/search/recent",
            headers=headers,
            params=params,
            timeout=15,
        )
        resp.raise_for_status()
        data = resp.json()
    except Exception as exc:
        print(f"[x_twitter] API error: {exc}")
        return []

    # Build user lookup
    users = {u["id"]: u for u in data.get("includes", {}).get("users", [])}
    results: list[dict] = []

    for tweet in data.get("data", []):
        author = users.get(tweet.get("author_id", ""), {})
        username = author.get("username", "unknown")
        tweet_url = f"https://x.com/{username}/status/{tweet['id']}"
        metrics = tweet.get("public_metrics", {})
        results.append({
            "source": "X (Twitter)",
            "title": tweet.get("text", "")[:120],
            "url": tweet_url,
            "description": tweet.get("text", ""),
            "likes": metrics.get("like_count", 0),
            "retweets": metrics.get("retweet_count", 0),
            "author": f"@{username}",
            "how_to_links": [{"label": "View Tweet", "url": tweet_url}],
        })

    return results
