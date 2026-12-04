#!/usr/bin/env python3
"""Assert that today's digest is fresh after a hermes-sync run.

Fresh means the latest ``signals/updates/<date>.md`` equals the run date. A
quiet day is the one legitimate exception, and it must leave evidence: either
the replay snapshot ``data/replay/<date>.json`` holds no candidates, or the
relevance pass recorded drops stamped with the run date in
``signals/dropped-urls.txt``. Anything else (no snapshot, candidates judged by
nobody) means Layer 1 did not produce today's digest, and the script exits 1.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
UPDATE_FILE_RE = re.compile(r"^(\d{4}-\d{2}-\d{2})\.md$")


@dataclass(frozen=True)
class Freshness:
    fresh: bool
    reason: str


def latest_update_date(updates_dir: Path) -> str | None:
    if not updates_dir.is_dir():
        return None
    dates = [
        match.group(1)
        for path in updates_dir.iterdir()
        if path.is_file() and path.stat().st_size > 0
        for match in [UPDATE_FILE_RE.match(path.name)]
        if match
    ]
    return max(dates) if dates else None


def replay_candidate_count(replay_dir: Path, date: str) -> int | None:
    path = replay_dir / f"{date}.json"
    if not path.exists():
        return None
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    candidates = payload.get("candidates") if isinstance(payload, dict) else None
    return len(candidates) if isinstance(candidates, list) else None


def drops_on(dropped_path: Path, date: str) -> int:
    if not dropped_path.exists():
        return 0
    prefix = f"{date}\t"
    return sum(1 for line in dropped_path.read_text(encoding="utf-8").splitlines() if line.startswith(prefix))


def assess(repo: Path, date: str) -> Freshness:
    latest = latest_update_date(repo / "signals" / "updates")
    if latest == date:
        return Freshness(True, f"signals/updates/{date}.md is the latest digest")
    candidate_count = replay_candidate_count(repo / "data" / "replay", date)
    if candidate_count is None:
        return Freshness(
            False,
            f"latest digest is {latest or 'none'}, not {date}, and there is no replay snapshot for {date}: "
            "Layer 1 did not run",
        )
    if candidate_count == 0:
        return Freshness(True, f"quiet day: the {date} replay snapshot holds no candidates")
    drop_count = drops_on(repo / "signals" / "dropped-urls.txt", date)
    if drop_count:
        return Freshness(
            True,
            f"quiet day: {candidate_count} candidates, none kept, {drop_count} drops recorded on {date}",
        )
    return Freshness(
        False,
        f"latest digest is {latest or 'none'}, not {date}: {candidate_count} candidates were collected "
        "but nothing was kept or dropped",
    )


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--date", default=None, help="Run date YYYY-MM-DD (default: UTC today).")
    parser.add_argument("--repo", type=Path, default=REPO_ROOT)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    date = args.date or dt.datetime.now(dt.timezone.utc).date().isoformat()
    dt.date.fromisoformat(date)
    result = assess(args.repo, date)
    status = "fresh" if result.fresh else "STALE"
    print(f"digest {status}: {result.reason}")
    return 0 if result.fresh else 1


if __name__ == "__main__":
    sys.exit(main())
