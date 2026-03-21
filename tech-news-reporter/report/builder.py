"""Orchestrate all scrapers → Claude summarizer → structured digest."""
import concurrent.futures
from scrapers import (
    fetch_github_trending,
    fetch_hackernews,
    fetch_rss_feeds,
    fetch_reddit,
    fetch_devto,
    fetch_x_trending,
)
from ai import summarize_report


def _run_scrapers() -> list[dict]:
    """Run all scrapers concurrently and return combined raw items."""
    scraper_fns = [
        fetch_github_trending,
        fetch_hackernews,
        fetch_rss_feeds,
        fetch_reddit,
        fetch_devto,
        fetch_x_trending,
    ]

    raw: list[dict] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futures = {pool.submit(fn): fn.__name__ for fn in scraper_fns}
        for future in concurrent.futures.as_completed(futures):
            name = futures[future]
            try:
                items = future.result()
                print(f"[builder] {name}: {len(items)} items")
                raw.extend(items)
            except Exception as exc:
                print(f"[builder] {name} raised: {exc}")

    return raw


def build_report() -> dict:
    """
    Full pipeline:
      1. Scrape all sources concurrently.
      2. Send raw items to Claude for summarisation.
      3. Return the structured digest dict.
    """
    print("[builder] Collecting data from all sources …")
    raw_items = _run_scrapers()
    print(f"[builder] Total raw items: {len(raw_items)}")

    print("[builder] Sending to Claude for summarisation …")
    digest = summarize_report(raw_items)
    print("[builder] Digest ready.")
    return digest
