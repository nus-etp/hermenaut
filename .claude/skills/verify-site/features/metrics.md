# Metrics sheet

A sortable, filterable table of hard public numbers per company, ranked by disclosed funding by default, with the method shown and a CSV export. Source: `src/app/metrics/page.tsx`, `src/app/_components/metrics-table.tsx`, `metrics-columns.tsx`, `metrics-summary.tsx`, `metrics-legend.tsx`, `metrics-csv.tsx`, `metrics-rank-list.tsx`; data `metrics.generated.json` (built in `build-data.mjs` from `data/companies.json` and `data/metrics/`).

## Sub-features

- Four summary figures over the visible rows: `On the sheet` (`<n>` `of <total> watchlisted`), `Funding disclosed` (`<n> companies`), `Open roles` (`<n> hiring`), `Investor-listed`.
- `How to read this` legend (link `Full method on About & method` → `/about/`) with a `Column definitions and sources` disclosure.
- Columns: `#` (rank), then sortable header buttons `Company`, `Composite`, `Funding`, `Rounds`, `Stage · round`, `Open roles`, `Stars`, `HN 30d`, `Signals 90d`, `Age`, `Headcount`, `Investors`.
- Default sort: `Funding` descending. `Composite` is optional: mean percentile (among companies with a value > 0, ties share the mean rank) of funding, open roles, stars, HN 30d, headcount floor and investor listings, ×100, 1 decimal, shown with `<k>/6` inputs; a missing metric counts as 0. Percentiles are over all companies, struck-off included, so filters never change a score. Ranking by it shows the caveat `Ranked by Composite: it rewards breadth of public evidence…`.
- Sorting: a header click on another column switches to it in its default direction (asc for `Company`, desc otherwise) → `?sort=score|name|rounds|latestRound|jobs|stars|hn|signals|age|employees|backers` (`funding` is never written); clicking the active header flips it → `&dir=` only when it differs from the column default. The `Rank by` select and the direction button (`Highest first` / `Lowest first`, `A to Z` / `Z to A`, `Newest first` / `Oldest first`) do the same. Active `<th>` carries `aria-sort`; the others `none`.
- `— no data` cells sort last in both directions; `#` is blank (sr-only `Not ranked`) on those rows.
- HN counts for short or common-word names (`ambiguousName`) are struck through (`span.line-through`), excluded from the HN sort and from the composite.
- Filters: search box `Search companies by name` (name only, ≥2 chars, `Clear search` ×) → `?q=`; selects `Sector` → `?sector=`, `Stage` → `?stage=`, `Country` → `?country=`; `Include struck-off` checkbox → `?inactive=1`. Struck-off companies are hidden by default; when included they come last under `Struck off · Closed or winding up at ACRA · <n> companies · grouped last, never ranked`.
- Status line: `<n> companies[ + <m> struck off] · metrics as of <d MMM yyyy>[ · Clear filters]`. No rows: `No companies match these filters. Clear filters`.
- `Download CSV (<n> rows)`: the visible rows in the current order as `hermenaut-metrics-<asOf>.csv`.
- Company name → `/c/<slug>/`; movers of the latest edition are washed blue.
- Phone width (< 768px): a ranked list (`#`, company, the active column; 50 rows then `Show all <n> companies`), `Filters` sheet, `Show notes`, and `Show the full table (scrolls sideways)`.

## How to get to it (user POV)

Click `Metrics` in the header from any page.

## Driving it with chrome-devtools

```bash
cdt() { .claude/skills/verify-site/scripts/cdt.sh "$RUN_DIR" "$@"; }
uid() { cdt take_snapshot | grep -m1 "$1" | grep -o 'uid=[^ ]*' | cut -d= -f2; }
.claude/skills/verify-site/scripts/browser.sh "$RUN_DIR" /
E="$RUN_DIR/evidence"
cdt click "$(uid 'link "Metrics"')"
J='() => { const t = e => e ? e.innerText.replace(/\s+/g, " ").trim() : null; const rows = [...document.querySelectorAll("#metrics-full-table tbody tr")].filter(r => r.cells.length > 2); const active = document.querySelector("#metrics-full-table th[aria-sort]:not([aria-sort=none])"); const idx = active ? active.cellIndex : 3; const tiles = [...document.querySelectorAll("main dl")].find(d => d.offsetParent); return {url: location.pathname + location.search, sort: active && t(active) + ":" + active.getAttribute("aria-sort"), count: t([...document.querySelectorAll("p[aria-live]")].find(p => /companies/.test(p.innerText))), tiles: tiles && [...tiles.children].map(t), csv: t([...document.querySelectorAll("button")].find(b => /Download CSV/.test(b.innerText))), compositeNote: /Ranked by Composite/.test(document.querySelector("main").innerText), rows: rows.length, top5: rows.slice(0, 5).map(r => [t(r.cells[0]), r.cells[1].querySelector("a")?.innerText, t(r.cells[idx])]), struck: document.querySelectorAll("#metrics-full-table tbody span.line-through").length, group: [...document.querySelectorAll("#metrics-full-table tbody td[colspan]")].map(t)} }'
cdt evaluate_script "$J" > "$E/metrics-01-default.json"
cdt take_screenshot --filePath "$E/metrics-01-default.png"
cdt click "$(uid 'button "COMPOSITE"')"
cdt evaluate_script "$J" > "$E/metrics-02-composite.json"
cdt click "$(uid 'button "HN 30D"')"
cdt evaluate_script "$J" > "$E/metrics-03-hn.json"
cdt click "$(uid 'checkbox "Include struck-off"')"
cdt evaluate_script "$J" > "$E/metrics-04-inactive.json"
```

Other handles: `cdt fill "$(uid 'searchbox "Search companies by name"')" quantum`, `cdt fill "$(uid 'combobox "COUNTRY"')" Singapore` (also `"SECTOR"`, `"STAGE"`, `"Rank by"` with the option label, e.g. `Company`), `button "Highest first"`, `button "Clear filters"`, `button "Download CSV`, `DisclosureTriangle "Column definitions and sources"`.

CSV: the button saves a blob through a temporary `<a download>`; capture it instead of looking for a file:

```bash
cdt evaluate_script '() => { window.__csv = []; const make = URL.createObjectURL; URL.createObjectURL = b => { b.text().then(x => window.__csv.push(x)); return make.call(URL, b); }; const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { window.__csvName = this.download; if (!this.download) click.call(this); }; return "hooked" }'
cdt click "$(uid 'button "Download CSV')"
cdt evaluate_script '() => ({name: window.__csvName, lines: window.__csv[0].split("\n").slice(0, 3)})'
```

Oracle (independent re-implementation of the default ranking, the summary figures and the composite):

```bash
python3 -c "
import json;d=json.load(open('site/apps/web/src/data/metrics.generated.json'));C=d['companies']
M=[lambda c:c.get('fundingUsd'),lambda c:c.get('jobsOpen'),lambda c:c.get('githubStars'),lambda c:None if c.get('ambiguousName') else c.get('hn30d'),lambda c:c.get('employeesFloor'),lambda c:len(c['backers'])]
def pr(v):
 p=sorted(x for x in v if isinstance(x,(int,float)) and x>0);n=len(p);f={};l={}
 for i,x in enumerate(p): f.setdefault(x,i);l[x]=i
 return [((f[x]+l[x]+2)/2/n if isinstance(x,(int,float)) and x>0 else 0) for x in v]
R=[pr([m(c) for c in C]) for m in M]
S={c['slug']:(round(sum(r[i] for r in R)/6*1000)/10,sum(r[i]>0 for r in R)) for i,c in enumerate(C)}
A=[c for c in C if not c['inactive']]
def top(key,n=5):
 v=[c for c in A if key(c) is not None]; return [(c['name'],key(c)) for c in sorted(v,key=lambda c:(-key(c),c['name'].lower()))[:n]]
print(len(A),'companies +',len(C)-len(A),'struck off of',len(C))
print('funding',top(lambda c:c.get('fundingUsd')))
print('tiles funded',sum(c.get('fundingUsd') is not None for c in A),'usd',sum(c.get('fundingUsd') or 0 for c in A),'roles',sum(c.get('jobsOpen') or 0 for c in A),'hiring',sum((c.get('jobsOpen') or 0)>0 for c in A),'investor-listed',sum(bool(c['backers']) for c in A))
print('composite',top(lambda c:S[c['slug']][0] if S[c['slug']][1] else None))
print('hn',top(lambda c:None if c.get('ambiguousName') else c.get('hn30d'),3))
print('struck visible',sum(1 for c in A if c.get('ambiguousName') and c.get('hn30d') is not None),'all',sum(1 for c in C if c.get('ambiguousName') and c.get('hn30d') is not None))"
```

Proof: default load shows `FUNDING:descending`, URL `/hermenaut/metrics/`, the status line `<active> companies · metrics as of <date>`, top-5 names equal the oracle's funding order, the summary figures and struck count equal the oracle; after `COMPOSITE` the URL is `?sort=score`, the caveat shows and the top-5 names and scores equal the oracle; after `HN 30D` the URL is `?sort=hn` and the top rows equal the oracle's HN order; after `Include struck-off` the URL gains `inactive=1`, the status line gains `+ <m> struck off` and the group row appears. Proved 2026-12-04: `471 companies · metrics as of 3 Dec 2026`, figures `471 of 513 watchlisted` / `$1.0B, 34 companies` / `67, 4 hiring` / `21`, funding top Carousell $441M / Patsnap $352M / Constructor.io $55.0M / Pinhome $50.0M / Qapita $26.5M, 50 struck (= oracle); composite Patsnap 49.5 / BEEX 34.2 / Carousell 31.7 / Constructor.io 29.1 / Cellivate Technologies 27.9 (= oracle); HN remarkably 132 / Librarian 27 / Scholarly 26, second click `?sort=hn&dir=asc` (`Lowest first`), third `?sort=hn`, `FUNDING` → `/hermenaut/metrics/`; `quantum` + `Singapore` → `?q=quantum&country=Singapore`, 1 row, figures recomputed (`1 of 513`); `Series A` + `Quantum computing` → `?stage=Series+A&sector=Quantum+computing`, Horizon Quantum Computing, CSV `hermenaut-metrics-2026-12-03.csv` with the 23-column header and that one row; `zzzqqq` → `No companies match these filters.`, `Clear filters` → `/hermenaut/metrics/`; struck-off on → `471 companies + 42 struck off`, 513 rows, 56 struck, group row `42 companies`; `Cellivate Technologies` → `/hermenaut/c/cellivate-technologies/`; at 400px the rank list shows `1 Carousell … $441M` and `Show the full table` reveals the table.

## Gotchas

- The table is inside `<Suspense>` (`Loading metrics…`); prove it in the browser after hydration, not with curl.
- Search matches the company name only, from 2 characters (the directory matches aliases too, from 1).
- `Country` here is `companies.json` `country`; the directory's `Country` filter uses the brief-derived region, so the two counts differ slightly (2026-12-04: 349 vs 354 for Singapore).
- An HN value of `0` displays as `0` and is a value: it ranks (first when ascending) rather than sinking with the blanks.
- `metrics as of` (header and status line) is the newest `metricsAsOf` across companies, i.e. the last metrics snapshot in `data/metrics/`; the CSV file name uses the same date. `metrics.generated.json` `asOf` is the build date and is only the fallback.
- `Stage · round` sorts by the latest round *date*; the `Stage` filter matches the stage label.
- Name ties: JS uses `localeCompare`, Python sorts by code point; compare as sets when values tie.
- The oracle uses Python `round()` (half to even) where the page uses `Math.round` (half up); a score landing exactly on a `.x5` boundary can differ by 0.1.
- The summary figures and the phone rank list exist twice in the DOM (desktop and phone placements); read the visible one (`offsetParent`).
- Known product gap (2026-12-04): after a header was toggled back to its default direction (e.g. `HN 30D` ×3), `Rank by` → `Company` shows `Z to A` while the URL is `?sort=name`; a reload shows `A to Z`. Start direction checks from a fresh load.
