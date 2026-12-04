# About & method, header, footer, not-found

The static method page plus the chrome every route shares. Source: `src/app/about/page.tsx`, `src/app/layout.tsx`, `src/app/_components/header.tsx`, `primary-nav.tsx`, `footer.tsx`, `src/app/not-found.tsx`.

## Sub-features

- Header (sticky): logo `hermenaut` → `/`; nav `Directory`, `Today`, `Metrics`, `About & method` (`About` below 640px), the current section marked `aria-current="page"` (`Directory` also on `/c/…`, `Today` on `/digests/…`); from 1024px wide, `NUSX watchlist · <n> companies · metrics as of <d MMM yyyy>`.
- Footer: `Last build <d MMM yyyy, HH:mm> UTC · <n> living briefs · <n> daily digests`, links `About & method` → `/about/` and `Source on GitHub` (external).
- `/about/`: `h1` `About & method`, an intro naming the watchlist size, then `How a day's edition is made`, `Where the metrics come from`, `Reading the sheet`. Title `About & method · hermenaut`.
- Not-found page (`404.html` on Pages): `Not on the sheet` stamp, `Nothing tracked here`, links `Search the directory` → `/` and `Today’s edition` → `/digests/`.
- `Skip to content` link (first focusable element) → `#main-content`.

## How to get to it (user POV)

`About & method` in the header or footer of any page, or `Full method on About & method` in the metrics legend.

## Driving it with chrome-devtools

```bash
cdt() { .claude/skills/verify-site/scripts/cdt.sh "$RUN_DIR" "$@"; }
uid() { cdt take_snapshot | grep -m1 "$1" | grep -o 'uid=[^ ]*' | cut -d= -f2; }
.claude/skills/verify-site/scripts/browser.sh "$RUN_DIR" /
cdt click "$(uid 'link "About & method"')"
cdt evaluate_script '() => ({url: location.pathname, title: document.title, h1: document.querySelector("h1").innerText, h2: [...document.querySelectorAll("main h2")].map(h => h.innerText), intro: document.querySelector("main article p").innerText.slice(0, 120), header: document.querySelector("header p")?.innerText, footer: document.querySelector("footer p").innerText, footerLinks: [...document.querySelectorAll("footer a")].map(a => a.innerText + " -> " + a.getAttribute("href")), navCurrent: document.querySelector("nav[aria-label=Primary] a[aria-current=page]")?.innerText})' > "$RUN_DIR/evidence/about-01.json"
cdt take_screenshot --filePath "$RUN_DIR/evidence/about-01.png"
```

Proof: URL `/hermenaut/about/`, the three `h2`s, `navCurrent` is `About & method`, and the header / intro / footer numbers equal `meta.generated.json` (`totalCompanies`, `totalBriefs`, `totalDigests`, `generatedAt` in UTC). Proved 2026-12-04: `NUSX watchlist · 513 companies · metrics as of 3 Dec 2026`, intro `… NUSX watchlist of 513 …`, `Last build 4 Dec 2026, 04:19 UTC · 59 living briefs · 80 daily digests` (= meta); logo → `/hermenaut/`.

## Gotchas

- `launch.sh` and `doctor.sh` key on the header text `NUSX watchlist · <n> companies` in the index HTML; if the header copy changes, fix those two greps first.
- The not-found page cannot be reached locally: `python3 -m http.server` answers unknown paths with its own 404 instead of `404.html`. Check that `RUN_DIR/www/hermenaut/404.html` exists and contains `Nothing tracked here`; rendering it needs GitHub Pages (or any server that maps 404s to `404.html`).
- The about text is a markdown string inside `page.tsx`, not a file under `docs/`.
