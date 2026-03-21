"""Fetch trending articles from Dev.to public API."""
import requests
from config import MAX_ITEMS_PER_SOURCE

DEVTO_API = "https://dev.to/api/articles"
TECH_TAGS = ["ai", "machinelearning", "webdev", "opensource", "devops", "python", "programming"]


def fetch_devto() -> list[dict]:
    results: list[dict] = []
    seen_ids: set = set()

    for tag in TECH_TAGS:
        if len(results) >= MAX_ITEMS_PER_SOURCE * 2:
            break
        try:
            resp = requests.get(
                DEVTO_API,
                params={"tag": tag, "per_page": 5, "top": 1},
                timeout=10,
            )
            resp.raise_for_status()
            for article in resp.json():
                if article["id"] in seen_ids:
                    continue
                seen_ids.add(article["id"])
                url = article.get("url", "")
                results.append({
                    "source": "Dev.to",
                    "title": article.get("title", ""),
                    "url": url,
                    "description": article.get("description", "")[:250],
                    "tags": article.get("tag_list", []),
                    "reactions": article.get("positive_reactions_count", 0),
                    "how_to_links": [{"label": "Read on Dev.to", "url": url}],
                })
        except Exception as exc:
            print(f"[devto] tag={tag} error: {exc}")

    # Sort by reactions and cap
    results.sort(key=lambda x: x.get("reactions", 0), reverse=True)
    return results[:MAX_ITEMS_PER_SOURCE * 2]
