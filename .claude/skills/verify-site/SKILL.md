---
name: verify-site
description: Launch and drive the hermenaut static website (site/apps/web — company directory with today's movers, living-brief company pages, daily editions, metrics sheet, about & method) in a headless Chrome to prove a change works the way a visitor sees it on GitHub Pages. Use after editing anything under site/, scripts/build-data.mjs inputs (data/companies.json, data/metrics, signals/briefs, signals/updates), or when asked to screenshot/check the site.
---

# verify-site

The user-facing product is the static Next.js export in `site/apps/web`, deployed by `.github/workflows/pages.yml` to GitHub Pages under the base path `/hermenaut/` (`basePath` in `site/apps/web/next.config.js`; the helpers read it from there, so a rename doesn't break them). Everything it shows is baked at build time by `site/apps/web/scripts/build-data.mjs` from `data/companies.json`, `data/metrics/`, `signals/briefs/*/LIVING_BRIEF.md` (+ `infographic.png`) and `signals/updates/*.md`. There is no backend, no auth, no database: a data change is only visible after a rebuild.

Other surfaces (not covered here): the Python pipeline scripts under `scripts/` (verify with `tests/scripts`, `uv run pytest tests/static tests/scripts -q`) and the `hermes -z` layers (need API keys, write to `signals/`; don't run them to verify site changes).

All helpers live in `.claude/skills/verify-site/scripts/` (run from the repo root as below). Each run gets its own `RUN_DIR`; pass it to every later command.

## Launch

```bash
.claude/skills/verify-site/scripts/launch.sh            # pnpm install + full build (~2 min), then serve
.claude/skills/verify-site/scripts/launch.sh --skip-build   # serve the existing site/apps/web/out as-is
```

It prints:

```
RUN_DIR=$TMPDIR/verify-hermenaut-site/<utc-stamp>-<pid>
BASE_URL=http://127.0.0.1:<free port>/hermenaut
```

What it does: `pnpm --filter @acme/web build` (runs `build-data.mjs` → `next build` static export to `site/apps/web/out`), reads `basePath` from `next.config.js` (saved as `RUN_DIR/base_path`), copies `out/` into `RUN_DIR/www/<basePath>/` (an immutable snapshot, so a later rebuild can't change what you're driving), and starts `python3 -m http.server` on a free 127.0.0.1 port. Ready = the index HTML contains the header text `NUSX watchlist`; it exits non-zero otherwise.

- Use `--skip-build` only when you know `out/` reflects your change. After editing site code or `data/`/`signals/`, do the full build — `next dev` is *not* used because it skips the static export and basePath behaviour Pages depends on.
- `site/package.json` asks for Node 24; Node 26 builds fine with a warning.
- Isolation: any number of runs can be served and driven side by side (separate ports, snapshots and browser daemons). Builds are **not** isolated within one checkout — two concurrent builds write the same `out/` and `src/data/*.generated.json`. Don't build while another agent builds in the same checkout; a separate git worktree builds independently.

## Doctor

Run first, and whenever anything looks off:

```bash
.claude/skills/verify-site/scripts/doctor.sh "$RUN_DIR"
```

Checks: server pid alive, port owned by that pid, the index header shows `NUSX watchlist · <totalCompanies> companies` matching the snapshot's `meta.json`, served HTML references the snapshot's build id, a `<basePath>/_next/static/chunks/*.js` chunk returns 200 (else nothing hydrates — filters and sorting would be dead). Also prints the git HEAD the snapshot was built from vs. the current HEAD (if they differ, you're driving stale code — relaunch) and whether this run's browser daemon is up. Exit 0 = worth driving.

## Drive

Harness: the `chrome-devtools` CLI (`/opt/homebrew/bin/chrome-devtools`, chrome-devtools-mcp 1.3.0), headless, always through `scripts/cdt.sh`. Shell functions don't survive between separate shell invocations, so define these two at the top of each one:

```bash
cdt() { .claude/skills/verify-site/scripts/cdt.sh "$RUN_DIR" "$@"; }
uid() { cdt take_snapshot | grep -m1 "$1" | grep -o 'uid=[^ ]*' | cut -d= -f2; }

.claude/skills/verify-site/scripts/browser.sh "$RUN_DIR" /            # open BASE_URL/ ; any path, e.g. /c/carousell/ or /digests/
cdt take_snapshot                                                      # a11y tree with uids
cdt fill "$(uid 'searchbox "Search companies')" "quantum"
cdt click "$(uid 'link "Metrics"')"
cdt navigate_page --type url --url "$(cat "$RUN_DIR/base_url")/digests/"
cdt evaluate_script '() => location.href'
cdt take_screenshot --fullPage true --filePath "$RUN_DIR/evidence/<name>.png"
```

- `cdt.sh RUN_DIR <command> [args]` runs `chrome-devtools <command> … --sessionId <run id>` and drops the CLI's stderr noise (Node `ExperimentalWarning`, "Update available"). The session id gives the run its **own daemon and Chrome** (`/tmp/chrome-devtools-mcp-<run id>-<uid>.sock`). Never call bare `chrome-devtools`: the default daemon is one per user with a single selected page, and another agent driving it at the same time will navigate your page (seen 2026-12-04). `browser.sh` starts the run's daemon if needed and opens the page; `cleanup.sh` stops it.
- The headless window is 1200px wide, so pages render their desktop layout (tables). The stacked phone variants (directory `ol`, `Filters` sheet, `Sort` select; metrics rank list) need `cdt emulate --viewport "400x800x2,mobile"`; reset with `cdt emulate --viewport "1200x900x1"`.
- uids (`uid=1_26`) change on every snapshot. Find them by stable labels, then act. Labels styled uppercase appear uppercased in the snapshot (`button "COMPANY"`, `combobox "COUNTRY"`, `link "MOVED IN THE 3 DEC EDITION"`). Tables are flattened in the snapshot: assert rows with `evaluate_script`, not by reading the tree.
- Stable handles: header nav `link "Directory"` / `"Today"` / `"Metrics"` / `"About & method"` (inside `navigation "Primary"`), logo `link "hermenaut"`; the per-feature handles are in the feature files.
- `cdt fill <uid> ""` does not clear a search box; use the page's own `Clear all` / `Clear search` / `Clear filters` button.
- Directory and metrics state is mirrored into the URL query (nuqs), so asserting `location.pathname + location.search` plus the status line is the cheapest state check. The edition page's signal-type filter is component state only (not in the URL).
- Every internal URL ends with `/` (`trailingSlash: true`) and lives under the basePath (`/hermenaut/`).
- Independent oracle: `site/apps/web/src/data/*.generated.json` (`companies`, `metrics`, `editions`, `funding`, `sources`, `briefs`, `digests`, `meta`) is what the build baked in. Compute the expected result from it (python one-liner) and compare with what the page shows — don't just trust the page.

## Evidence

Write everything to `$RUN_DIR/evidence/` (survives cleanup). For a proof:

- Screenshot **before** and **after** the action (`cdt take_screenshot --filePath "$RUN_DIR/evidence/<feature>-NN-<step>.png"`), plus the `evaluate_script` JSON of the resulting state (URL, status line, row names) saved alongside (`> "$RUN_DIR/evidence/<feature>-NN.json"`).
- Drive the real visitor path: type in the search box, click checkboxes/headers/links. Don't hand-craft query strings as the action under test (deep-linking is fine as a *separate* check of URL-state restore).
- Cross-check against the generated JSON oracle, and for data/brief changes also confirm the input made it into the build: `grep` the changed text in `site/apps/web/src/data/*.generated.json` and in `RUN_DIR/www/hermenaut/<route>/index.html`.
- Check `cdt list_console_messages` for hydration errors and `cdt list_network_requests` for 404s (infographic PNGs, chunks) on the page you proved. `was preloaded using link preload but not used` warnings for `briefs/*/infographic.png` are link-prefetch noise from the directory, not errors.
- `--skip-build` is a test-mode shortcut: it proves nothing about your change unless you rebuilt. Say which you used.

## Cleanup

```bash
.claude/skills/verify-site/scripts/cleanup.sh "$RUN_DIR"
```

Kills only the `http.server` pid this run recorded, stops this run's chrome-devtools daemon (the `--sessionId` one; the per-user default daemon is never touched), deletes `RUN_DIR/www` (the ~90MB snapshot). Keeps `RUN_DIR/evidence/` and lists it. Never `pkill` by name. The build outputs in `site/apps/web/{out,public/briefs,src/data/*.generated.json}` are gitignored; leave them.

## Feature map

`features/README.md` — one file per user-facing feature with how to reach it, how to drive it, and the end state that proves it. A proof that touches one entry point is incomplete when the map lists others for the changed feature.
