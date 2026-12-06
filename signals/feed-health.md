# Feed health

_Last checked: 2026-12-05 (UTC)_  
0 dead · 0 empty · 6 stale · 173 sources tracked  (dead = ≥3 consecutive failures; empty = ATS board with zero postings on ≥3 consecutive reads; stale = no new items in >45 days)

Dead **firehose/rss** feeds are auto-recovered each run via the Parallel reader fallback in `collect-candidates.py`; a dead feed below is one even the reader couldn't reach, or a kind (`github_org`/`ats_jobs`) the Markdown fallback doesn't cover. Prune or replace those in `data/feeds.json` / `data/companies.json`.

## Dead feeds

_None._

## Empty ATS boards

_None._

## Stale feeds

| Feed | Kind | Days since new item | Last change | URL |
| --- | --- | --- | --- | --- |
| Carousell · press | rss | 86 | 2026-09-10T00:13:35+00:00 | https://press.carousell.com/feed/ |
| Curated Culture · blog | rss | 48 | 2026-10-18T19:22:15+00:00 | https://curatedculture.sg/blogs/news.atom |
| Finan · blog | rss | 48 | 2026-10-18T19:22:18+00:00 | https://finan.one/rss.xml |
| The Moonbeam Co · blog | rss | 48 | 2026-10-18T19:22:42+00:00 | https://themoonbeam.co/feed/ |
| Helios Applied Systems · news | rss | 48 | 2026-10-18T19:22:23+00:00 | https://www.heliosappliedsys.com/feed/ |
| StaffAny · blog | rss | 48 | 2026-10-18T19:22:41+00:00 | https://www.staffany.com/feed/ |
