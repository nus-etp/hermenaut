# Company page

One statically generated page per watchlist company: a header, then a main column (infographic + living brief, or a no-brief notice) beside a record column. Source: `src/app/c/[slug]/page.tsx`, `src/app/_components/brief-header.tsx`, `brief-infographic.tsx`, `brief-missing.tsx`, `brief-side.tsx`, `markdown.tsx`; data from `companies`, `briefs`, `funding`, `sources`, `metrics`, `editions` `.generated.json`.

## Sub-features

- Header: `Directory` back link → `/`, `h1` company name, `Also listed as <aliases>`, a freshness line (`Updated <d MMM yyyy>, <HH:mm> UTC · <relative age>` with a brief; `Latest signal <date> · <age>` without one; else `— no dated signals yet`), the description, and four facts that always render: `Sector`, `Country`, `Stage` (`* self-reported` when it comes from Startup SG), `Affiliations` (`— unclassified` / `— no data` / `— none on record` when missing).
- A company in the latest edition gets a blue-washed header and a `Moved in the <d MMM> edition` link → `/digests/<latest>/`.
- With a brief: the infographic `<img alt="<Name> infographic summarising profile, funding and recent signals">` from `/hermenaut/briefs/<slug>/infographic.png` (links to the PNG, plus `Open full size` in a new tab, first thesis sentence as caption), then the rendered `LIVING_BRIEF.md`. Stripped from the markdown: the `# ` title, `_Last updated:_`, the embedded infographic line, the whole `## Funding history` section, and the `Sector` / `Region` / `Stage` / `Stage / funding` bullets of `## Profile`.
- A brief without `infographic.png` shows a `Pending` stamp and `Infographic arrives with the next pipeline run.` instead of an image.
- Without a brief: `No brief yet` stamp + `No living brief yet: …`, then `Latest signal`: the company's items from the edition of its latest signal date (signal-type tape, headline link, source) and `From the <EEE d MMM yyyy> edition` → `/digests/<date>/`; or `Dated <date>.`; or `— no dated signals yet`.
- `Spotted something wrong? Report a correction on GitHub` (prefilled issue link) under the main column.
- Record column (`aside` labelled `<Name> record`), always all three sections: `On record` (Website, UEN, Latest signal — linked to its edition when one exists, Last funding), `Funding rounds` (date, stage + lead investors; others + source host, amount; `Disclosed total` footer; `— no disclosed rounds` when empty), `Tracked sources` (type label, label, host; `— no company sources tracked` when empty).
- `<title>` is `<Company name> · hermenaut`.

## How to get to it (user POV)

Click a company name in the directory listing or `Today’s movers` (`/`), in the metrics sheet (`/metrics/`), or in an edition's `What moved` / `Hiring and releases` (`/digests/<date>/`). Brief example: `horizon-quantum-computing`; brief + moved: whichever companies `editions.generated.json` lists in the newest edition; no-brief with funding rounds and a source: `cellivate-technologies`; no-brief with a latest-signal list: a brief-less mover (2026-12-04: `taidii`).

## Driving it with chrome-devtools

```bash
cdt() { .claude/skills/verify-site/scripts/cdt.sh "$RUN_DIR" "$@"; }
uid() { cdt take_snapshot | grep -m1 "$1" | grep -o 'uid=[^ ]*' | cut -d= -f2; }
.claude/skills/verify-site/scripts/browser.sh "$RUN_DIR" /
cdt fill "$(uid 'searchbox "Search companies')" "Horizon Quantum"
cdt click "$(uid 'link "Horizon Quantum Computing"')"
J='() => { const t = e => e ? e.innerText.replace(/\s+/g, " ").trim() : null; const img = document.querySelector("main figure img"); const aside = document.querySelector("main aside"); return {url: location.pathname, title: document.title, h1: t(document.querySelector("h1")), back: t(document.querySelector("main header a")), headerLines: [...document.querySelectorAll("main header > p, main header > div")].map(t), facts: [...document.querySelectorAll("main header dl > div")].map(t), img: img && {alt: img.alt, src: img.getAttribute("src"), loaded: img.complete && img.naturalWidth > 0}, noBrief: /No living brief yet/.test(document.querySelector("main").innerText), bodyH2: [...document.querySelectorAll("main article > div > div h2")].map(t), asideH2: [...aside.querySelectorAll("h2")].map(t), record: [...aside.querySelectorAll("section[aria-labelledby=brief-record] dl > div")].map(t), fundingRows: aside.querySelectorAll("section[aria-labelledby=brief-funding] tbody tr").length, fundingFoot: t(aside.querySelector("section[aria-labelledby=brief-funding] tfoot")), sources: [...aside.querySelectorAll("section[aria-labelledby=brief-sources] li")].map(t), latestSignal: t(document.querySelector("section[aria-labelledby=latest-signal]"))} }'
cdt evaluate_script "$J" > "$RUN_DIR/evidence/company-01.json"
cdt take_screenshot --fullPage true --filePath "$RUN_DIR/evidence/company-01-horizon.png"
```

The nav also has a `link "Directory"`; the back link is the second match in the snapshot (the one inside `main`).

Proof: URL is `/hermenaut/c/<slug>/`, `h1` equals the company name, `title` is `<name> · hermenaut`. Brief page: `bodyH2` equals the `## ` headings of `signals/briefs/<slug>/LIVING_BRIEF.md` minus `Funding history`, the infographic loaded (`naturalWidth > 0`, no 404 in `cdt list_network_requests`), `fundingRows` / `sources` match `funding.generated.json` / `sources.generated.json` for the slug. No-brief page: `noBrief` true, no `<img>`, `bodyH2` is `["Latest signal"]`, same record checks. Proved 2026-12-04: Horizon Quantum Computing via the directory row (`Updated 2 Dec 2026, 15:30 UTC · 2 days ago`, facts Quantum computing / Singapore / Series A / `— none on record`, 5 `h2`s Thesis, Profile, Recent signals, Older signals, Open questions, Profile body starts at `Founded`, infographic loaded, 3 funding rows, `Disclosed total $22.19M`, 3 sources, `Latest signal` → `/hermenaut/digests/2026-11-25/`); Ailytics via `Today’s movers` (`MOVED IN THE 3 DEC EDITION` → `/hermenaut/digests/2026-12-03/`); Taidii via `Today’s movers` (no brief, `Latest signal 3 Dec 2026 · yesterday`, one `RELEASE` item, `From the Thu 3 Dec 2026 edition`, `— no disclosed rounds`, 2 sources); Cellivate Technologies via the metrics sheet (no brief, `— no dated signals yet`, 4 funding rows, `Disclosed total $5.3M`, 1 source); back link `Directory` → `/hermenaut/`.

## Gotchas

- Slug is `toSlug(name)` from `build-data.mjs` (lowercase, NFKD, non-alnum → `-`). A brief attaches only when its `signals/briefs/<dir>/` name equals that slug; otherwise the page renders the no-brief layout and the build warns `Brief directories without a matching company: <dir>` — check `companies.generated.json`.
- `hasInfographic` is decided at build time from the PNG's existence, so a missing PNG shows `Pending`, never a broken image. On 2026-12-04 every brief had one, so the `Pending` state was read from source only.
- An unknown slug is a build-time 404 (`notFound()`), served as `404.html` by Pages; `http.server` returns its own 404 instead, so don't assert on the not-found page body locally.
- Brief markdown is rendered with `react-markdown` + `remark-gfm` (no `rehype-raw`); `http…` links open in a new tab.
- The header stage prefers the metrics stage and falls back to the latest funding stage; `Last funding` in the record column is always the latest disclosed round.
- Relative ages are computed against the build time (`meta.generatedAt`), not the visitor's clock.
