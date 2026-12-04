# Today: all editions index

`Today` in the header. The latest edition strip, then a table of every edition (one per `signals/updates/<date>.md`), newest first, grouped by month. Source: `src/app/digests/page.tsx`, `src/app/_components/edition-strip.tsx`, `edition-signal-tape.tsx`; data `editions.generated.json` (built by `buildMovers` in `build-data.mjs`).

## Sub-features

- Edition strip for the newest edition: `EDITION <date>`, `<n> companies moved · <n> signals`, signal-type tapes with counts, `Previous edition, <date>`, `Latest edition`, `Read the full edition` → `/digests/<latest>/`.
- `h1` `All editions` + `<n> daily editions since <oldest date> · newest first · days with no signals publish no edition`.
- Month group rows: `<Month yyyy> · <n> editions · <n> signals`.
- One row per edition: date link (`EEE d MMM`, plus a `Latest` tape on the newest) → `/digests/<date>/`, `Moved` (companies), `Signals` (items), `Signal mix` (type tapes with counts, in signal-priority order), `Top movers` (up to 3 names joined by ` · `, non-hiring/release movers first, then `+<n> more`).

## How to get to it (user POV)

Click `Today` in the header from any page, `All editions` on an edition page, or `Today’s edition` on the not-found page.

## Driving it with chrome-devtools

```bash
cdt() { .claude/skills/verify-site/scripts/cdt.sh "$RUN_DIR" "$@"; }
uid() { cdt take_snapshot | grep -m1 "$1" | grep -o 'uid=[^ ]*' | cut -d= -f2; }
.claude/skills/verify-site/scripts/browser.sh "$RUN_DIR" /
cdt click "$(uid 'link "Today"')"
cdt evaluate_script '() => { const t = e => e ? e.innerText.replace(/\s+/g, " ").trim() : null; const rows = [...document.querySelectorAll("main section table tbody tr")].filter(r => r.querySelector("th[scope=row]")); return {url: location.pathname, title: document.title, h1: t(document.querySelector("h1")), strip: t(document.querySelector("main header")), intro: t(document.querySelector("main section > div p")), months: [...document.querySelectorAll("main section table th[scope=colgroup]")].map(t), total: rows.length, first: rows.slice(0, 4).map(r => ({href: r.querySelector("a").getAttribute("href"), cells: [...r.cells].map(t)}))} }' > "$RUN_DIR/evidence/digests-index-01.json"
cdt take_screenshot --filePath "$RUN_DIR/evidence/digests-index-01.png"
```

Oracle:

```bash
ls signals/updates | grep -cE '^[0-9]{4}-[0-9]{2}-[0-9]{2}\.md$'
python3 -c "
import json,collections; e=sorted(json.load(open('site/apps/web/src/data/editions.generated.json'))['editions'],key=lambda x:x['date'],reverse=True)
for x in e[:4]: print(x['date'],x['companiesMoved'],x['signalCount'],x['signalTypeCounts'],[m['name']+':'+m['signalType'] for m in x['movers']])
mo=collections.OrderedDict()
for x in e: a=mo.setdefault(x['date'][:7],[0,0]); a[0]+=1; a[1]+=x['signalCount']
print(len(e),dict(mo))"
```

Proof: URL `/hermenaut/digests/`, title `Today · hermenaut`, `total` equals the file count and `meta.totalDigests`, the first row is the newest file date, each sampled row's Moved / Signals / Signal mix equal the oracle's `companiesMoved` / `signalCount` / `signalTypeCounts`, and the month rows equal the oracle's per-month counts. Proved 2026-12-04: 80 editions since 12 May 2026, `December 2026 · 3 editions · 23 signals`, `November 2026 · 13 editions · 166 signals`; first row `Thu 3 Dec LATEST | 5 | 6 | RELEASE5 NEWS1 | Flexxon · Tuc Thoi Service Corporation · Ailytics · +2 more`, second `Wed 2 Dec | 7 | 9 | FUNDING2 PATENT1 RELEASE2 NEWS2 HIRING2 | Ailytics · Dana · Patsnap · +4 more` (= oracle); `Wed 2 Dec` → `/hermenaut/digests/2026-12-02/`.

## Gotchas

- Only `signals/updates/` is shown; Layer 2 output (`signals/agent/<date>.md`) is not an edition here.
- Dates are file names; `build-data.mjs` drops any file not named `YYYY-MM-DD.md`, so a malformed name gets no row and isn't counted.
- Counts are parsed items, not headings: a signal is a `- **headline** — source` bullet under a `##`/`###` company heading (`Run at …` headings are skipped), de-duplicated per company by URL; a heading without item bullets is not a mover. Headings resolve to a company by name, alias, slug or unique name prefix; the build warns `Digest headings without a matching company` for the rest (they still show, unlinked).
- Signal types are inferred by `signalTypeOf` in `build-data.mjs` from headline, source and URL; `Release` and `Hiring` are the "quiet" types.
- Below 640px the table rows stack and `Moved`/`Signals` collapse into `<n> moved · <n> signals` next to the date.
