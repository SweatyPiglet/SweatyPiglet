"""Fetch top stories from the official Hacker News Firebase API."""
import requests
from config import MAX_ITEMS_PER_SOURCE

HN_BASE = "https://hacker-news.firebaseio.com/v0"


def fetch_hackernews() -> list[dict]:
    """Return top HN stories (tech/AI focused via score filter)."""
    try:
        top_ids = requests.get(f"{HN_BASE}/topstories.json", timeout=10).json()
    except Exception as exc:
        print(f"[hackernews] failed to fetch story IDs: {exc}")
        return []

    results: list[dict] = []
    for story_id in top_ids[:40]:           # scan top-40, keep best ones
        if len(results) >= MAX_ITEMS_PER_SOURCE:
            break
        try:
            item = requests.get(f"{HN_BASE}/item/{story_id}.json", timeout=8).json()
            if not item or item.get("type") != "story":
                continue
            score = item.get("score", 0)
            if score < 50:                  # skip low-signal stories
                continue
            url = item.get("url", f"https://news.ycombinator.com/item?id={story_id}")
            results.append({
                "source": "Hacker News",
                "title": item.get("title", ""),
                "url": url,
                "score": score,
                "comments": item.get("descendants", 0),
                "hn_url": f"https://news.ycombinator.com/item?id={story_id}",
                "description": f"Score: {score} | Comments: {item.get('descendants', 0)}",
                "how_to_links": [
                    {"label": "Read Article", "url": url},
                    {"label": "HN Discussion", "url": f"https://news.ycombinator.com/item?id={story_id}"},
                ],
            })
        except Exception as exc:
            print(f"[hackernews] item {story_id} error: {exc}")

    return results
