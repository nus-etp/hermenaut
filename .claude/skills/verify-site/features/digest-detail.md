# Edition detail

One day's `signals/updates/<date>.md`, restructured into "what moved" per company rather than rendered as markdown. Source: `src/app/digests/[date]/page.tsx`, `src/app/_components/edition-strip.tsx`, `edition-movers.tsx`; data `editions.generated.json`.

## Sub-features

- Edition strip as the `h1`: `EDITION <EEE d MMM yyyy>`, `<n> companies moved · <n> signals`, signal-type tapes with counts.
- Pager (`navigation "Editions"`): `Previous edition, <date>` (or the text `First edition`), `Next edition, <date>` (or `Latest edition`), `All editions` → `/digests/`.
- `Show signals` filter: one checkbox per signal type present (`<Type> <count>`), all checked; unchecking hides that type's items, and `Show all types` appears. Only rendered when the edition has more than one type. Not mirrored into the URL.
- `What moved` table: companies with at least one non-hiring/release item, ranked by their most significant signal type, then item count. Company name → `/c/<slug>/` (plain text when the heading matched no company) with its sector; each item is a type tape, the headline (external link) and a source label; `Also <n> hiring or release signal(s) below` when the company has quiet items too; `Signals` count.
- `Hiring and releases` disclosure (closed by default; `Show` / `Hide`): summary `<n> hiring signal(s) · <n> release(s) across <n> companies`, then `Open roles · <n>` and `App and product releases · <n>` lists per company. It opens by itself when only hiring/release types are left checked.
- Empty `What moved`: `Nothing beyond hiring and releases in this edition.` or, when filtered, `No signals of the selected types.`
- `<title>` is `Edition · <d MMM yyyy> · hermenaut`.

## How to get to it (user POV)

`Today` in the header → click a date; `Read the full edition` on the home page or the Today page; `Moved in the <date> edition`, `From the <date> edition` or the record column's `Latest signal` date on a company page.

## Driving it with chrome-devtools

```bash
cdt() { .claude/skills/verify-site/scripts/cdt.sh "$RUN_DIR" "$@"; }
uid() { cdt take_snapshot | grep -m1 "$1" | grep -o 'uid=[^ ]*' | cut -d= -f2; }
.claude/skills/verify-site/scripts/browser.sh "$RUN_DIR" /digests/
cdt click "$(uid 'link "Wed 2 Dec"')"
J='() => { const t = e => e ? e.innerText.replace(/\s+/g, " ").trim() : null; const q = document.querySelector("main details"); return {url: location.pathname, title: document.title, h1: t(document.querySelector("h1")), strip: t(document.querySelector("main header")), pager: [...document.querySelectorAll("nav[aria-label=Editions] > *")].map(e => t(e) + (e.getAttribute("href") ? " -> " + e.getAttribute("href") : "")), filter: [...document.querySelectorAll("main fieldset label")].map(l => t(l) + (l.querySelector("input").checked ? " [x]" : " [ ]")), showAll: !!document.querySelector("main fieldset button"), moved: [...document.querySelectorAll("section[aria-labelledby=what-moved] tbody tr")].map(r => ({name: t(r.cells[0].querySelector("a, span")), href: r.cells[0].querySelector("a")?.getAttribute("href"), items: [...r.cells[1].querySelectorAll("li")].map(t), n: t(r.cells[2])})), movedEmpty: t(document.querySelector("section[aria-labelledby=what-moved] > p")), quiet: q && {open: q.open, summary: t(q.querySelector("summary")), groups: [...q.querySelectorAll("section")].map(s => ({h3: s.querySelector("h3").textContent, companies: s.querySelectorAll(":scope > ul > li").length}))}} }'
cdt evaluate_script "$J" > "$RUN_DIR/evidence/digest-01.json"
cdt click "$(uid 'checkbox "Funding')"
cdt evaluate_script "$J" > "$RUN_DIR/evidence/digest-02-filtered.json"
cdt click "$(uid 'DisclosureTriangle "HIRING AND RELEASES')"
cdt click "$(uid 'link "Previous edition, ')"
cdt evaluate_script '() => location.pathname' >> "$RUN_DIR/evidence/digest-02-filtered.json"
cdt take_screenshot --fullPage true --filePath "$RUN_DIR/evidence/digest-01.png"
```

Pick the date link from the Today page snapshot (`link "<EEE d MMM>"`; the newest is `link "<EEE d MMM> LATEST"`). Other handles: `button "Show all types"`, `link "Next edition, `, `link "All editions"`.

Proof: every company heading with item bullets in `signals/updates/<date>.md` (`grep -E '^#{2,3} |^\s*- \*\*' signals/updates/<date>.md`) appears once, in `What moved` or under `Hiring and releases`, with every bullet as one item; strip counts equal the oracle edition's `companiesMoved` / `signalCount` / `signalTypeCounts`; the pager targets equal the oracle's `prevDate` / `nextDate` (the neighbouring *files*). Proved 2026-12-04: 2026-12-02 shows `7 companies moved · 9 signals`, `FUNDING2 PATENT1 RELEASE2 NEWS2 HIRING2`, `What moved` = Ailytics, Dana, Patsnap (`Also 2 hiring or release signals below`), BEEX, Flexxon, quiet section `2 hiring signals · 2 releases across 3 companies` (Patsnap; AiSee, Carousell) = the 7 headings / 9 bullets of the file; unchecking `Funding` leaves Patsnap, BEEX, Flexxon and shows `Show all types`; the disclosure opens on click; `Previous edition` → `/hermenaut/digests/2026-12-01/`, `Next edition` ×2 → `/hermenaut/digests/2026-12-03/` with the text `Latest edition`; `Flexxon` → `/hermenaut/c/flexxon/`; `All editions` → `/hermenaut/digests/`; the oldest, 2026-05-12, shows `First edition`, no filter (one type, `HIRING14`), `Nothing beyond hiring and releases in this edition.` and `14 hiring signals across 1 company`.

## Gotchas

- Dates without an updates file are skipped (no empty days), so "previous" is the previous *file*, not yesterday.
- The page is built from parsed items, not the markdown: prose, sub-bullets and headings without `- **headline** — source` bullets do not render. The bare URL line after a bullet becomes that item's link.
- The source label drops the company's own name and the date from the bullet's `— a · b · date` tail; with no label left, the link's host is shown.
- An updates file with no parsable items still gets an edition page (`0 companies moved`); on 2026-12-04 there was none, so that state was read from source only.
- The quiet section is a `<details>`: its content is in the DOM while closed (`innerText` is empty, `textContent` is not).
