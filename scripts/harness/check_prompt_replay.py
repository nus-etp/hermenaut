#!/usr/bin/env python3
"""Gate prompt changes on a recorded, offline-graded replay.

CI never calls a model. Instead, a change to ``prompts/<layer>.md`` must ship
with a recorded replay of that exact prompt, ``evals/replay/<layer>-<runtime>.json``,
produced by ``simulate.py`` (by the harness-optimise workflow, or locally with
an API key via the ``record`` subcommand). The ``check`` subcommand then:

1. lists the prompt files changed between ``--base`` and ``HEAD``;
2. for a layer ``simulate.py`` can replay, requires at least one recording
   whose ``prompt_sha256`` equals the changed prompt's hash, grades it offline
   against every active scenario card with ``grade.grade_scenarios``, and fails
   when the share of null verdicts exceeds ``--max-null-share`` or when it
   passes less scenario weight than the base branch's recording for the same
   runtime (graded against the same cards);
3. fails any other prompt change (no offline simulator for that layer) unless
   ``--override`` is given, which CI sets from a maintainer-applied PR label.

Exit 0 when every changed prompt passes, 1 otherwise.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import grade
import scenarios
import simulate

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MAX_NULL_SHARE = 0.1
RECORDED_KEYS = ("arm", "layer", "runtime", "prompt_path", "prompt_sha256", "scenario_results", "usage")


@dataclass
class Report:
    failures: list[str] = field(default_factory=list)
    lines: list[str] = field(default_factory=list)

    def fail(self, message: str) -> None:
        self.failures.append(message)
        self.lines.append(f"FAIL {message}")

    def ok(self, message: str) -> None:
        self.lines.append(f"ok   {message}")


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def git(args: list[str], repo: Path) -> str:
    return subprocess.run(["git", *args], cwd=repo, check=True, capture_output=True, text=True).stdout


def changed_prompts(repo: Path, base: str) -> list[str]:
    output = git(["diff", "--name-only", f"{base}...HEAD", "--", "prompts/"], repo)
    return sorted(line for line in output.splitlines() if line.strip())


def file_at(repo: Path, ref: str, path: str) -> str | None:
    try:
        return git(["show", f"{ref}:{path}"], repo)
    except subprocess.CalledProcessError:
        return None


def replay_layer(prompt_path: str) -> str | None:
    path = Path(prompt_path)
    if path.parent != Path("prompts") or path.suffix != ".md":
        return None
    return path.stem if path.stem in simulate.IMPLEMENTED_LAYERS else None


def recordings(replay_dir: Path, layer: str) -> list[dict]:
    found = []
    for path in sorted(replay_dir.glob(f"{layer}-*.json")):
        try:
            found.append(json.loads(path.read_text(encoding="utf-8")))
        except (OSError, ValueError):
            continue
    return found


def null_share(recording: dict) -> float:
    verdicts = [(result or {}).get("verdict") for result in (recording.get("scenario_results") or {}).values()]
    if not verdicts:
        return 1.0
    return sum(1 for verdict in verdicts if verdict is None) / len(verdicts)


def base_recording(repo: Path, base: str, layer: str, runtime: str) -> dict | None:
    text = file_at(repo, base, f"evals/replay/{layer}-{runtime}.json")
    if text is None:
        return None
    try:
        return json.loads(text)
    except ValueError:
        return None


def check_layer_prompt(repo: Path, base: str, prompt_path: str, layer: str, args: argparse.Namespace, report: Report) -> None:
    prompt_sha = sha256_text((repo / prompt_path).read_text(encoding="utf-8"))
    matching = [rec for rec in recordings(args.replay_dir, layer) if rec.get("prompt_sha256") == prompt_sha]
    if not matching:
        report.fail(
            f"{prompt_path}: no recorded replay in evals/replay/{layer}-<runtime>.json for prompt sha256 "
            f"{prompt_sha[:12]}; record one with `python3 scripts/harness/check_prompt_replay.py record "
            f"--layer {layer} --runtime <runtime>`"
        )
        return
    cards = scenarios.load_all(args.scenarios, layer=layer, status="active")
    for recording in matching:
        runtime = recording.get("runtime", "?")
        label = f"{prompt_path} on {runtime}"
        share = null_share(recording)
        if share > args.max_null_share:
            report.fail(f"{label}: {share:.0%} null verdicts (limit {args.max_null_share:.0%})")
            continue
        current = grade.grade_scenarios(cards, recording)
        summary = f"{current.passed_weight}/{current.total_weight} scenario weight passed"
        previous = base_recording(repo, base, layer, runtime)
        if previous is None:
            report.ok(f"{label}: {summary}; no base recording to compare against")
            continue
        baseline = grade.grade_scenarios(cards, previous)
        if current.passed_weight < baseline.passed_weight:
            regressed = sorted(set(current.failed_ids) - set(baseline.failed_ids))
            report.fail(
                f"{label}: {summary}, below the base recording's {baseline.passed_weight}; "
                f"newly failing: {', '.join(regressed) or 'none listed'}"
            )
            continue
        report.ok(f"{label}: {summary} (base {baseline.passed_weight})")


def run_check(args: argparse.Namespace) -> int:
    repo = args.repo
    report = Report()
    changed = changed_prompts(repo, args.base)
    if not changed:
        print("no prompt changes")
        return 0
    for prompt_path in changed:
        if not (repo / prompt_path).exists():
            report.ok(f"{prompt_path}: deleted")
            continue
        layer = replay_layer(prompt_path)
        if layer is not None:
            check_layer_prompt(repo, args.base, prompt_path, layer, args, report)
        elif args.override:
            report.ok(f"{prompt_path}: no offline replay for this prompt; accepted by maintainer override")
        else:
            report.fail(
                f"{prompt_path}: no offline replay exists for this prompt; a maintainer must review it and "
                "apply the override label"
            )
    print("\n".join(report.lines))
    return 1 if report.failures else 0


def recorded(sim: dict, prompt_text: str) -> dict:
    trimmed = {key: sim[key] for key in RECORDED_KEYS if key in sim}
    trimmed["prompt_sha256"] = sha256_text(prompt_text)
    for result in trimmed.get("scenario_results", {}).values():
        result.pop("raw", None)
    return trimmed


def run_record(args: argparse.Namespace) -> int:
    prompt_path = args.prompt_path or args.repo / "prompts" / f"{args.layer}.md"
    if args.from_sim is None:
        sim_path = args.replay_dir / f".{args.layer}-{args.runtime}.sim.json"
        status = simulate.main(
            [
                "--layer", args.layer, "--prompt-path", str(prompt_path), "--runtime", args.runtime,
                "--out", str(sim_path), "--window-days", "0",
            ]
        )
        if status != 0:
            return status
    else:
        sim_path = args.from_sim
    sim = json.loads(sim_path.read_text(encoding="utf-8"))
    if args.from_sim is None:
        sim_path.unlink()
    out = args.replay_dir / f"{args.layer}-{sim['runtime']}.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        json.dumps(recorded(sim, prompt_path.read_text(encoding="utf-8")), ensure_ascii=False, indent=2, sort_keys=True)
        + "\n",
        encoding="utf-8",
    )
    print(f"wrote {out}")
    return 0


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--repo", type=Path, default=REPO_ROOT)
    parser.add_argument("--replay-dir", type=Path, default=None, help="Default: <repo>/evals/replay.")
    parser.add_argument("--scenarios", type=Path, default=None, help="Default: <repo>/evals/scenarios.")
    commands = parser.add_subparsers(dest="command", required=True)

    check = commands.add_parser("check", help="Grade recorded replays for prompts changed since --base.")
    check.add_argument("--base", required=True, help="Base ref, e.g. origin/main.")
    check.add_argument("--max-null-share", type=float, default=DEFAULT_MAX_NULL_SHARE)
    check.add_argument("--override", action="store_true", help="Accept prompts without an offline replay.")

    record = commands.add_parser("record", help="Write evals/replay/<layer>-<runtime>.json for the current prompt.")
    record.add_argument("--layer", required=True, choices=simulate.IMPLEMENTED_LAYERS)
    record.add_argument("--runtime", default=None, help="Runtime to simulate on (calls the model).")
    record.add_argument("--from-sim", type=Path, default=None, help="Record an existing simulate.py output instead.")
    record.add_argument("--prompt-path", type=Path, default=None)
    args = parser.parse_args(argv)
    args.replay_dir = args.replay_dir or args.repo / "evals" / "replay"
    args.scenarios = args.scenarios or args.repo / "evals" / "scenarios"
    if args.command == "record" and args.from_sim is None and args.runtime is None:
        parser.error("record needs --runtime or --from-sim")
    return args


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if args.command == "check":
        return run_check(args)
    return run_record(args)


if __name__ == "__main__":
    sys.exit(main())
