# Company directory

The home page: the latest edition strip, a `Today’s movers` table, a filter rail and the `Full listing` table of every watchlist company. Source: `src/app/page.tsx`, `src/app/_components/company-directory.tsx`, `directory-query.tsx`, `directory-rows.tsx`, `directory-filters.tsx`, `directory-listing.tsx`, `directory-movers.tsx`, `edition-strip.tsx`.

## Sub-features

- Edition strip: `EDITION <EEE d MMM yyyy>`, `<n> companies moved · <n> signals`, `Latest edition · <relative age>`, links `Previous edition, <date>` and `Read the full edition` → `/digests/<latest>/`.
- `Today’s movers`: one row per company in the latest edition (Company → `/c/<slug>/`, Sector, Signal type, What changed, Source (external), `<n> new`, Age). Empty edition: `Nothing on the watchlist moved in this edition.`
- Search box (`Search by name or alias`): case-insensitive substring over name + aliases only, active from the first character → `?q=`. No highlighting.
- Filter rail, checkboxes labelled `<option> <count>`: `Sector` (top 7 tags + `Unclassified`, `+ <n> more sectors` reveals the rest) → `?sector=`; collapsed groups `Country` → `?region=`, `Stage` → `?stage=`, `Source type` → `?source=` (raw type, e.g. `rss`, shown as `News feed`); `Status`: `Moved in this edition` / `Has a living brief` / `Hide struck-off` → `?status=moved,brief,hide-struck`. Values are comma-joined; within a group = OR (status flags = AND), across groups = AND.
- `<k> filter(s) on` + `Clear all` (clears search and filters, keeps the sort).
- Full listing columns: Company, Sector, Country, Stage, About, Brief (`Yes` link / `No`), Last signal (compact age: `1d`, `5mo`). Every header except About is a sort button → `?sort=name|sector|country|stage|brief` (`signal` is the default and never written); clicking the active header flips it → `&dir=` (only written when it differs from the column default: asc for name/sector/country, desc for signal/stage/brief). Active `<th>` carries `aria-sort`.
- Default order: latest signal date desc, then movers, then companies with a brief, then name. Struck-off companies always come last under a `Struck off · Closed or winding up at ACRA · <n> companies` group row, with a struck-through name and a status stamp.
- Status line: `Latest signal first, movers on top · struck-off listed last` by default; `<n> match(es) · Sorted by <column>, ascending|descending · struck-off listed last` with filters / another sort.
- Paging: 50 rows, then `Show next <n>` / `Show all <n> remaining` and `<n> listed so far`; resets when filters or sort change.
- Empty state: `No match` stamp, `No company on the watchlist matches these filters.`, `Reset filters` (keeps the sort).
- URL-state restore: loading `/?stage=…&status=…&sort=…` reproduces the view and opens the collapsed groups that have a selection.
- Row name → `/c/<slug>/`; movers are washed blue and carry a `Moved in this edition` dot.
- Phone width (< 768px): rows become stacked links in an `ol`, the rail collapses behind `Filters (<n>)` with `Show results`, and a `Sort` select replaces the header buttons.

## How to get to it (user POV)

Open the site root, or click `Directory` / the `hermenaut` logo in the header from any page, or `Directory` (back link) on a company page.

## Driving it with chrome-devtools

```bash
cdt() { .claude/skills/verify-site/scripts/cdt.sh "$RUN_DIR" "$@"; }
uid() { cdt take_snapshot | grep -m1 "$1" | grep -o 'uid=[^ ]*' | cut -d= -f2; }
.claude/skills/verify-site/scripts/browser.sh "$RUN_DIR" /
E="$RUN_DIR/evidence"
J='() => { const s = document.querySelector("section[aria-labelledby=\"listing-heading\"]"); const names = [...s.querySelectorAll("tbody td:first-child a")].map(a => a.innerText); return {url: location.pathname + location.search, note: s.querySelector("p[aria-live]").innerText, sort: [...s.querySelectorAll("th[aria-sort]")].map(t => t.innerText + ":" + t.getAttribute("aria-sort")), rows: names.length, first: names.slice(0, 8), checked: [...document.querySelectorAll("aside input:checked")].map(i => i.closest("label").innerText.replace(/\s+/g, " ")), empty: /No company on the watchlist matches/.test(s.innerText)} }'
cdt take_screenshot --filePath "$E/directory-01-before.png"
cdt evaluate_script "$J" > "$E/directory-01-default.json"
cdt fill "$(uid 'searchbox "Search companies')" "quantum"
cdt click "$(uid 'DisclosureTriangle "COUNTRY')"
cdt click "$(uid 'checkbox "Singapore ')"
cdt click "$(uid 'button "COMPANY"')"
cdt evaluate_script "$J" > "$E/directory-02-filtered.json"
cdt take_screenshot --filePath "$E/directory-02-filtered.png"
```

Other handles: `checkbox "Has a living brief`, `checkbox "AI `, `button "+ 15 more sectors"`, `DisclosureTriangle "STAGE` / `"SOURCE TYPE`, `button "Clear all"`, `button "Reset filters"`, `button "Show next 50"`, `button "Show all `; movers and listing rows are `link "<Company name>"` (a mover appears twice: movers table first, listing second). Phone width: `button "Filters"`, `combobox "Sort"` (`cdt fill <uid> "Company"`), `button "Show results"`.

Oracle (search + country; stage and struck-off come from the metrics rows, not `companies`):

```bash
python3 -c "
import json,sys; q=sys.argv[1].lower(); D='site/apps/web/src/data/'
c=json.load(open(D+'companies.generated.json')); m={x['slug']:x for x in json.load(open(D+'metrics.generated.json'))['companies']}
hit=[x for x in c if q in ' '.join([x['name']]+x['aliases']).lower() and (len(sys.argv)<3 or x.get('region')==sys.argv[2])]
print(len(hit),'of',len(c),sorted(x['name'] for x in hit),'| struck-off',sum(m[x['slug']]['inactive'] for x in c),'| brief',sum(x['hasBrief'] for x in c))" quantum Singapore
```

Proof: URL is `/hermenaut/?q=quantum&region=Singapore&sort=name`, the status line reads `<oracle count> match(es) · Sorted by company, ascending · struck-off listed last`, the row names equal the oracle set, `COMPANY:ascending` is the only `aria-sort`. Proved 2026-12-04 (513 companies, 59 briefs, 42 struck off): default `Latest signal first, movers on top · struck-off listed last`, 50 rows, the 5 movers first; `quantum` → `?q=quantum`, `1 match`, Horizon Quantum Computing (the three description-only hits no longer match); `q` → 37 matches (= oracle; one character is enough); + `Singapore` → `&region=Singapore`, 12; + `Has a living brief` → `&status=brief`, 3; + `AI` and `SaaS` → `&sector=AI,SaaS`, 1 (Tacniq), `5 filters on`; `Clear all` → `/hermenaut/`; `Moved in this edition` → `?status=moved`, 5 (= oracle); `+ 15 more sectors` → `Quantum computing` + Source type `News feed` → `?sector=Quantum+computing&source=rss`, 1; `COMPANY` header ×3 → `?sort=name` (1N Robotics first), `?sort=name&dir=desc` (Zoala first), `?sort=name`; `zzzqqq` → `0 matches`, `No match`, `Reset filters` → `/hermenaut/?sort=name`; deep link `?stage=Series%20A&status=hide-struck&sort=stage` → 7 matches, `STAGE:descending`, `Series A 8` and `Hide struck-off 42` checked, Stage group open; `Show next 50` → 100 rows, `Show all 413 remaining` → 513 rows with the `Struck off … 42 companies` group row; row link → `/hermenaut/c/horizon-quantum-computing/`; mover link `Taidii` → `/hermenaut/c/taidii/`; at 400px `Sort` = Company + `Filters` → `Has a living brief` → `Show results` → `/hermenaut/?sort=name&status=brief`, `59 matches`, 50 stacked rows, table hidden.

## Gotchas

- Filter state lives only in the URL (nuqs); there is no localStorage. A reload keeps it, navigating to `/` clears it. The "show more" count is component state and resets on reload.
- The `Stage` filter and column use the metrics stage (`metrics.generated.json` `stage`: latest disclosed round, else the Startup SG self-reported stage, marked `*`), not `companies.fundingStages`; Carousell is `Strategic`, not `Series A`.
- `Country` writes `?region=`; the option values are the short region names in `companies.generated.json` `region`.
- Sector options are canonical tags (`sectorTags`); a company with none is in the `Unclassified` bucket (`?sector=Unclassified`).
- The rail and the listing are inside `<Suspense>`: static HTML (curl) holds `Loading filters…` and an unfiltered first page — filtering and sorting must be proved in the browser, after hydration.
- Both layouts are in the DOM; the phone `ol` is `display:none` at desktop width (and the table at phone width), so count rows in the visible one.
- `Show all` makes Next prefetch every company route, which floods the console with infographic preload warnings; they are not errors.
