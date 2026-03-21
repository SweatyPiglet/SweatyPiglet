#!/usr/bin/env python3
"""
TechDaily – Automated daily tech-news email digest.

Usage
-----
  # Run once immediately (e.g. for testing / CI / n8n webhook trigger):
  python main.py --now

  # Start the built-in scheduler (sends every day at SEND_TIME in .env):
  python main.py

  # Generate report but only save locally (no email):
  python main.py --now --dry-run

  # Use a webhook endpoint to trigger on demand (for n8n or other tools):
  python main.py --webhook            # starts a tiny HTTP server on port 8080
"""

import argparse
import http.server
import json
import sys
import threading
import time

import schedule

from config import SEND_TIME, EMAIL_RECIPIENTS
from report import build_report
from emailer import send_report
from emailer.sender import save_report_locally


def run_pipeline(dry_run: bool = False) -> dict:
    """Build digest and send (or save) it. Returns the digest dict."""
    digest = build_report()

    if dry_run:
        save_report_locally(digest)
        print("[main] Dry-run: report saved locally, no email sent.")
    else:
        ok = send_report(digest)
        save_report_locally(digest)          # always archive a copy
        if not ok:
            print("[main] Email delivery failed – check SMTP settings.")
    return digest


# ── Webhook mode ──────────────────────────────────────────────────────────────

class _WebhookHandler(http.server.BaseHTTPRequestHandler):
    """Tiny HTTP server so n8n / Zapier / cron services can trigger the report."""

    dry_run: bool = False

    def do_POST(self):
        if self.path == "/trigger":
            self.send_response(202)
            self.end_headers()
            self.wfile.write(b'{"status":"accepted"}')
            # Run in background thread so the HTTP response is immediate
            threading.Thread(target=run_pipeline, kwargs={"dry_run": self.dry_run}, daemon=True).start()
        else:
            self.send_response(404)
            self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b'{"status":"ok"}')
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, fmt, *args):
        print(f"[webhook] {fmt % args}")


def start_webhook_server(port: int = 8080, dry_run: bool = False):
    _WebhookHandler.dry_run = dry_run
    server = http.server.HTTPServer(("0.0.0.0", port), _WebhookHandler)
    print(f"[main] Webhook server listening on port {port}")
    print(f"       POST http://localhost:{port}/trigger  → run report now")
    print(f"       GET  http://localhost:{port}/health   → health check")
    server.serve_forever()


# ── Scheduler mode ────────────────────────────────────────────────────────────

def start_scheduler(dry_run: bool = False):
    if not EMAIL_RECIPIENTS and not dry_run:
        print("[main] WARNING: EMAIL_RECIPIENTS is empty. Set it in .env or use --dry-run.")

    schedule.every().day.at(SEND_TIME).do(run_pipeline, dry_run=dry_run)
    print(f"[main] Scheduler started – will send report daily at {SEND_TIME} UTC")
    print("       Press Ctrl+C to stop.")

    while True:
        schedule.run_pending()
        time.sleep(30)


# ── CLI ───────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="TechDaily – automated tech digest")
    parser.add_argument("--now",      action="store_true", help="Run the pipeline immediately")
    parser.add_argument("--dry-run",  action="store_true", help="Build report but don't send email")
    parser.add_argument("--webhook",  action="store_true", help="Start HTTP webhook server")
    parser.add_argument("--port",     type=int, default=8080, help="Webhook server port (default 8080)")
    args = parser.parse_args()

    if args.webhook:
        start_webhook_server(port=args.port, dry_run=args.dry_run)
    elif args.now:
        run_pipeline(dry_run=args.dry_run)
    else:
        start_scheduler(dry_run=args.dry_run)


if __name__ == "__main__":
    main()
