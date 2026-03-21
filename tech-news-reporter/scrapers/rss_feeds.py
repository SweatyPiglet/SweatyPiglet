"""Parse RSS/Atom feeds from major tech publications."""
import feedparser
from datetime import datetime, timezone, timedelta
from config import MAX_ITEMS_PER_SOURCE, RSS_FEEDS


def _is_recent(entry) -> bool:
    """True if the entry was published within the last 24 hours."""
    for attr in ("published_parsed", "updated_parsed"):
        t = getattr(entry, attr, None)
        if t:
            pub = datetime(*t[:6], tzinfo=timezone.utc)
            return (datetime.now(timezone.utc) - pub) < timedelta(hours=24)
    return True          # if no timestamp, include it


def fetch_rss_feeds() -> list[dict]:
    """Fetch and return recent items from all configured RSS feeds."""
    results: list[dict] = []

    for feed_cfg in RSS_FEEDS:
        try:
            feed = feedparser.parse(feed_cfg["url"])
            count = 0
            for entry in feed.entries:
                if count >= MAX_ITEMS_PER_SOURCE:
                    break
                if not _is_recent(entry):
                    continue
                title = getattr(entry, "title", "").strip()
                link = getattr(entry, "link", "").strip()
                summary = getattr(entry, "summary", "").strip()
                # Strip HTML tags from summary
                if summary:
                    from bs4 import BeautifulSoup
                    summary = BeautifulSoup(summary, "lxml").get_text()[:300]

                results.append({
                    "source": feed_cfg["name"],
                    "title": title,
                    "url": link,
                    "description": summary,
                    "how_to_links": [{"label": "Read Full Article", "url": link}],
                })
                count += 1
        except Exception as exc:
            print(f"[rss_feeds] {feed_cfg['name']} error: {exc}")

    return results
