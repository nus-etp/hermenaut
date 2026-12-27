# Feed health

_Last checked: 2026-12-27 (UTC)_  
3 dead · 2 empty · 19 stale · 173 sources tracked  (dead = ≥3 consecutive failures; empty = ATS board with zero postings on ≥3 consecutive reads; stale = no new items in >45 days)

Dead **firehose/rss** feeds are auto-recovered each run via the Parallel reader fallback in `collect-candidates.py`; a dead feed below is one even the reader couldn't reach, or a kind (`github_org`/`ats_jobs`) the Markdown fallback doesn't cover. Prune or replace those in `data/feeds.json` / `data/companies.json`.

## Dead feeds

| Feed | Kind | Fails | Last status | Jina-recoverable | Last error | URL |
| --- | --- | --- | --- | --- | --- | --- |
| The Edge Singapore | firehose | 24 | 403 | True | HTTP 403 | https://www.theedgesingapore.com/latest-news-echobox.rss |
| Asia Tech Daily | firehose | 9 | 404 | True | HTTP 404 | https://asiatechdaily.com/feed/ |
| Leiphone | firehose | 4 | -1 | True | <urlopen error [Errno -2] Name or service not known> | https://www.leiphone.com/feed |

## Empty ATS boards

| Board | Kind | Empty reads | Last status | URL |
| --- | --- | --- | --- | --- |
| BEEX · careers | ats_jobs/mycareersfuture | 19 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=201834961K&limit=100 |
| NEU Battery Materials · careers | ats_jobs/mycareersfuture | 8 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=202119965Z&limit=100 |

## Stale feeds

| Feed | Kind | Days since new item | Last change | URL |
| --- | --- | --- | --- | --- |
| Curated Culture · blog | rss | 70 | 2026-10-18T19:22:15+00:00 | https://curatedculture.sg/blogs/news.atom |
| Finan · blog | rss | 70 | 2026-10-18T19:22:18+00:00 | https://finan.one/rss.xml |
| The Moonbeam Co · blog | rss | 70 | 2026-10-18T19:22:42+00:00 | https://themoonbeam.co/feed/ |
| Helios Applied Systems · news | rss | 70 | 2026-10-18T19:22:23+00:00 | https://www.heliosappliedsys.com/feed/ |
| StaffAny · blog | rss | 70 | 2026-10-18T19:22:41+00:00 | https://www.staffany.com/feed/ |
| Cento Ventures | firehose | 61 | 2026-10-27T21:11:27+00:00 | https://www.cento.vc/feed/ |
| Mycotech · news | rss | 58 | 2026-10-29T21:44:04+00:00 | https://mycl.bio/feed/ |
| AirCity · blog | html_scrape | 57 | 2026-10-31T10:24:36+00:00 | https://aircity.ai/blog |
| insightic · blog | html_scrape | 57 | 2026-10-31T10:25:09+00:00 | https://insightic.io/blog |
| lalia · press | html_scrape | 57 | 2026-10-31T10:25:10+00:00 | https://read.lalia.com.sg/press |
| RoamAssist · news | html_scrape | 57 | 2026-10-31T10:25:42+00:00 | https://roamassist.tech/news |
| GeniiAI · blog | html_scrape | 57 | 2026-10-31T10:25:03+00:00 | https://www.geniiai.co/blog |
| seamless · blog | html_scrape | 57 | 2026-10-31T10:25:47+00:00 | https://www.seamless.sg/blog |
| seamless · news | html_scrape | 57 | 2026-10-31T10:25:47+00:00 | https://www.seamless.sg/news |
| Uniad · blog | html_scrape | 57 | 2026-10-31T10:25:58+00:00 | https://www.uniad.app/SG/blog |
| Zoala · blog | rss | 56 | 2026-11-01T21:06:04+00:00 | https://zoala.co/feed/ |
| CRecTech · news | html_scrape | 46 | 2026-11-10T22:17:52+00:00 | https://crectech.net/news |
| East Ventures | firehose | 46 | 2026-11-10T22:16:03+00:00 | https://east.vc/feed/ |
| Marymount Labs · news | html_scrape | 46 | 2026-11-10T22:18:31+00:00 | https://www.marymountlabs.com/blog |
