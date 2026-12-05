from __future__ import annotations

import json
from pathlib import Path

import pytest

DEAD = "https://news.example/gone"
LIVE = "https://news.example/live"
OTHER = "https://other.example/live"


@pytest.fixture()
def drop(scripts_module_loader):
    return scripts_module_loader("drop_dead_links")


def test_line_without_dead_citation_is_unchanged(drop):
    line = f"- **2026-11-01** — Raised a seed — [news.example]({LIVE})"
    assert drop.rewrite_line(line, {DEAD}) == line


def test_bullet_citing_only_a_dead_url_is_dropped(drop):
    line = f"- **2026-11-01** — Raised a seed — [news.example]({DEAD})"
    assert drop.rewrite_line(line, {DEAD}) is None


def test_dead_also_reported_link_is_removed_from_the_list(drop):
    line = f"- **2026-11-01** — Raised — [a]({LIVE}) (Also reported by: [b]({DEAD}), [c]({OTHER}))"
    assert drop.rewrite_line(line, {DEAD}) == f"- **2026-11-01** — Raised — [a]({LIVE}) (Also reported by: [c]({OTHER}))"


def test_empty_also_reported_list_is_removed(drop):
    line = f"- **2026-11-01** — Raised — [a]({LIVE}) (Also reported by: [b]({DEAD}))"
    assert drop.rewrite_line(line, {DEAD}) == f"- **2026-11-01** — Raised — [a]({LIVE})"


def test_dead_primary_is_replaced_by_first_live_also_reported(drop):
    line = f"- **2026-11-01** — Raised — [a]({DEAD}) (Also reported by: [b]({LIVE}), [c]({OTHER}))"
    assert drop.rewrite_line(line, {DEAD}) == f"- **2026-11-01** — Raised — [b]({LIVE}) (Also reported by: [c]({OTHER}))"


def test_dead_primary_with_single_live_also_reported_drops_the_list(drop):
    line = f"- **2026-11-01** — Raised — [a]({DEAD}) (Also reported by: [b]({LIVE}))"
    assert drop.rewrite_line(line, {DEAD}) == f"- **2026-11-01** — Raised — [b]({LIVE})"


def test_dead_link_beside_another_live_link_is_unlinked_not_dropped(drop):
    line = f"- Source: [a]({DEAD}) and [b]({LIVE})"
    assert drop.rewrite_line(line, {DEAD}) == f"- Source: a and [b]({LIVE})"


def test_dead_link_in_prose_is_unlinked(drop):
    line = f"Background from [a]({DEAD})."
    assert drop.rewrite_line(line, {DEAD}) == "Background from a."


def test_dropped_bullet_takes_its_sub_bullets_with_it(drop):
    text = "\n".join(
        [
            "## Recent signals",
            "",
            f"- **2026-11-02** — Kept — [a]({LIVE})",
            "  - Summary: stays",
            f"- **2026-11-01** — Gone — [b]({DEAD})",
            "  - Summary: goes",
            "  - Numbers: goes too",
            f"- **2026-10-30** — Kept too — [c]({OTHER})",
            "",
            "## Open questions",
        ]
    )
    assert drop.rewrite_brief(text, {DEAD}).split("\n") == [
        "## Recent signals",
        "",
        f"- **2026-11-02** — Kept — [a]({LIVE})",
        "  - Summary: stays",
        f"- **2026-10-30** — Kept too — [c]({OTHER})",
        "",
        "## Open questions",
    ]


def test_only_dead_verdicts_are_loaded(drop, tmp_path: Path):
    report = tmp_path / "dead-links.json"
    report.write_text(
        json.dumps(
            {
                "results": [
                    {"url": DEAD, "status": 404, "verdict": "dead"},
                    {"url": LIVE, "status": 403, "verdict": "unknown"},
                    {"url": OTHER, "status": 200, "verdict": "live"},
                ]
            }
        )
    )
    assert drop.load_dead_urls(report) == {DEAD}
    assert drop.load_dead_urls(tmp_path / "missing.json") == set()


def _write_brief(briefs: Path, slug: str, body: str) -> Path:
    path = briefs / slug / "LIVING_BRIEF.md"
    path.parent.mkdir(parents=True)
    path.write_text(body, encoding="utf-8")
    return path


def test_main_rewrites_only_affected_briefs(drop, tmp_path: Path, capsys):
    briefs = tmp_path / "briefs"
    affected = _write_brief(briefs, "acme", f"# Acme\n\n- **2026-11-01** — Gone — [b]({DEAD})\n")
    untouched = _write_brief(briefs, "beta", f"# Beta\n\n- **2026-11-01** — Kept — [a]({LIVE})\n")
    untouched_mtime = untouched.stat().st_mtime_ns
    report = tmp_path / "dead-links.json"
    report.write_text(json.dumps({"results": [{"url": DEAD, "status": 404, "verdict": "dead"}]}))

    assert drop.main(["--dead-links", str(report), "--briefs-dir", str(briefs), "--check"]) == 0
    assert DEAD in affected.read_text()
    assert "would rewrite 1 briefs" in capsys.readouterr().out

    assert drop.main(["--dead-links", str(report), "--briefs-dir", str(briefs)]) == 0
    assert affected.read_text() == "# Acme\n\n"
    assert untouched.stat().st_mtime_ns == untouched_mtime
    assert drop.main(["--dead-links", str(report), "--briefs-dir", str(briefs)]) == 0
    assert "rewrote 0 briefs" in capsys.readouterr().out.splitlines()[-1]
