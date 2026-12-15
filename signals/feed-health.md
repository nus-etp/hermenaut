# Feed health

_Last checked: 2026-12-15 (UTC)_  
2 dead · 1 empty · 7 stale · 173 sources tracked  (dead = ≥3 consecutive failures; empty = ATS board with zero postings on ≥3 consecutive reads; stale = no new items in >45 days)

Dead **firehose/rss** feeds are auto-recovered each run via the Parallel reader fallback in `collect-candidates.py`; a dead feed below is one even the reader couldn't reach, or a kind (`github_org`/`ats_jobs`) the Markdown fallback doesn't cover. Prune or replace those in `data/feeds.json` / `data/companies.json`.

## Dead feeds

| Feed | Kind | Fails | Last status | Jina-recoverable | Last error | URL |
| --- | --- | --- | --- | --- | --- | --- |
| The Edge Singapore | firehose | 10 | 403 | True | HTTP 403 | https://www.theedgesingapore.com/latest-news-echobox.rss |
| Addlly AI · press | html_scrape | 3 | -1 | False | <urlopen error timed out> | https://addlly.ai/press/ |

## Empty ATS boards

| Board | Kind | Empty reads | Last status | URL |
| --- | --- | --- | --- | --- |
| BEEX · careers | ats_jobs/mycareersfuture | 5 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=201834961K&limit=100 |

## Stale feeds

| Feed | Kind | Days since new item | Last change | URL |
| --- | --- | --- | --- | --- |
| Curated Culture · blog | rss | 57 | 2026-10-18T19:22:15+00:00 | https://curatedculture.sg/blogs/news.atom |
| Finan · blog | rss | 57 | 2026-10-18T19:22:18+00:00 | https://finan.one/rss.xml |
| The Moonbeam Co · blog | rss | 57 | 2026-10-18T19:22:42+00:00 | https://themoonbeam.co/feed/ |
| Helios Applied Systems · news | rss | 57 | 2026-10-18T19:22:23+00:00 | https://www.heliosappliedsys.com/feed/ |
| StaffAny · blog | rss | 57 | 2026-10-18T19:22:41+00:00 | https://www.staffany.com/feed/ |
| Cento Ventures | firehose | 48 | 2026-10-27T21:11:27+00:00 | https://www.cento.vc/feed/ |
| Mycotech · news | rss | 46 | 2026-10-29T21:44:04+00:00 | https://mycl.bio/feed/ |
