from __future__ import annotations

import json
import subprocess
from pathlib import Path

import pytest

from harness import check_prompt_replay

BASE_PROMPT = "Keep funding news about watchlist companies.\n"
NEW_PROMPT = "Keep funding and hiring news about watchlist companies.\n"


def git(repo: Path, *args: str) -> None:
    subprocess.run(["git", *args], cwd=repo, check=True, capture_output=True)


def card(card_id: str, verdict: str) -> dict:
    return {
        "id": card_id,
        "layer": "ingest",
        "status": "active",
        "graders": ["verdict_match"],
        "expected": {"verdict": verdict, "company": None, "reason": "test"},
        "origin": {"kind": "ab_seed", "date": "2026-11-01"},
        "input": {"candidate": {"title": card_id}, "companies": {}},
    }


def recording(prompt: str, verdicts: dict[str, str | None], runtime: str = "deepseek") -> dict:
    return {
        "arm": "proposal",
        "layer": "ingest",
        "runtime": runtime,
        "prompt_sha256": check_prompt_replay.sha256_text(prompt),
        "scenario_results": {card_id: {"verdict": verdict, "company": None} for card_id, verdict in verdicts.items()},
    }


def write_json(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload), encoding="utf-8")


@pytest.fixture()
def repo(tmp_path: Path) -> Path:
    git(tmp_path, "init", "-q", "-b", "main")
    git(tmp_path, "config", "user.email", "test@example.com")
    git(tmp_path, "config", "user.name", "test")
    git(tmp_path, "config", "commit.gpgsign", "false")
    (tmp_path / "prompts").mkdir()
    (tmp_path / "prompts" / "ingest.md").write_text(BASE_PROMPT, encoding="utf-8")
    (tmp_path / "prompts" / "synthesis.md").write_text("Write briefs.\n", encoding="utf-8")
    for card_id, verdict in [("ingest-1", "drop"), ("ingest-2", "drop"), ("ingest-3", "keep")]:
        write_json(tmp_path / "scenarios" / "ingest" / f"{card_id}.json", card(card_id, verdict))
    git(tmp_path, "add", "-A")
    git(tmp_path, "commit", "-q", "-m", "base")
    git(tmp_path, "branch", "base")
    return tmp_path


def commit_all(repo: Path, message: str) -> None:
    git(repo, "add", "-A")
    git(repo, "commit", "-q", "-m", message)


def check(repo: Path, *extra: str) -> int:
    return check_prompt_replay.main(
        [
            "--repo", str(repo), "--replay-dir", str(repo / "evals" / "replay"),
            "--scenarios", str(repo / "scenarios"), "check", "--base", "base", *extra,
        ]
    )


def change_ingest_prompt(repo: Path) -> None:
    (repo / "prompts" / "ingest.md").write_text(NEW_PROMPT, encoding="utf-8")


def test_no_prompt_change_passes(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    (repo / "README.md").write_text("docs\n", encoding="utf-8")
    commit_all(repo, "docs")
    assert check(repo) == 0
    assert "no prompt changes" in capsys.readouterr().out


def test_prompt_change_without_recording_fails(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    change_ingest_prompt(repo)
    commit_all(repo, "prompt")
    assert check(repo) == 1
    assert "no recorded replay" in capsys.readouterr().out


def test_stale_recording_for_old_prompt_fails(repo: Path) -> None:
    write_json(
        repo / "evals" / "replay" / "ingest-deepseek.json",
        recording(BASE_PROMPT, {"ingest-1": "drop", "ingest-2": "drop", "ingest-3": "keep"}),
    )
    commit_all(repo, "recording for the old prompt")
    git(repo, "branch", "-f", "base")
    change_ingest_prompt(repo)
    commit_all(repo, "prompt")
    assert check(repo) == 1


def test_matching_recording_without_base_passes(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    change_ingest_prompt(repo)
    write_json(
        repo / "evals" / "replay" / "ingest-deepseek.json",
        recording(NEW_PROMPT, {"ingest-1": "drop", "ingest-2": "keep", "ingest-3": "keep"}),
    )
    commit_all(repo, "prompt with recording")
    assert check(repo) == 0
    assert "2/3 scenario weight passed" in capsys.readouterr().out


def test_regression_against_base_recording_fails(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    write_json(
        repo / "evals" / "replay" / "ingest-deepseek.json",
        recording(BASE_PROMPT, {"ingest-1": "drop", "ingest-2": "drop", "ingest-3": "keep"}),
    )
    commit_all(repo, "base recording")
    git(repo, "branch", "-f", "base")
    change_ingest_prompt(repo)
    write_json(
        repo / "evals" / "replay" / "ingest-deepseek.json",
        recording(NEW_PROMPT, {"ingest-1": "keep", "ingest-2": "drop", "ingest-3": "keep"}),
    )
    commit_all(repo, "regressing prompt")
    assert check(repo) == 1
    assert "newly failing: ingest-1" in capsys.readouterr().out


def test_non_regressing_change_against_base_passes(repo: Path) -> None:
    write_json(
        repo / "evals" / "replay" / "ingest-deepseek.json",
        recording(BASE_PROMPT, {"ingest-1": "keep", "ingest-2": "drop", "ingest-3": "keep"}),
    )
    commit_all(repo, "base recording")
    git(repo, "branch", "-f", "base")
    change_ingest_prompt(repo)
    write_json(
        repo / "evals" / "replay" / "ingest-deepseek.json",
        recording(NEW_PROMPT, {"ingest-1": "drop", "ingest-2": "drop", "ingest-3": "keep"}),
    )
    commit_all(repo, "improving prompt")
    assert check(repo) == 0


def test_too_many_null_verdicts_fail(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    change_ingest_prompt(repo)
    write_json(
        repo / "evals" / "replay" / "ingest-deepseek.json",
        recording(NEW_PROMPT, {"ingest-1": None, "ingest-2": "drop", "ingest-3": "keep"}),
    )
    commit_all(repo, "prompt with a broken recording")
    assert check(repo) == 1
    assert "null verdicts" in capsys.readouterr().out


def test_card_missing_from_recording_counts_as_failed(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    change_ingest_prompt(repo)
    write_json(
        repo / "evals" / "replay" / "ingest-deepseek.json",
        recording(NEW_PROMPT, {"ingest-1": "drop", "ingest-2": "drop"}),
    )
    commit_all(repo, "prompt")
    assert check(repo) == 0
    assert "2/3 scenario weight passed" in capsys.readouterr().out


def test_prompt_without_simulator_needs_override(repo: Path) -> None:
    (repo / "prompts" / "synthesis.md").write_text("Write shorter briefs.\n", encoding="utf-8")
    commit_all(repo, "synthesis prompt")
    assert check(repo) == 1
    assert check(repo, "--override") == 0


def test_record_from_sim_trims_and_hashes(repo: Path) -> None:
    sim = {
        "arm": "proposal",
        "layer": "ingest",
        "runtime": "gemini",
        "prompt_path": "prompts/ingest.md",
        "implemented": True,
        "scenario_results": {"ingest-1": {"verdict": "drop", "company": None, "raw": "{...}", "via": "llm"}},
        "window_results": [{"url": "https://example.com"}],
    }
    sim_path = repo / "sim.json"
    write_json(sim_path, sim)
    replay_dir = repo / "evals" / "replay"
    status = check_prompt_replay.main(
        ["--repo", str(repo), "--replay-dir", str(replay_dir), "record", "--layer", "ingest", "--from-sim", str(sim_path)]
    )
    assert status == 0
    written = json.loads((replay_dir / "ingest-gemini.json").read_text(encoding="utf-8"))
    assert written["prompt_sha256"] == check_prompt_replay.sha256_text(BASE_PROMPT)
    assert "window_results" not in written
    assert "raw" not in written["scenario_results"]["ingest-1"]
    assert sim_path.exists()
