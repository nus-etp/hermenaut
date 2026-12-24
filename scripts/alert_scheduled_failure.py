#!/usr/bin/env python3
"""Open, update or close a GitHub issue for an unattended workflow run.

Called from ``.github/workflows/scheduled-failure-alert.yml`` on every
completed run of a scheduled workflow. Only unattended triggers (``schedule``
and ``workflow_run``) are considered, because a failed manual or PR run
already has someone watching it. A failure opens one issue per workflow
(labelled ``scheduled-failure``) or comments on the open one; the next
successful unattended run, or a successful manual ``workflow_dispatch`` run on
the default branch, comments and closes it. Uses the ``gh`` CLI.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from dataclasses import dataclass

LABEL = "scheduled-failure"
LABEL_COLOR = "B60205"
LABEL_DESCRIPTION = "An unattended scheduled workflow run failed"
UNATTENDED_EVENTS = frozenset({"schedule", "workflow_run"})
MANUAL_EVENT = "workflow_dispatch"
FAILED_CONCLUSIONS = frozenset({"failure", "timed_out", "startup_failure"})


@dataclass(frozen=True)
class Run:
    workflow: str
    event: str
    conclusion: str
    url: str
    created_at: str
    head_sha: str
    head_branch: str = ""
    default_branch: str = ""


@dataclass(frozen=True)
class Action:
    kind: str
    issue_number: int | None = None


def issue_title(workflow: str) -> str:
    return f"Scheduled workflow failing: {workflow}"


def is_manual_default_branch_run(run: Run) -> bool:
    return run.event == MANUAL_EVENT and bool(run.default_branch) and run.head_branch == run.default_branch


def decide(run: Run, open_issue_number: int | None) -> Action:
    if is_manual_default_branch_run(run):
        if run.conclusion == "success" and open_issue_number is not None:
            return Action("close", open_issue_number)
        return Action("ignore")
    if run.event not in UNATTENDED_EVENTS:
        return Action("ignore")
    if run.conclusion in FAILED_CONCLUSIONS:
        if open_issue_number is None:
            return Action("open")
        return Action("comment", open_issue_number)
    if run.conclusion == "success" and open_issue_number is not None:
        return Action("close", open_issue_number)
    return Action("ignore")


def failure_body(run: Run) -> str:
    return "\n".join(
        [
            f"The `{run.workflow}` run triggered by `{run.event}` finished with `{run.conclusion}`.",
            "",
            f"- Run: {run.url}",
            f"- Started: {run.created_at}",
            f"- Commit: {run.head_sha}",
            "",
            "This issue closes itself on the next successful scheduled run or manual run on the default branch.",
        ]
    )


def recovery_body(run: Run) -> str:
    return f"Recovered: {run.url} ({run.created_at}) finished with `success`."


def gh(args: list[str], repo: str) -> str:
    completed = subprocess.run(["gh", *args, "--repo", repo], check=True, capture_output=True, text=True)
    return completed.stdout


def find_open_issue(repo: str, workflow: str) -> int | None:
    listing = gh(
        ["issue", "list", "--state", "open", "--label", LABEL, "--limit", "100", "--json", "number,title"],
        repo,
    )
    title = issue_title(workflow)
    for issue in json.loads(listing or "[]"):
        if issue.get("title") == title:
            return int(issue["number"])
    return None


def ensure_label(repo: str) -> None:
    gh(["label", "create", LABEL, "--color", LABEL_COLOR, "--description", LABEL_DESCRIPTION, "--force"], repo)


def apply(action: Action, run: Run, repo: str) -> None:
    if action.kind == "open":
        ensure_label(repo)
        gh(["issue", "create", "--title", issue_title(run.workflow), "--label", LABEL, "--body", failure_body(run)], repo)
    elif action.kind == "comment":
        gh(["issue", "comment", str(action.issue_number), "--body", failure_body(run)], repo)
    elif action.kind == "close":
        gh(["issue", "close", str(action.issue_number), "--comment", recovery_body(run)], repo)


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--repo", required=True)
    parser.add_argument("--workflow", required=True)
    parser.add_argument("--event", required=True)
    parser.add_argument("--conclusion", required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--created-at", default="")
    parser.add_argument("--head-sha", default="")
    parser.add_argument("--head-branch", default="")
    parser.add_argument("--default-branch", default="")
    parser.add_argument("--dry-run", action="store_true", help="Print the decision without writing to GitHub.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    run = Run(
        args.workflow,
        args.event,
        args.conclusion,
        args.url,
        args.created_at,
        args.head_sha,
        args.head_branch,
        args.default_branch,
    )
    if run.event not in UNATTENDED_EVENTS and not is_manual_default_branch_run(run):
        print(f"{run.workflow}: {run.event} run is attended; nothing to do")
        return 0
    action = decide(run, find_open_issue(args.repo, run.workflow))
    target = f" #{action.issue_number}" if action.issue_number else ""
    print(f"{run.workflow}: {run.event} run {run.conclusion} -> {action.kind}{target}")
    if not args.dry_run:
        apply(action, run, args.repo)
    return 0


if __name__ == "__main__":
    sys.exit(main())
