---
name: ael-init
description: Design or create the first AEL spec for an existing repository or a new system, from discovery through verification.
---

# Write the first AEL spec

For questions, audits, PR reviews and proposals, leave all files untouched across skill switches, even if `.ael/` is absent or contains only scaffold files without `.k` specs.

**The four facets set breadth. Risk sets depth.** Model intent, architecture, behavior and reasoning as typed KCL entities in `.ael/`. Add detail where a local edit could silently break a promise elsewhere.

## Discover the system

1. **Start from users.** From the repository root, check `.ael/` for existing entities. If present, consult `ael skill show edit` within the original scope. Otherwise identify external users, callers and outcomes. Sketch responsibilities and state ownership.
2. **Trace representative journeys.** For a new system use the agreed brief. Otherwise follow requests through code and tests. Compare boundaries with build units, imports and Git hotspots from `ael scan`. Narrow with `ael scan --path <prefix>`. Seek rationale in docs, comments and history.

**For a proposal, stop here.** Return a proposed model spanning all four facets, supporting evidence and open questions without initializing or writing files.

## Build the model

3. **Start the spec.** With authorization, run `ael init` if `.ael/kcl.mod` is missing. It creates no entities. Write `.ael/system.k` and split larger subsystems into `.ael/<subsystem>/*.k`.

   Files form one graph via `ref.*` IDs and may import `ael*` and `ext.*`, never sibling subsystems.

**Without source files**, model the agreed brief. Skip `owns` globs, import analysis and `ael vet`. Create no placeholder code or tests.

4. **Architecture.** Write a `Component` per responsibility. In `.ael/kcl.mod`, use `[ael] ignore` for vendored, generated and fixture paths. Matching tests stay indexed for `verified_by`. Use repo-relative globs with `/` even on Windows. Give each indexed production file one meaningful owner via `impl.Bind` and `owns` globs. Logical parents need no globs.
5. **Challenge the split.** Run `ael vet` immediately. Compare ownership with live imports and Git co-change. Redraw mistaken splits before declaring `uses` so accidental coupling stays visible. A one-way import alone cannot justify `forbids`. Supply a `reason` or a `per` decision, and check whether leaf foundation components intentionally forbid upward imports into application or runtime layers (especially where umbrella headers or flat packages make reverse edges easy). Add an `Interface` or `State` where a contract or lifecycle matters.

   On large repos, vet `.ael/system.k` ownership first, then coordinate authoring and IDs while available subagents conduct parallel read-only subsystem research.

6. **Intent.** Use `Requirement` for external capabilities, `Constraint` for hard boundaries and `Invariant` for properties that must always hold. Give each invariant a `scope` and an entity in scope that `preserves` it.
7. **Behavior.** Model boundary entry points as `Operation`s and paths where order or failure matters as `Flow`s. Who may write? When is success safe to report? What survives failure? Can callers retry? Use typed fields such as `reads`, `writes`, `calls`, `errors` and `when`, and declare `effects = { forbids = ["blocking", "io"] }` on event-loop, async or latency-critical hot paths where those effects would regress callers.
8. **Reasoning.** Record each consequential `Decision` with `governs`, rationale and documented alternatives. State unverified premises as `Assumption`s. Leave unsourced reasons open.

**Without source files**, run `ael check --strict </dev/null` without bindings or a pin file. Resolve graph errors and warnings, leaving `spec/readonly` for human acceptance. Report deferred bindings and unavailable tests, then skip to step 11.

9. **Bind.** Find anchors with `ael scan --path <file> --anchors`. Read each test's assertions. What broken implementation would still pass? Keep `verified_by` for partial proof and name the missed regression in `unverified`. Omit the verifier only if it proves none of the claim.

## Verify and read back

10. **Check and pin.** Rerun `ael vet` and resolve divergences. Run `ael check --strict </dev/null`. Warnings fail, including a missing initial pin file when code or test bindings exist. Resolve other findings, run `ael pin`, review every delta and recheck strictly. Expect exit 0 for an uncommitted first spec. If the protected base contains `.ael/`, leave exit 3 (`spec/readonly`) for human acceptance. Run project tests separately. AEL checks bindings but neither runs tests nor proves prose.

11. **Read as a newcomer.** Run `ael map`, `ael inspect --kind requirement` and `ael inspect --kind decision`. Check risky source paths with `ael contract <file>` where available. Could a newcomer explain the system and spot a costly mistake before editing? Report coverage by facet, gaps, deliberate omissions and at most eight open questions.
12. **Offer to open the Workbench.** Finish by asking whether the user wants to view the spec in the Workbench: locally (`ael serve`), over Tailscale (`ael serve --tailscale`), or not now.

## Example ledger spec

The test asserts rejection but never reads the log. Keep the rejection evidence and record the possible partial write.

```kcl
import ael
import ael.impl
import ael.ref

ael.Requirement("balanced_postings") {
    title = "Balanced postings"
    statement = "The ledger accepts an entry only when debits equal credits."
}

ael.Decision("validate_in_ledger") {
    title = "Validate in the ledger"
    statement = "Balance validation lives in the ledger, so every transport passes through it."
    rationale = "The next entry point would bypass a check in the API layer."
    governs = [ref.component("ledger")]
    rejected_alternatives = {validate_in_api = "Each transport would repeat the check."}
}

ael.Component("api") {
    title = "API"
    statement = "Translates requests into ledger operations."
    uses = [ael.Use(ref.component("ledger")) {purpose = "Posts entries"}]
}

ael.Component("ledger") {
    title = "Ledger"
    statement = "Owns posting rules and the entry log."
    forbids = [ael.Forbid(ref.component("api")) {per = [ref.decision("validate_in_ledger")]}]
}

ael.Operation(ref.component("ledger"), "post_entry") {
    title = "Post entry"
    statement = "Appends one balanced entry, or rejects it and writes nothing."
    errors = {unbalanced = "Nothing is written. The caller may correct and retry."}
    satisfies = [ref.requirement("balanced_postings")]
}

impl.Bind(ref.component("api")) {owns = [impl.glob("src/api/**")]}
impl.Bind(ref.component("ledger")) {owns = [impl.glob("src/ledger/**")]}
impl.Bind(ref.component("ledger").operation("post_entry")) {
    code = [impl.symbol("post_entry")]
    verified_by = [impl.symbol("rejects_unbalanced_entry")]
    unverified = [impl.Gap {reason = "No test reads the log after a rejection, so a partial write would pass."}]
}
```

With both symbols present, `ael pin` reports the operation's signature and verifier.

```text
ael pin: wrote .ael/ael.pins — 1 entities (1 signatures, 1 verifiers, 0 labels)
```

Reference operations and states through their component. For recurring domain rules, define a repo-local subclass in `.ael/ext/*.k`. See `ael doc <Kind>` for fields and `ael doc authoring` for depth and stopping criteria.

If the installed CLI differs, follow `ael skill show init`.

<!-- ael-managed-skill: 09ffd99d9e4a55fc -->
