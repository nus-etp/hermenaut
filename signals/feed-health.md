# Feed health

_Last checked: 2026-12-04 (UTC)_  
13 dead · 5 empty · 7 stale · 187 sources tracked  (dead = ≥3 consecutive failures; empty = ATS board with zero postings on ≥3 consecutive reads; stale = no new items in >45 days)

Dead **firehose/rss** feeds are auto-recovered each run via the Parallel reader fallback in `collect-candidates.py`; a dead feed below is one even the reader couldn't reach, or a kind (`github_org`/`ats_jobs`) the Markdown fallback doesn't cover. Prune or replace those in `data/feeds.json` / `data/companies.json`.

## Dead feeds

| Feed | Kind | Fails | Last status | Jina-recoverable | Last error | URL |
| --- | --- | --- | --- | --- | --- | --- |
| PharLyfe+ · news | rss | 80 | 404 | True | HTTP 404 | https://pharlyfeplus.com/news-update/f.rss |
| The Edge Singapore | firehose | 48 | 403 | True | HTTP 403 | https://www.theedgesingapore.com/rss.xml |
| Flow Coffee · blog | rss | 36 | 404 | True | HTTP 404 | https://www.flowcoffee.sg/blog-feed.xml |
| BEEX · press | html_scrape | 35 | 404 | False | HTTP 404 | https://beex.sg/in-the-press/ |
| SilentConvo · blog | html_scrape | 35 | 404 | False | HTTP 404 | https://silentconvo.io/blog |
| Cellivate Technologies · press | html_scrape | 35 | 404 | False | HTTP 404 | https://www.cellivatetech.com/recognition |
| Synectify · news | html_scrape | 35 | -1 | False | <urlopen error [Errno -2] Name or service not known> | https://www.synectify.com/news.html |
| Flexii · blog | rss | 25 | 404 | True | HTTP 404 | https://flexii.net/sg/feed/ |
| https://microtube.tech/feed/ |  | 24 | 404 | False | HTTP 404 | https://microtube.tech/feed/ |
| Flexxon · careers | ats_jobs/jobstreet | 7 | 403 | False | HTTP 403 | https://sg.jobstreet.com/api/jobsearch/v5/search?siteKey=SG-Main&advertiserid=60509686&pageSize=100&page=1 |
| Carousell · careers | ats_jobs/jobstreet | 7 | 403 | False | HTTP 403 | https://sg.jobstreet.com/api/jobsearch/v5/search?siteKey=SG-Main&advertiserid=60526790&pageSize=100&page=1 |
| Taidii · careers | ats_jobs/jobstreet | 7 | 403 | False | HTTP 403 | https://sg.jobstreet.com/api/jobsearch/v5/search?siteKey=SG-Main&advertiserid=60536447&pageSize=100&page=1 |
| dConstruct Robotics · careers | ats_jobs/jobstreet | 7 | 403 | False | HTTP 403 | https://sg.jobstreet.com/api/jobsearch/v5/search?siteKey=SG-Main&advertiserid=63644137&pageSize=100&page=1 |

## Empty ATS boards

| Board | Kind | Empty reads | Last status | URL |
| --- | --- | --- | --- | --- |
| Horizon Quantum Computing · careers | ats_jobs/mycareersfuture | 29 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=201802755E&limit=100 |
| Scholarly · careers | ats_jobs/mycareersfuture | 28 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=202324923K&limit=100 |
| SINGROW · careers | ats_jobs/mycareersfuture | 24 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=201927365C&limit=100 |
| pQCee · careers | ats_jobs/mycareersfuture | 17 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=202228798G&limit=100 |
| Ajentik AI · careers | ats_jobs/mycareersfuture | 5 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=202446293K&limit=100 |

## Stale feeds

| Feed | Kind | Days since new item | Last change | URL |
| --- | --- | --- | --- | --- |
| https://api.lever.co/v0/postings/patsnap?mode=json |  | 104 | 2026-08-22T13:24:01+00:00 | https://api.lever.co/v0/postings/patsnap?mode=json |
| Carousell · press | rss | 85 | 2026-09-10T00:13:35+00:00 | https://press.carousell.com/feed/ |
| Curated Culture · blog | rss | 47 | 2026-10-18T19:22:15+00:00 | https://curatedculture.sg/blogs/news.atom |
| Finan · blog | rss | 47 | 2026-10-18T19:22:18+00:00 | https://finan.one/rss.xml |
| The Moonbeam Co · blog | rss | 47 | 2026-10-18T19:22:42+00:00 | https://themoonbeam.co/feed/ |
| Helios Applied Systems · news | rss | 47 | 2026-10-18T19:22:23+00:00 | https://www.heliosappliedsys.com/feed/ |
| StaffAny · blog | rss | 47 | 2026-10-18T19:22:41+00:00 | https://www.staffany.com/feed/ |
