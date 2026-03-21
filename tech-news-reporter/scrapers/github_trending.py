"""Scrape GitHub Trending page for top repos of the day."""
import requests
from bs4 import BeautifulSoup
from config import MAX_ITEMS_PER_SOURCE


def fetch_github_trending(language: str = "", since: str = "daily") -> list[dict]:
    """
    Returns a list of trending repositories.

    Each item:
        name        – owner/repo
        url         – GitHub URL
        description – repo description
        language    – primary language
        stars       – total star count
        stars_today – stars gained today
    """
    url = f"https://github.com/trending/{language}?since={since}"
    headers = {"Accept-Language": "en-US,en;q=0.9", "User-Agent": "TechDailyBot/1.0"}

    try:
        resp = requests.get(url, headers=headers, timeout=15)
        resp.raise_for_status()
    except Exception as exc:
        print(f"[github_trending] request failed: {exc}")
        return []

    soup = BeautifulSoup(resp.text, "lxml")
    articles = soup.select("article.Box-row")
    results: list[dict] = []

    for article in articles[:MAX_ITEMS_PER_SOURCE]:
        try:
            name_tag = article.select_one("h2 a")
            name = name_tag.get_text(strip=True).replace("\n", "").replace(" ", "") if name_tag else ""
            repo_url = f"https://github.com{name_tag['href']}" if name_tag else ""

            desc_tag = article.select_one("p")
            description = desc_tag.get_text(strip=True) if desc_tag else ""

            lang_tag = article.select_one("[itemprop='programmingLanguage']")
            language_str = lang_tag.get_text(strip=True) if lang_tag else "Unknown"

            star_tags = article.select("a.Link--muted")
            stars = star_tags[0].get_text(strip=True).replace(",", "") if star_tags else "0"
            stars_today_tag = article.select_one("span.d-inline-block.float-sm-right")
            stars_today = stars_today_tag.get_text(strip=True) if stars_today_tag else ""

            results.append({
                "source": "GitHub Trending",
                "title": name,          # unified "title" key used by summarizer
                "name": name,           # kept for backward compat / raw display
                "url": repo_url,
                "description": f"{description} | Language: {language_str} | ★ {stars} ({stars_today})",
                "language": language_str,
                "stars": stars,
                "stars_today": stars_today,
                "how_to_links": [
                    {"label": "View Repository", "url": repo_url},
                    {"label": "Clone / Quick Start", "url": f"{repo_url}#readme"},
                ],
            })
        except Exception as exc:
            print(f"[github_trending] parse error: {exc}")
            continue

    return results
