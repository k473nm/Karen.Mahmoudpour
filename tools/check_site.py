#!/usr/bin/env python3
"""Small site check for Karen Mahmoudpour's personal page.

Run from the repo root:

    python3 tools/check_site.py          # local checks only
    python3 tools/check_site.py --live   # also check outside links

What it checks:
  1. Local files that index.html links to (css, js, images) exist.
  2. Every #anchor link points to an id that exists in the page.
  3. Counts the project rows listed under #work.
With --live it also opens every outside link and reports the HTTP status.
Only the Python standard library is used.
"""

import sys
import urllib.error
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "index.html"
TIMEOUT = 10


class PageScan(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.links = []      # (tag, attr, value)
        self.works = 0
        self._in_work = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        hint = tag == "link" and (a.get("rel") or "") in ("preconnect", "dns-prefetch", "prefetch")
        for attr in ("href", "src"):
            if a.get(attr) is not None and not hint:
                self.links.append((tag, attr, a[attr]))
        if tag == "a" and "work" in (a.get("class") or "").split():
            self.works += 1


def is_local(value):
    return not value.startswith(("http://", "https://", "//", "mailto:", "tel:", "data:"))


def check_live(url):
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "Mozilla/5.0 site-check"})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            return r.status
    except urllib.error.HTTPError as e:
        # Some servers reject HEAD; try a small GET before giving up.
        if e.code in (403, 405):
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 site-check"})
                with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                    return r.status
            except (urllib.error.URLError, urllib.error.HTTPError, OSError) as e2:
                return getattr(e2, "code", 0)
        return e.code
    except (urllib.error.URLError, OSError):
        return 0


def main():
    live = "--live" in sys.argv[1:]
    if not PAGE.exists():
        print("index.html not found next to tools/")
        return 1

    scan = PageScan()
    scan.feed(PAGE.read_text(encoding="utf-8"))

    errors = 0
    checked_files = 0
    anchors = 0
    outside = []

    for tag, attr, value in scan.links:
        value = value.strip()
        if value.startswith("#"):
            anchors += 1
            target = value[1:]
            if target and target not in scan.ids:
                print(f"  missing anchor: {value}")
                errors += 1
        elif is_local(value):
            local = value.split("#")[0].split("?")[0]
            if not local:
                continue
            checked_files += 1
            if not (ROOT / local).exists():
                print(f"  missing file: {local}  (<{tag} {attr}>)")
                errors += 1
        elif value.startswith(("http://", "https://")):
            outside.append(value)

    print(f"local files checked: {checked_files}, anchors checked: {anchors}, projects listed: {scan.works}")

    if live:
        urls = sorted(set(outside))
        bad = 0
        skipped = 0
        for url in urls:
            status = check_live(url)
            if 200 <= status < 400:
                mark = "ok"
            elif status == 999:
                # LinkedIn answers 999 to bots; it is fine in a real browser.
                mark = "skip"
                skipped += 1
            else:
                mark = "BAD"
                bad += 1
            print(f"  [{mark}] {status} {url}")
        print(f"outside links checked: {len(urls)}, not ok: {bad}, skipped: {skipped}")
        errors += bad

    print("RESULT:", "ok" if errors == 0 else f"{errors} problem(s)")
    return 0 if errors == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
