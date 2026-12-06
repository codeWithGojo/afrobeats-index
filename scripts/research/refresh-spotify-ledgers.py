"""Refresh the 50-artist Spotify song and album ledgers from Kworb.

Publisher observation dates stay separate from the local check timestamp. All
100 responses are parsed and validated before the source packet is replaced.
"""
import concurrent.futures
import datetime as dt
import html
import json
import pathlib
import re
import tempfile
import time
import urllib.request
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parents[2]
PACKET = ROOT / "data/releases-2026-sources.json"
TODAY = dt.datetime.now(dt.timezone.utc).date().isoformat()
CACHE = ROOT / "data/streaming-cache" / TODAY


class Tables(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables, self.active, self.row, self.cell = [], False, None, None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "table":
            self.active = "addpos" in a.get("class", "").split()
        elif self.active and tag == "tr":
            self.row = []
        elif self.active and tag == "td" and self.row is not None:
            self.cell = {"text": "", "href": ""}
            self.row.append(self.cell)
        elif self.active and tag == "a" and self.cell is not None:
            self.cell["href"] = a.get("href", "")

    def handle_data(self, data):
        if self.cell is not None:
            self.cell["text"] += data

    def handle_endtag(self, tag):
        if tag == "td":
            self.cell = None
        elif tag == "tr" and self.active and self.row is not None:
            self.tables.append(self.row)
            self.row = None
        elif tag == "table":
            self.active = False


def number(value):
    value = re.sub(r"[^0-9]", "", value)
    return int(value) if value else None


def fetch(job):
    slug, kind, url = job
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; AfriIndex/1.0; data refresh)"})
    with urllib.request.urlopen(req, timeout=35) as response:
        raw = response.read()
    page = raw.decode("utf-8", errors="replace")
    updated = re.search(r"Last updated:\s*(\d{4})/(\d{2})/(\d{2})", page, re.I)
    if not updated:
        raise ValueError(f"{slug}/{kind}: publisher update date missing")
    source_date = "-".join(updated.groups())
    parsed = Tables()
    parsed.feed(page)
    rows = []
    for cells in parsed.tables:
        if len(cells) < 3 or not cells[0]["href"]:
            continue
        title = html.unescape(cells[0]["text"]).strip().lstrip("* ").strip()
        total, daily, href = number(cells[1]["text"]), number(cells[2]["text"]), cells[0]["href"]
        if not title or total is None or daily is None or not href.startswith("https://open.spotify.com/"):
            continue
        rows.append({"title": title, "total": total, "daily": daily, "spotify_url": href})
    minimum_rows = 1 if kind == "albums" else 5
    if not rows or len(rows) < minimum_rows:
        raise ValueError(f"{slug}/{kind}: parsed only {len(rows)} rows")
    summary = None
    if kind == "songs":
        match = re.search(r'<tr[^>]*>\s*<td class="text">Streams</td><td>([0-9,]+)</td><td class="smaller">([0-9,]+)</td>', page, re.I)
        if not match:
            raise ValueError(f"{slug}: song summary missing")
        summary = (number(match[1]), number(match[2]))
    CACHE.mkdir(parents=True, exist_ok=True)
    (CACHE / f"{slug}-{kind}.html").write_bytes(raw)
    return slug, kind, {"url": url, "source_date": source_date, "rows": rows,
                        "total": summary[0] if summary else None,
                        "daily": summary[1] if summary else None,
                        "count": len(rows), "verified_at": CHECKED_AT}


CHECKED_AT = dt.datetime.now(dt.timezone.utc).isoformat()


def main():
    packet = json.loads(PACKET.read_text(encoding="utf-8"))
    if len(packet.get("artists", [])) != 50:
        raise ValueError("Expected exactly 50 artists; source packet left unchanged")
    jobs = [(artist["artist_slug"], kind, artist[kind]["url"])
            for artist in packet["artists"] for kind in ("songs", "albums")]
    results = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futures = {pool.submit(fetch, job): job for job in jobs}
        for future in concurrent.futures.as_completed(futures):
            result = future.result()
            results[(result[0], result[1])] = result[2]
            print(f"Fetched {result[0]} {result[1]} ({len(result[2]['rows'])} rows, {result[2]['source_date']})", flush=True)
            time.sleep(0.2)
    if len(results) != 100:
        raise ValueError(f"Only {len(results)}/100 ledgers validated; source packet left unchanged")
    dates = [ledger["source_date"] for ledger in results.values()]
    if max(dates) < (dt.date.fromisoformat(TODAY) - dt.timedelta(days=4)).isoformat():
        raise ValueError(f"Kworb pages are stale (newest date {max(dates)}); source packet left unchanged")
    for artist in packet["artists"]:
        for kind in ("songs", "albums"):
            artist[kind] = results[(artist["artist_slug"], kind)]
        artist["checked_at"] = CHECKED_AT
    packet["checked_at"] = CHECKED_AT
    with tempfile.NamedTemporaryFile("w", dir=PACKET.parent, encoding="utf-8", delete=False) as staged:
        json.dump(packet, staged, ensure_ascii=False, separators=(",", ":"))
        staged.write("\n")
    pathlib.Path(staged.name).replace(PACKET)
    print(f"Updated 100 Spotify ledgers; checked {CHECKED_AT}; publisher dates {min(dates)}–{max(dates)}")


if __name__ == "__main__":
    main()
