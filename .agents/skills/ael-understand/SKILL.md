---
name: ael-understand
description: Explain a system's purpose, architecture, behavior or rationale, assess change impact, or review a pull request against its AEL spec.
---

# Understand a system through its AEL spec

For questions, audits, PR reviews and proposals, leave all files untouched across skill switches, even if `.ael/` is absent or contains only scaffold files without `.k` specs.

AEL connects intent, architecture, behavior and reasoning in a typed KCL graph in `.ael/`. Entities bind to source files, symbols and tests. `ael check` verifies relationships and bindings deterministically. It neither runs tests nor proves prose.

## Find the entities that answer the question

1. Run `ael map` from the repository root for ownership, forbidden dependencies, constraints and system invariants. It omits requirements, decisions and flows.

   If there's no `.k` spec yet, report that. Stop there for a spec audit. For a first-spec proposal, follow `ael skill show init` read-only. Answer questions and review code using `ael scan` and primary sources (docs, code, tests, history) without initializing `.ael/`.

2. Use `ael inspect --kind <kind>` to find starting IDs.

   | Question | Facet | Kinds |
   | --- | --- | --- |
   | What must the system achieve? | Intent | `requirement`, `constraint`, `invariant`, `measure` |
   | Who owns what? | Architecture | `component`, `interface`, `state` |
   | What happens on failure? | Behavior | `operation`, `flow`, `config` |
   | Why this design? | Reasoning | `decision`, `tradeoff`, `assumption` |

3. `ael inspect <id>` prints the entity and its direct relations. Pass `--full` (`--scope full`) for the 2-hop neighborhood and anchors. Read rejected alternatives and use `ael history <id>` for the commits behind a choice.
4. Run `ael contract <file>` for the owner, forbidden imports, pinned signatures, governing entities and bound tests. Read the implementation and assertions wherever current behavior matters.

## Review a change

For each affected path, including planned files, read its contract. Follow links in both directions to callers, state owners and verifiers. Trace failure paths and configuration gates.

For a PR, run `ael check </dev/null` and `ael diff --base <merge-base> HEAD`. Check which invariants and decisions the changed entities affect. Look for evidence of changed intent behind each weakened or removed claim.

## Answer

Cite entity IDs and paths. Separate four kinds of evidence.

- What `.ael/` declares.
- What the code currently does.
- What bound tests actually assert.
- What remains unverified or uncertain, including declared `unverified` gaps.

Show both sides of any disagreement. Silence in a partial spec proves nothing.

If the installed CLI differs, follow `ael skill show understand`.

<!-- ael-managed-skill: 17fd7c3fd1ec4b2b -->
