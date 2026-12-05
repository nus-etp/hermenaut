#!/usr/bin/env python3
"""Remove citations that detect_404_links.py confirmed dead from the living briefs.

Reads the `dead` verdicts in data/dead-links.json and rewrites every
signals/briefs/*/LIVING_BRIEF.md that cites one of them:

  - a dead link inside `(Also reported by: ...)` is removed from the list, and
    the parenthetical goes when it empties;
  - a dead primary citation is replaced by the first live `Also reported by`
    link when there is one;
  - a bullet left with no live citation at all is removed together with its
    indented sub-bullets, because its claim no longer has a source.

Only 404/410 verdicts that survived the browser-UA re-check are acted on;
`unknown` results are never touched. Files without dead citations are not
rewritten. `--check` prints what would change and writes nothing.

Usage:
  python3 scripts/drop_dead_links.py [--dead-links data/dead-links.json] [--check]
"""

from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
BRIEFS_DIR = REPO_ROOT / "signals" / "briefs"
DEAD_LINKS_JSON = REPO_ROOT / "data" / "dead-links.json"

MARKDOWN_LINK = re.compile(r"\[([^\]]*)\]\((https?://[^\s)]+)\)")
ALSO_REPORTED = re.compile(r"\s*\(Also reported by:\s*((?:\[[^\]]*\]\([^\s)]+\)(?:,\s*)?)+)\)")
BULLET = re.compile(r"^(\s*)[-*]\s")


def load_dead_urls(path: Path) -> set[str]:
    if not path.exists():
        return set()
    payload = json.loads(path.read_text(encoding="utf-8"))
    return {result["url"] for result in payload.get("results", []) if result.get("verdict") == "dead"}


def _cited(url: str, dead_urls: set[str]) -> bool:
    return url.rstrip(".,;:!?*_") in dead_urls


def _rewrite_also_reported(line: str, dead_urls: set[str]) -> tuple[str, list[tuple[str, str]]]:
    match = ALSO_REPORTED.search(line)
    if not match:
        return line, []
    links = MARKDOWN_LINK.findall(match.group(1))
    live = [(label, url) for label, url in links if not _cited(url, dead_urls)]
    if len(live) == len(links):
        return line, live
    replacement = ""
    if live:
        replacement = " (Also reported by: " + ", ".join(f"[{label}]({url})" for label, url in live) + ")"
    return line[: match.start()] + replacement + line[match.end():], live


def rewrite_line(line: str, dead_urls: set[str]) -> str | None:
    if not any(_cited(url, dead_urls) for _, url in MARKDOWN_LINK.findall(line)):
        return line
    line, live_also_reported = _rewrite_also_reported(line, dead_urls)
    primary_dead = [(label, url) for label, url in MARKDOWN_LINK.findall(line) if _cited(url, dead_urls)]
    if not primary_dead:
        return line
    if not live_also_reported:
        remaining_live = [url for _, url in MARKDOWN_LINK.findall(line) if not _cited(url, dead_urls)]
        if remaining_live or not BULLET.match(line):
            for label, url in primary_dead:
                line = line.replace(f"[{label}]({url})", label)
            return line
        return None
    promoted_label, promoted_url = live_also_reported[0]
    dead_label, dead_url = primary_dead[0]
    line = line.replace(f"[{dead_label}]({dead_url})", f"[{promoted_label}]({promoted_url})", 1)
    line, _ = _rewrite_also_reported(line, {promoted_url})
    return line


def _indent(line: str) -> int:
    return len(line) - len(line.lstrip(" \t"))


def rewrite_brief(text: str, dead_urls: set[str]) -> str:
    lines = text.split("\n")
    output: list[str] = []
    index = 0
    while index < len(lines):
        line = lines[index]
        rewritten = rewrite_line(line, dead_urls)
        index += 1
        if rewritten is not None:
            output.append(rewritten)
            continue
        depth = _indent(line)
        while index < len(lines) and lines[index].strip() and _indent(lines[index]) > depth:
            index += 1
    return "\n".join(output)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dead-links", type=Path, default=DEAD_LINKS_JSON)
    parser.add_argument("--briefs-dir", type=Path, default=BRIEFS_DIR)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args(argv)

    dead_urls = load_dead_urls(args.dead_links)
    changed = 0
    for path in sorted(args.briefs_dir.glob("*/LIVING_BRIEF.md")):
        original = path.read_text(encoding="utf-8")
        rewritten = rewrite_brief(original, dead_urls)
        if rewritten == original:
            continue
        changed += 1
        diff = difflib.unified_diff(original.split("\n"), rewritten.split("\n"), lineterm="", n=0)
        for line in diff:
            if line[:1] in "+-" and not line.startswith(("+++", "---")):
                print(f"{path.parent.name}: {line}")
        if not args.check:
            path.write_text(rewritten, encoding="utf-8")
    verb = "would rewrite" if args.check else "rewrote"
    print(f"drop_dead_links: {len(dead_urls)} dead URLs; {verb} {changed} briefs")
    return 0


if __name__ == "__main__":
    sys.exit(main())
