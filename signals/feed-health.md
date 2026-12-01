# Feed health

_Last checked: 2026-12-01 (UTC)_  
14 dead · 4 empty · 2 stale · 187 sources tracked  (dead = ≥3 consecutive failures; empty = ATS board with zero postings on ≥3 consecutive reads; stale = no new items in >45 days)

Dead **firehose/rss** feeds are auto-recovered each run via the Parallel reader fallback in `collect-candidates.py`; a dead feed below is one even the reader couldn't reach, or a kind (`github_org`/`ats_jobs`) the Markdown fallback doesn't cover. Prune or replace those in `data/feeds.json` / `data/companies.json`.

## Dead feeds

| Feed | Kind | Fails | Last status | Jina-recoverable | Last error | URL |
| --- | --- | --- | --- | --- | --- | --- |
| PharLyfe+ · news | rss | 77 | 404 | True | HTTP 404 | https://pharlyfeplus.com/news-update/f.rss |
| The Edge Singapore | firehose | 45 | 403 | True | HTTP 403 | https://www.theedgesingapore.com/rss.xml |
| Flow Coffee · blog | rss | 33 | 404 | True | HTTP 404 | https://www.flowcoffee.sg/blog-feed.xml |
| BEEX · press | html_scrape | 32 | 404 | False | HTTP 404 | https://beex.sg/in-the-press/ |
| SilentConvo · blog | html_scrape | 32 | 404 | False | HTTP 404 | https://silentconvo.io/blog |
| Cellivate Technologies · press | html_scrape | 32 | 404 | False | HTTP 404 | https://www.cellivatetech.com/recognition |
| Synectify · news | html_scrape | 32 | -1 | False | <urlopen error [Errno -2] Name or service not known> | https://www.synectify.com/news.html |
| https://microtube.tech/feed/ |  | 24 | 404 | False | HTTP 404 | https://microtube.tech/feed/ |
| Flexii · blog | rss | 22 | 404 | True | HTTP 404 | https://flexii.net/sg/feed/ |
| Vietnam Investment Review | firehose | 12 | 400 | True | HTTP 400 | https://vir.com.vn/rss_feed/ |
| Flexxon · careers | ats_jobs/jobstreet | 4 | 403 | False | HTTP 403 | https://sg.jobstreet.com/api/jobsearch/v5/search?siteKey=SG-Main&advertiserid=60509686&pageSize=100&page=1 |
| Carousell · careers | ats_jobs/jobstreet | 4 | 403 | False | HTTP 403 | https://sg.jobstreet.com/api/jobsearch/v5/search?siteKey=SG-Main&advertiserid=60526790&pageSize=100&page=1 |
| Taidii · careers | ats_jobs/jobstreet | 4 | 403 | False | HTTP 403 | https://sg.jobstreet.com/api/jobsearch/v5/search?siteKey=SG-Main&advertiserid=60536447&pageSize=100&page=1 |
| dConstruct Robotics · careers | ats_jobs/jobstreet | 4 | 403 | False | HTTP 403 | https://sg.jobstreet.com/api/jobsearch/v5/search?siteKey=SG-Main&advertiserid=63644137&pageSize=100&page=1 |

## Empty ATS boards

| Board | Kind | Empty reads | Last status | URL |
| --- | --- | --- | --- | --- |
| Horizon Quantum Computing · careers | ats_jobs/mycareersfuture | 26 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=201802755E&limit=100 |
| Scholarly · careers | ats_jobs/mycareersfuture | 25 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=202324923K&limit=100 |
| SINGROW · careers | ats_jobs/mycareersfuture | 21 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=201927365C&limit=100 |
| pQCee · careers | ats_jobs/mycareersfuture | 14 | 200 | https://api.mycareersfuture.gov.sg/v2/jobs?uen=202228798G&limit=100 |

## Stale feeds

| Feed | Kind | Days since new item | Last change | URL |
| --- | --- | --- | --- | --- |
| https://api.lever.co/v0/postings/patsnap?mode=json |  | 100 | 2026-08-22T13:24:01+00:00 | https://api.lever.co/v0/postings/patsnap?mode=json |
| Carousell · press | rss | 82 | 2026-09-10T00:13:35+00:00 | https://press.carousell.com/feed/ |
