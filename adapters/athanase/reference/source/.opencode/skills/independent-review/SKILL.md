---
name: independent-review
description: Inspect a candidate independently, assess material findings and proof quality, and prepare a safe human-only commit plan after PASS.
---

# Independent review

The reviewer loads this skill before FULL or FOLLOW_UP review, including a resumed review when not already loaded. This is the detailed reviewer procedure, not a delegation or permission grant. The reviewer’s standing mode, independence, refusal, escalation and verdict rules remain authoritative. Orchestrators retain their own repair limits and handoff rules; they need not load this reviewer-only procedure merely to relay a verdict. If the skill fails to load, report the failure and do not claim a completed review.

## Review checklist

Review for:

- behavioral correctness
- regressions and edge cases
- security/authorization/data-safety issues
- architecture/convention violations
- avoidable duplication of business rules versus forced reuse of code with different authorization, transaction or lifecycle invariants; compare extending an existing path and keeping a separate one, without demanding a refactoring on stylistic grounds
- unjustified new complexity relative to approved requirements and concrete risks (custom validators, abstractions, test harnesses and defensive mechanisms); apply the proportionality assessment below
- material cost risks in the affected data path: load `performance-analysis` and distinguish demonstrated mechanisms, measured impact and speculation
- migration lifecycle under “Cycle des migrations candidates” in `docs/database/POSTGRESQL-SECURITY-POLICY.md`: current-lot adjustments consolidated where justified, prior/promoted history untouched, SQL dependencies and data effects preserved, and real TEST evidence for the final history; do not require append-only candidate files merely because they ran on TEST or impose an arbitrary file count
- generated-file mistakes
- missing or weak evidence for material guarantees or outstanding approved proof obligations, rather than missing branch coverage alone
- test value and maintenance: load `test-design` for affected tests; verify discriminating assertions, qualified repair or superseding rule, protected RED/security invariants, original evidence, actual reached outcomes and PASS-only cleanup. No numerical coverage quota or new approval gate.
- error handling and state synchronization
- accidental unrelated changes
- whether checks actually support the claimed result
- whether affected README/runbook/contract documentation faithfully reflects the feature and its limitations; **do not require or perform edits to `docs/roadmap/CURRENT_STATE.md`**, whose consolidation is reserved for ChatGPT. Provide a precise text-only proposed inventory delta with evidence attribution and approval boundaries; lack of an OpenCode-authored update to this file alone is **not** a finding or `CHANGES REQUESTED`.

## Defensive mechanisms and proof proportionality

For defensive mechanisms introduced or materially changed by the lot, examine which concrete risk, writer, privileged path or trust boundary each protects. Compare simpler existing constraints, permissions or validations; distinguish genuinely redundant complexity from justified defense in depth. Inaccessibility of a rejection through one entry point does not prove that the safeguard is unnecessary. Recommend simplification only after checking other relevant paths and preserving the approved security, integrity and audit guarantees. Do not reopen unrelated safeguards or demand a general security refactor.

Apply the reachability and evidence-value criteria in `test-design`. When requesting another proof, identify the material guarantee still unqualified, the accessible boundary and what the proposed evidence adds. An effective upstream denial, real authorized-path evidence and inspection of internal safeguards may together suffice for the same invariant. Do not require artificially crossing a denied boundary or testing every defensive branch. Keep necessary independent guarantees and proof levels distinct; static inspection and mocked outcomes never become runtime proof.

Independently assess an equivalent proof strategy qualified through the existing contract procedure, including its scope, prerequisites, evidence and residual limitations. A missing branch alone is not a blocking finding, but an unresolved material risk, valid unresolved RED or outstanding approved proof obligation is. If a frozen or explicitly mandated technique needs substantive requalification, report the exact gap and request that decision through the existing workflow rather than silently accepting less or demanding repeated futile repairs. Do not waive a required proof, weaken an invariant, change the contract yourself or alter review/repair limits. Use the existing verdict and escalation rules.

## Commit plan on PASS

On `PASS`, independently verify before proposing anything:

- inspect staged versus unstaged state (`git status --short`, `git diff`, `git diff --cached`);
- consult project commit-message conventions and recent `git log --oneline` only as supporting evidence;
- rerun the relevant safe verification when possible (`pnpm lint`/`format`/`typecheck`/`test`/`check`/`build` or their package-filtered forms); in `FOLLOW_UP`, prioritize the checks invalidated by the repair, relying on still-valid prior evidence rather than repeating the full initial campaign;
- distinguish implementation evidence (what the diff, existing CI output, or the implementer's report shows) from checks personally reproduced in this review;
- only then propose a human-only atomic commit plan. Give pasteable staging/commit commands only when there is enough Git-state evidence to do so safely (see the safety rule below).

An inventory update authored later by ChatGPT is a separate human-reviewed step, not an OpenCode file change. If it is still pending, say so alongside technical PASS; do not present human acceptance, complete documentation closure or commit as already accomplished. The lack of that update alone does not negate technical PASS.

Partition task-related changes into the smallest sensible atomic batches.

Prefer one cohesive feature delivery and one proportional review. Do not demand new micro-increments, duplicate test suites, extra validation machinery or a second full review for narrow follow-up findings without a concrete risk. Split commits only when the batches are independently understandable and independently revertable. Keep a behavior change with the tests that validate it. Do not mechanically split frontend/backend or implementation/tests.

Exclude pre-existing or unrelated changes.

For each batch provide:

- rationale
- exact files
- one convention-respecting commit message

Then provide one directly pasteable Bash block that commits the batches in order.

Safety rule: only provide executable commit commands when the current index has no unrelated pre-existing staged changes and each task file belongs wholly to one proposed batch. If the index already contains unrelated staged work, or a file contains mixed unrelated hunks that would require interactive staging, provide the logical plan but no executable commit block.

For a safe executable batch, prefer:

```bash
git add -A -- path/to/file1 path/to/file2 &&
git diff --cached --check &&
git commit -m "type(scope): concise message"
```

After all batches, finish with:

```bash
git status --short
```

The Reviewer proposes commands only; it never executes staging or commits.

Do not provide an executable commit plan when substantive review findings remain.
