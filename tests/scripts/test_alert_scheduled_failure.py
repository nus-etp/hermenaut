from __future__ import annotations

import json

import pytest

import alert_scheduled_failure as alert


def make_run(
    event: str = "schedule",
    conclusion: str = "failure",
    workflow: str = "hermes-sync",
    head_branch: str = "main",
) -> alert.Run:
    return alert.Run(
        workflow=workflow,
        event=event,
        conclusion=conclusion,
        url="https://github.com/example/repo/actions/runs/1",
        created_at="2026-12-04T17:00:00Z",
        head_sha="abc123",
        head_branch=head_branch,
        default_branch="main",
    )


@pytest.mark.parametrize("conclusion", ["failure", "timed_out", "startup_failure"])
def test_unattended_failure_opens_issue(conclusion: str) -> None:
    assert alert.decide(make_run(conclusion=conclusion), None) == alert.Action("open")


def test_repeat_failure_comments_on_open_issue() -> None:
    assert alert.decide(make_run(), 12) == alert.Action("comment", 12)


def test_workflow_run_trigger_is_unattended() -> None:
    assert alert.decide(make_run(event="workflow_run"), None) == alert.Action("open")


@pytest.mark.parametrize("event", ["pull_request", "push"])
def test_attended_runs_are_ignored(event: str) -> None:
    assert alert.decide(make_run(event=event), None) == alert.Action("ignore")
    assert alert.decide(make_run(event=event, conclusion="success"), 12) == alert.Action("ignore")


def test_manual_success_on_default_branch_closes_issue() -> None:
    run = make_run(event="workflow_dispatch", conclusion="success")
    assert alert.decide(run, 60) == alert.Action("close", 60)


def test_manual_failure_never_opens_or_comments() -> None:
    run = make_run(event="workflow_dispatch", conclusion="failure")
    assert alert.decide(run, None) == alert.Action("ignore")
    assert alert.decide(run, 60) == alert.Action("ignore")


def test_manual_success_on_other_branch_keeps_issue_open() -> None:
    run = make_run(event="workflow_dispatch", conclusion="success", head_branch="feature")
    assert alert.decide(run, 60) == alert.Action("ignore")


def test_main_closes_issue_after_manual_success(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[list[str]] = []
    listing = [{"number": 60, "title": "Scheduled workflow failing: acra-refresh"}]

    def fake_gh(args: list[str], repo: str) -> str:
        calls.append(args)
        return json.dumps(listing) if args[:2] == ["issue", "list"] else ""

    monkeypatch.setattr(alert, "gh", fake_gh)
    alert.main(
        [
            "--repo", "example/repo", "--workflow", "acra-refresh", "--event", "workflow_dispatch",
            "--conclusion", "success", "--url", "u", "--head-branch", "main", "--default-branch", "main",
        ]
    )
    assert calls[1][:3] == ["issue", "close", "60"]


def test_success_closes_open_issue() -> None:
    assert alert.decide(make_run(conclusion="success"), 12) == alert.Action("close", 12)


@pytest.mark.parametrize("conclusion", ["success", "cancelled", "skipped"])
def test_nothing_to_do_without_open_issue(conclusion: str) -> None:
    assert alert.decide(make_run(conclusion=conclusion), None) == alert.Action("ignore")


def test_cancelled_run_keeps_issue_open() -> None:
    assert alert.decide(make_run(conclusion="cancelled"), 12) == alert.Action("ignore")


def test_find_open_issue_matches_exact_title(monkeypatch: pytest.MonkeyPatch) -> None:
    listing = [
        {"number": 3, "title": "Scheduled workflow failing: hermes-sync-extra"},
        {"number": 7, "title": "Scheduled workflow failing: hermes-sync"},
    ]
    monkeypatch.setattr(alert, "gh", lambda args, repo: json.dumps(listing))
    assert alert.find_open_issue("example/repo", "hermes-sync") == 7
    assert alert.find_open_issue("example/repo", "evals") is None


def test_main_opens_issue_with_label(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[list[str]] = []

    def fake_gh(args: list[str], repo: str) -> str:
        calls.append(args)
        return "[]" if args[:2] == ["issue", "list"] else ""

    monkeypatch.setattr(alert, "gh", fake_gh)
    exit_code = alert.main(
        [
            "--repo", "example/repo", "--workflow", "evals", "--event", "schedule",
            "--conclusion", "failure", "--url", "https://github.com/example/repo/actions/runs/9",
        ]
    )
    assert exit_code == 0
    assert calls[1][:2] == ["label", "create"]
    create = calls[2]
    assert create[:2] == ["issue", "create"]
    assert create[create.index("--title") + 1] == "Scheduled workflow failing: evals"
    assert "https://github.com/example/repo/actions/runs/9" in create[create.index("--body") + 1]


def test_main_dry_run_writes_nothing(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[list[str]] = []

    def fake_gh(args: list[str], repo: str) -> str:
        calls.append(args)
        return "[]"

    monkeypatch.setattr(alert, "gh", fake_gh)
    alert.main(
        [
            "--repo", "example/repo", "--workflow", "evals", "--event", "schedule",
            "--conclusion", "failure", "--url", "u", "--dry-run",
        ]
    )
    assert [call[:2] for call in calls] == [["issue", "list"]]
