# Feed health

_Last checked: 2026-12-09 (UTC)_  
1 dead · 0 empty · 5 stale · 173 sources tracked  (dead = ≥3 consecutive failures; empty = ATS board with zero postings on ≥3 consecutive reads; stale = no new items in >45 days)

Dead **firehose/rss** feeds are auto-recovered each run via the Parallel reader fallback in `collect-candidates.py`; a dead feed below is one even the reader couldn't reach, or a kind (`github_org`/`ats_jobs`) the Markdown fallback doesn't cover. Prune or replace those in `data/feeds.json` / `data/companies.json`.

## Dead feeds

| Feed | Kind | Fails | Last status | Jina-recoverable | Last error | URL |
| --- | --- | --- | --- | --- | --- | --- |
| The Edge Singapore | firehose | 4 | 403 | True | HTTP 403 | https://www.theedgesingapore.com/latest-news-echobox.rss |

## Empty ATS boards

_None._

## Stale feeds

| Feed | Kind | Days since new item | Last change | URL |
| --- | --- | --- | --- | --- |
| Curated Culture · blog | rss | 51 | 2026-10-18T19:22:15+00:00 | https://curatedculture.sg/blogs/news.atom |
| Finan · blog | rss | 51 | 2026-10-18T19:22:18+00:00 | https://finan.one/rss.xml |
| The Moonbeam Co · blog | rss | 51 | 2026-10-18T19:22:42+00:00 | https://themoonbeam.co/feed/ |
| Helios Applied Systems · news | rss | 51 | 2026-10-18T19:22:23+00:00 | https://www.heliosappliedsys.com/feed/ |
| StaffAny · blog | rss | 51 | 2026-10-18T19:22:41+00:00 | https://www.staffany.com/feed/ |
