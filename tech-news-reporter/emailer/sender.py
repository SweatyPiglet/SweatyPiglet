"""Build the email from templates and send via SMTP."""
import smtplib
import os
from datetime import datetime, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, select_autoescape
from config import (
    SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD,
    EMAIL_FROM, EMAIL_RECIPIENTS, REPORT_TITLE,
)

_TEMPLATE_DIR = Path(__file__).parent / "templates"

# HTML rendering: autoescape enabled so scraped titles/descriptions with
# special chars (&, <, >, ") are rendered safely in email clients.
_JINJA_HTML = Environment(
    loader=FileSystemLoader(str(_TEMPLATE_DIR)),
    autoescape=select_autoescape(["html"]),
)

# Plain-text rendering: no escaping needed.
_JINJA_TXT = Environment(
    loader=FileSystemLoader(str(_TEMPLATE_DIR)),
    autoescape=False,
)


def _render_context(digest: dict) -> dict:
    now = datetime.now(timezone.utc)
    return {
        "report_title": REPORT_TITLE,
        "date": now.strftime("%B %d, %Y"),
        "day_of_week": now.strftime("%A"),
        "digest": digest,
    }


def render_html(digest: dict) -> str:
    return _JINJA_HTML.get_template("report.html").render(**_render_context(digest))


def render_text(digest: dict) -> str:
    return _JINJA_TXT.get_template("report.txt").render(**_render_context(digest))


def send_report(digest: dict, recipients: list[str] | None = None) -> bool:
    """
    Send the digest email. Returns True on success.

    Parameters
    ----------
    digest:     structured dict produced by ai.summarizer.summarize_report()
    recipients: override list (falls back to EMAIL_RECIPIENTS from config)
    """
    to_list = recipients or EMAIL_RECIPIENTS
    if not to_list:
        print("[sender] No recipients configured. Set EMAIL_RECIPIENTS in .env")
        return False

    html_body = render_html(digest)
    text_body = render_text(digest)

    msg = MIMEMultipart("alternative")
    now = datetime.now(timezone.utc)
    msg["Subject"] = f"{REPORT_TITLE} — {now.strftime('%a, %b %d %Y')}"
    msg["From"] = EMAIL_FROM
    msg["To"] = ", ".join(to_list)
    msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.ehlo()
            server.starttls()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(EMAIL_FROM, to_list, msg.as_string())
        print(f"[sender] Email sent to {', '.join(to_list)}")
        return True
    except Exception as exc:
        print(f"[sender] SMTP error: {exc}")
        return False


def save_report_locally(digest: dict, output_dir: str = "output") -> None:
    """Save HTML and Markdown versions of the report to disk (useful for debugging)."""
    os.makedirs(output_dir, exist_ok=True)
    now = datetime.now(timezone.utc)
    stem = now.strftime("%Y-%m-%d")

    html_path = os.path.join(output_dir, f"{stem}.html")
    txt_path = os.path.join(output_dir, f"{stem}.txt")

    with open(html_path, "w", encoding="utf-8") as f:
        f.write(render_html(digest))
    with open(txt_path, "w", encoding="utf-8") as f:
        f.write(render_text(digest))

    print(f"[sender] Reports saved: {html_path}, {txt_path}")
