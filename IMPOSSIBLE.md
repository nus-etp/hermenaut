# IMPOSSIBLE.md

Empirical log of ambitious tasks the agent tried and failed to pass under real
verification. Re-run entries as checks, prompts, and models improve.

---

## [2026-12-04] Offline replay gate for every file under prompts/

- **Status:** `OPEN`
- **Diagnosis:** `missing-check`
- **Model / Harness:** Claude Opus 5.5, Claude Code agent
- **Goal:** Gate every `prompts/**` change on an offline replay of the eval suite against cached runs, with no model call in CI.
- **Prompt used:**
  > Step 0: gate prompts/** changes on tests/evals replay over cached runs; no live LLM calls in CI; never fake a check.
- **Context:** `scripts/harness/check_prompt_replay.py`, `.github/workflows/evals.yml` (`prompt-replay` job), `scripts/harness/simulate.py` (`IMPLEMENTED_LAYERS = ("ingest",)`).
- **Failing check:** Only `prompts/ingest.md` has a simulator, so only it can be graded offline (recorded `evals/replay/ingest-<runtime>.json` vs active scenario cards, no regression vs the base recording). `prompts/{agent_supplement,synthesis,infographics}.md` and `prompts/harness/*.md` have no replay harness, so the gate fails them closed unless a maintainer applies the `prompt-replay-override` label. The `tests/evals` LLM tests do not read `prompts/` at all, so replaying them would not exercise a prompt change. No base recording of the current ingest prompt exists yet: producing one needs a live model key, which this run did not have, so the first ingest prompt PR is graded on absolute pass weight only.
- **Next time, try:** Record the baseline once with a key (`python3 scripts/harness/check_prompt_replay.py record --layer ingest --runtime deepseek`) and commit `evals/replay/ingest-deepseek.json`. Then implement `simulate.py` for `agent_supplement` and `synthesis` using the six agent_supplement scenario cards, and retire the override label for those layers.
