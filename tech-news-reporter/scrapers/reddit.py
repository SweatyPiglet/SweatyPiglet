"""Fetch hot/top posts from tech subreddits.

Uses PRAW if credentials are configured, otherwise falls back to the
public JSON API (no auth required, rate-limited).
"""
import requests
from config import (
    REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USER_AGENT,
    MAX_ITEMS_PER_SOURCE, SUBREDDITS,
)


def _fetch_via_public_api(subreddit: str) -> list[dict]:
    url = f"https://www.reddit.com/r/{subreddit}/hot.json?limit=10"
    headers = {"User-Agent": REDDIT_USER_AGENT}
    try:
        resp = requests.get(url, headers=headers, timeout=10)
        resp.raise_for_status()
        data = resp.json()
    except Exception as exc:
        print(f"[reddit] public API failed for r/{subreddit}: {exc}")
        return []

    results = []
    for post in data.get("data", {}).get("children", []):
        p = post["data"]
        if p.get("stickied") or p.get("is_video"):
            continue
        url_val = p.get("url", "")
        permalink = f"https://reddit.com{p.get('permalink', '')}"
        results.append({
            "source": f"r/{subreddit}",
            "title": p.get("title", ""),
            "url": url_val if url_val.startswith("http") else permalink,
            "score": p.get("score", 0),
            "comments": p.get("num_comments", 0),
            "description": (p.get("selftext", "") or "")[:200].strip() or f"Score: {p.get('score',0)}",
            "how_to_links": [
                {"label": "View Post", "url": permalink},
                {"label": "Visit Link", "url": url_val},
            ],
        })
        if len(results) >= MAX_ITEMS_PER_SOURCE:
            break
    return results


def _fetch_via_praw(subreddit: str) -> list[dict]:
    import praw
    reddit = praw.Reddit(
        client_id=REDDIT_CLIENT_ID,
        client_secret=REDDIT_CLIENT_SECRET,
        user_agent=REDDIT_USER_AGENT,
    )
    results = []
    for submission in reddit.subreddit(subreddit).hot(limit=MAX_ITEMS_PER_SOURCE + 3):
        if submission.stickied:
            continue
        permalink = f"https://reddit.com{submission.permalink}"
        results.append({
            "source": f"r/{subreddit}",
            "title": submission.title,
            "url": submission.url,
            "score": submission.score,
            "comments": submission.num_comments,
            "description": (submission.selftext or "")[:200].strip() or f"Score: {submission.score}",
            "how_to_links": [
                {"label": "View Post", "url": permalink},
                {"label": "Visit Link", "url": submission.url},
            ],
        })
        if len(results) >= MAX_ITEMS_PER_SOURCE:
            break
    return results


def fetch_reddit() -> list[dict]:
    use_praw = bool(REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET)
    results = []
    for sub in SUBREDDITS:
        try:
            items = _fetch_via_praw(sub) if use_praw else _fetch_via_public_api(sub)
            results.extend(items)
        except Exception as exc:
            print(f"[reddit] r/{sub} error: {exc}")
    return results
