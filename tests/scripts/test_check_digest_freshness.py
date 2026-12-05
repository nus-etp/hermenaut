from __future__ import annotations

import json
from pathlib import Path

import check_digest_freshness

RUN_DATE = "2026-12-04"


def write_update(repo: Path, date: str, body: str = "## Acme\n\nhttps://example.com/a\n") -> None:
    updates = repo / "signals" / "updates"
    updates.mkdir(parents=True, exist_ok=True)
    (updates / f"{date}.md").write_text(body, encoding="utf-8")


def write_replay(repo: Path, date: str, candidate_count: int) -> None:
    replay = repo / "data" / "replay"
    replay.mkdir(parents=True, exist_ok=True)
    candidates = [{"link": f"https://example.com/{index}"} for index in range(candidate_count)]
    (replay / f"{date}.json").write_text(json.dumps({"candidates": candidates}), encoding="utf-8")


def write_drops(repo: Path, lines: list[str]) -> None:
    signals = repo / "signals"
    signals.mkdir(parents=True, exist_ok=True)
    header = "# Dedup keys the relevance pass dropped.\n"
    (signals / "dropped-urls.txt").write_text(header + "\n".join(lines) + "\n", encoding="utf-8")


def test_fresh_when_latest_update_matches_run_date(tmp_path: Path) -> None:
    write_update(tmp_path, "2026-12-03")
    write_update(tmp_path, RUN_DATE)
    assert check_digest_freshness.assess(tmp_path, RUN_DATE).fresh


def test_empty_update_file_does_not_count(tmp_path: Path) -> None:
    write_update(tmp_path, "2026-12-03")
    write_update(tmp_path, RUN_DATE, body="")
    write_replay(tmp_path, RUN_DATE, 4)
    result = check_digest_freshness.assess(tmp_path, RUN_DATE)
    assert not result.fresh
    assert "2026-12-03" in result.reason


def test_stale_when_layer1_never_ran(tmp_path: Path) -> None:
    write_update(tmp_path, "2026-12-01")
    result = check_digest_freshness.assess(tmp_path, RUN_DATE)
    assert not result.fresh
    assert "no replay snapshot" in result.reason


def test_quiet_day_with_no_candidates_is_fresh(tmp_path: Path) -> None:
    write_update(tmp_path, "2026-12-01")
    write_replay(tmp_path, RUN_DATE, 0)
    assert check_digest_freshness.assess(tmp_path, RUN_DATE).fresh


def test_quiet_day_with_recorded_drops_is_fresh(tmp_path: Path) -> None:
    write_update(tmp_path, "2026-12-01")
    write_replay(tmp_path, RUN_DATE, 3)
    write_drops(tmp_path, [f"{RUN_DATE}\thttps://example.com/0"])
    assert check_digest_freshness.assess(tmp_path, RUN_DATE).fresh


def test_stale_when_candidates_were_neither_kept_nor_dropped(tmp_path: Path) -> None:
    write_update(tmp_path, "2026-12-01")
    write_replay(tmp_path, RUN_DATE, 3)
    write_drops(tmp_path, ["2026-12-01\thttps://example.com/old"])
    result = check_digest_freshness.assess(tmp_path, RUN_DATE)
    assert not result.fresh
    assert "3 candidates" in result.reason


def test_main_exit_codes(tmp_path: Path) -> None:
    write_update(tmp_path, RUN_DATE)
    assert check_digest_freshness.main(["--repo", str(tmp_path), "--date", RUN_DATE]) == 0
    assert check_digest_freshness.main(["--repo", str(tmp_path), "--date", "2026-12-05"]) == 1
