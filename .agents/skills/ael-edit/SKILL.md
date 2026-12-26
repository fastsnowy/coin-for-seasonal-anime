---
name: ael-edit
description: Audit an AEL spec, propose a revision, or prepare authorized changes to existing claims, code, verifiers and pins for human review.
---

# Revise an AEL spec

For questions, audits, PR reviews and proposals, leave all files untouched across skill switches, even if `.ael/` is absent or contains only scaffold files without `.k` specs.

From the repository root, check for entities with `ael map` or read `.ael/*.k`. If `.ael/` is absent or has no `.k` spec yet, report that. Stop there for an audit. Follow `ael skill show init` only if asked to design or create a first spec.

## 1. Diagnose the disagreement

Run `ael check </dev/null` before editing. If the baseline exits 3, report pre-existing protected changes. Continue read-only diagnosis, but wait for explicit user confirmation before writing.

Use `ael diff` locally or `ael diff --base <merge-base> HEAD` for a PR. Trace affected entities and paths with `ael inspect <id>`, `ael history <id>` and `ael contract <file>`. Compare callers, implementations and verifier assertions.

| Finding | Recommended action |
| --- | --- |
| Code breaks an active promise | Keep the spec. For an authorized fix, follow `ael skill show code`. |
| Description or binding lags a legitimate change | Correct it while preserving the claim. |
| Intent or a decision changed | Revise affected claims. Record a reversed choice in `rejected_alternatives` with its documented reason. |
| Evidence is weaker than the claim | Keep `verified_by` for partial proof. Add an `unverified` gap naming the missed regression. Drop the binding only if the test proves none of the claim. |
| An area lacks a model | Apply the authoring guidance in `ael skill show init`. |
| AEL schema, rule or language resolver changed | Check `ael doc rules`, `ael doc languages` and `ael doc schema` before proposing edits. |

For an audit, review or proposal, stop here. Report IDs, paths, evidence, consequences and the smallest remedy. If intent is unclear, name the decision a maintainer must make.

## 2. Prepare the authorized revision

- Stay within the user's approval. For a coordinated revision, update the approved bound test, source and `.ael/` together. Include pinned signatures or `@ael-label` sections only as authorized. Never edit a verifier or spec to silence a failure.
- Trace changed promises through consumers, flows and decisions. Preserve IDs or repair every reference on rename. Remove claims only with evidence that intent changed.
- For a multi-PR migration, put a temporary `Change` in `.ael/changes/<slug>.k`. Use `Change.deprecates` to block new callers. Give each `Waiver` one waivable rule, a narrow `scope` and a `reason`. Delete the file when the migration lands.

## 3. Verify and pin

Run `ael vet` when ownership or dependencies change. Resolve anchors with `ael scan --path <file> --anchors`. Run affected tests separately. AEL checks bindings deterministically but neither executes tests nor proves prose.

Run `ael check --strict </dev/null`. Investigate every finding even on exit 3. For approved binding or hash changes, run `ael pin` and review every delta. Keep only authorized deltas. If `ael pin` changes unrelated entries or cannot isolate the revision, report extra changes and stop before declaring readiness.

Resolve in-scope errors and warnings, recheck strictly, inspect `ael diff` and reread affected contracts.

## 4. Hand over for human acceptance

A protected revision is ready only when `ael check --strict </dev/null` exits 3 and every remaining finding is `spec/readonly`. Expect one per changed spec or pin file. Report unrelated blockers separately.

List changed IDs, weakened or removed guarantees and their evidence, pin changes, test results and open questions. Only a human can accept the revision.

If the installed CLI differs, follow `ael skill show edit`.

<!-- ael-managed-skill: 0ed02345a975e436 -->
