# VERDICT — Complete Project, Architecture & Agent Handoff (`PROJECT_HANDOFF.md`)

**Last Updated**: 2026-12-12  
**Workspace Root**: `c:\Users\KIIT\Desktop\algo zenith stuff`  
**Application Root**: `c:\Users\KIIT\Desktop\algo zenith stuff\verdict`  
**Event / Problem Statement**: HOLOCRON 2026 — **PS 3: Integrated CP Problem Design, Difficulty Calibration and Editorial Auditor** (with selected PS 4 differential-testing techniques).

---

## 1. Executive Summary & Project Evolution

**VERDICT (Competitive Programming Problem Integrity Engine)** is a pre-publication quality assurance workstation for competitive programming problem setters. Instead of reviewing statements, constraints, reference code, editorials, samples, and test suites in separate tools, VERDICT combines structured LLM semantic auditing, deterministic bounds/complexity validation, and isolated Judge0 CE Python 3 execution into a single revision-bound workflow:

`Enter / Load Fixture -> Live Pre-Flight -> Validate & Audit -> Inspect Topology & Dossier -> Revise -> Rerun & Compare Revisions`

### Build & Iteration History in This Workspace
1. **Runtime & Tooling Audit** (`LIVE_RUNTIME_AUDIT.md`): Verified 7/7 MCP servers (`github`, `context7`, `sequential-thinking`, `memory`, `repomix`, `playwright`, `serena`), 12/12 specialist subagents, 11/11 developer CLIs (including `schemathesis` v4.35.3 live contract fuzzing: 44/44 passed, and `rtk` v1.3.0: 38.7% output reduction on `git status`), and `PreToolUse` `safety_gate.py`.
2. **v1.0 -> v3.0 SRS Alignment**: Upgraded contracts from `sum_array_v1` to the v3.0 **Distinct-Value Budget** specification (`64 KiB` package cap, `16 KiB` source cap, `12` runner-call cap, `0–100` difficulty factors, dynamic Judge0 `/languages` Python 3 discovery, server-side `SHA-256` `stableKey`, and `compareRevisions` diffing).
3. **GREEN FLAG Transformation**: Evaluated 5 creative directions (Preliminary Broadsheet, Retro-CRT Terminal, **Swiss Typographic Metrology / Forensic Specimen Lab [Selected]**, Darkroom Oscilloscope, Bauhaus Modular Grid), integrated 5 anti-AI-slop repositories, installed `gsap` + `lenis` + `motion` with strict separation of concerns, and verified live in Playwright (`http://localhost:3000`).

---

## 2. Non-Negotiable Evidence, Security & Resilience Rules

1. **Strict Provenance Separation**:
   - LLM output (`lib/model.ts`) can **only** produce `provenance: "concern"`. Any model-supplied verification or readiness field is stripped/ignored.
   - Deterministic server logic (`lib/audit.ts`, `lib/validation.ts`) alone can emit `provenance: "verified"` (e.g., sample mismatch, invalid test rejected by bounds validator, candidate surviving valid tests).
   - Quoted excerpts (`excerpt`) are checked against the package artifacts via `isExcerptAnchored()` (Unicode NFC, trimmed, collapsed whitespace) and labeled `anchored` or `unanchored`.
2. **No False Passes / Explicit Degradation**:
   - Missing `MODEL_API_KEY` / `GEMINI_API_KEY` or `RUNNER_BASE_URL` / `JUDGE0_URL` produces explicit `unavailable` check statuses—never simulated passes.
   - Runner `service_failure` never kills a candidate/mutant and marks coverage `inconclusive`.
   - `readiness` (`lib/evidence.ts`):
     - `blocked`: any `verified` finding has `severity === "critical" | "high"`.
     - `needs_review`: any unresolved `concern`, `unavailable` finding, or check with `status !== "completed"`.
     - `ready_for_review`: all mandatory checks `completed` and `findings.length === 0` (explicitly labeled: *"Not a publication guarantee"*).
3. **Execution Isolation & Payload Boundaries**:
   - Submitted Python 3 code (`referenceCode`, `candidateCode`, `oracleCode`) is **never** executed in the Next.js Node.js process; it is sent only to the configured Judge0 CE endpoint (`lib/runner.ts`) with `cpu_time_limit: 2`, `memory_limit: 128000`, and `4,096`-byte stdout truncation.
   - `POST /api/audit` enforces `65,536` bytes (`64 KiB`) max payload (`HTTP 413`), JSON syntax (`HTTP 400`), and Zod schema validation (`HTTP 400` with `fieldErrors`).
   - `lib/model.ts` wraps all user artifacts in `<UNTRUSTED_PROBLEM_PACKAGE>` delimiters, instructs Gemini to treat them strictly as data, enforces `20,000ms` timeout, and allows at most **1** schema-repair attempt.

---

## 3. Complete Data Contracts (`verdict/lib/contracts.ts`)

### Package & Execution Limits (`PACKAGE_LIMITS`)
- `MAX_TITLE_LEN`: `200` chars
- `MAX_STATEMENT_LEN`: `20,000` chars
- `MAX_CONSTRAINTS_LEN`: `5,000` chars
- `MAX_ALGORITHM_LEN`: `2,000` chars
- `MAX_COMPLEXITY_LEN`: `500` chars
- `MAX_EDITORIAL_LEN`: `20,000` chars
- `MAX_SOURCE_BYTES`: `16,384` bytes (`16 KiB`) per program
- `MAX_SAMPLES`: `10` | `MAX_TESTS`: `20` | `MAX_IO_BYTES`: `4,096` bytes
- `MAX_PAYLOAD_BYTES`: `65,536` bytes (`64 KiB`)
- `MAX_RUNNER_CALLS`: `12` per audit | `RUNNER_CONCURRENCY`: `2`

### Core Entities
- **`ProblemPackage`**: `id`, `revisionId`, `title`, `statement`, `constraints`, `intendedAlgorithm`, `intendedComplexity`, `language: "python3"`, `referenceCode`, `editorial`, `samples[]`, `tests[]`, optional `candidateCode`, `candidateLabel`, `oracleCode`, `fixtureKey`, `validatorProfile: "none" | "distinct_budget_v1"`.
- **`Finding`**: `stableKey`, `revisionId`, `category`, `severity` (`critical|high|medium|low`), `provenance` (`verified|concern|unavailable`), `artifact`, `title`, optional `excerpt` & `excerptAnchored`, `explanation`, `correction`, `evidenceIds[]`.
- **`ExecutionEvidence`**: `id`, `caseId`, optional `candidateId`, `input`, optional `expected`, optional `actual`, `outcome` (`match|mismatch|runtime_error|timeout|compile_error|service_failure|unavailable`), optional `runnerStatus`, `submissionId`, `revisionId`, `stderrSummary`, `durationMs`.
- **`DifficultyEstimate`**: `status` (`available|unavailable`), `factors[]` (5 factors `0–100`), `weightedScore`, `centre`, `range: [low, high]`, `uncertainty`, `limitations`.
- **`AuditReport`**: `id`, `revisionId`, `timestamp`, `checks[]` (9 checks covering all PS 3 capabilities), `findings[]`, `difficulty`, `evidence[]`, `coverageSummary`, `readiness`, `limitations[]`.

---

## 4. End-to-End Backend Pipeline

1. **Client Pre-Flight (`lib/preflight.ts`)**: Runs synchronously on every edit without network calls; checks `validateTests()` against `distinct_budget_v1` and `checkComplexityConflict()` (`O(n^2)` vs `n <= 200,000`).
2. **Audit Route (`app/api/audit/route.ts`)**: Reads raw body, enforces `64 KiB` cap (`413`), parses JSON (`400`), validates `ProblemPackageSchema` (`400`), invokes `runAudit(validated.data)`.
3. **Health Route (`app/api/health/route.ts`)**: Returns `{ status: "ok" | "degraded", modelConfigured, runnerConfigured, supportedLanguages: ["python3"] }` without exposing any secrets.
4. **Orchestrator (`lib/audit.ts`)**:
   - Validates `tests[]` with `validateTests()` and flags invalid bounds deterministically (`edge_cases`).
   - Runs `checkComplexityConflict(pkg)` (`complexity_review`).
   - Executes `runModel(pkg)` and bounded `samples[]` via `runCode(pkg.referenceCode, sample.stdin)` in parallel.
   - Normalizes stdout/expected via whitespace-token normalization (`normalizeOutput`).
   - Merges valid `modelRes.payload.proposedInputs` (only when `validatorProfile === "distinct_budget_v1"` and `validateTestInput` passes) and runs differential checks on `pkg.candidateCode` against `expectedOutput` or `runDistinctBudgetOracle(stdin)` (`n <= 12`).
   - Computes difficulty (`lib/difficulty.ts`): `S = 0.30*reasoning + 0.25*concepts + 0.20*implementation + 0.15*mathematics + 0.10*edgeCases`; `centre = clamp(800, 2600, round((800 + 16*S)/100)*100)`; `range = [max(800, centre - 200), min(2600, centre + 200)]`.
   - Generates server-side `stableKey` (`lib/evidence.ts`): `${category}:${artifact}:${sha256(normalizeExcerpt(excerpt)).slice(0,16)}` for semantic findings, `${category}:${caseId}` for deterministic findings.
5. **Revision Comparison (`compareRevisions` in `lib/evidence.ts`)**:
   - Compares previous and current `AuditReport` by `stableKey`:
     - `resolved`: deterministic finding absent and its check succeeded, or semantic finding absent with excerpt still anchored.
     - `persistent`: `stableKey` present in both revisions (paraphrased findings with unchanged excerpts retain the same `stableKey`).
     - `newFindings`: `stableKey` present only in current revision.
     - `uncertain`: semantic finding disappeared after an edit removed/altered its quoted excerpt, or deterministic check did not complete.

---

## 5. Visual Design System, Motion Architecture & Anti-Slop Enforcement

### Visual Identity (`verdict/app/layout.tsx`, `verdict/app/globals.css`)
- **Theme**: Swiss Typographic Metrology / Forensic Specimen Lab.
- **Fonts**: `Newsreader` (`--font-display`), `IBM Plex Sans` (`--font-sans`), `JetBrains Mono` (`--font-mono`).
- **Tokenized Palette (`@theme inline`)**: `--paper: #f6f3ec`, `--paper-alt: #ede9df`, `--sheet: #fdfcf9`, `--ink: #141413`, `--ink-muted: #44403c`, `--ink-subtle: #57534e`, `--rule: #d6d0c4`, `--rule-strong: #c7c0b3`, `--rule-soft: #e7e2d8`, `--accent: #991b1b`, plus semantic `ok-*`, `warn-*`, `err-*` tokens.
- **Anti-Slop Constraints**: Zero `rounded-xl` cards, zero `rounded-full` pill badges, zero generic gradients, zero `11px uppercase` labels, zero hardcoded hex classes in TSX, `overflow-x: clip` on `html, body`, and `prefers-reduced-motion` media query.

### Motion Architecture (`verdict/lib/motion.ts` & `verdict/components/`)
Strict separation of concerns (no two engines animate the same property on the same element):
- **GSAP (`gsap@3.15.1`)**:
  - `VerdictWorkspace.tsx`: Masthead entrance choreography (`.masthead-item`, `clearProps: "transform,opacity"`).
  - `IntegrityGraph.tsx`: Interactive 6-node SVG causal topology (`Statement`, `Constraints`, `Editorial`, `Reference`, `Samples`, `Candidate`) with `stroke-dashoffset` flow during audit and click-to-jump navigation.
- **Lenis (`lenis@1.3.30`)**:
  - `SmoothScrollProvider.tsx`: Smooth wheel interpolation synced to `gsap.ticker`, automatically bypassed on `prefers-reduced-motion` and coarse touch pointers.
- **Motion (`motion@15.0.2`, `motion/react`)**:
  - `ArtifactEditor.tsx`: Interruptible spring `layoutId="active-artifact-indicator"` rail on desktop tabs.
  - `VerdictSeal.tsx`: Custom geometric SVG verdict seal (`BLK` / `REV` / `OK`) stamped with `MOTION_SPRING.stamp`.
  - `ReportPanel.tsx`: Animated `scaleX` difficulty factor contribution bars.

### Integrated Anti-Slop & Frontend Design Repositories (5 / 5 Integrated)
1. **`https://github.com/pbakaus/impeccable`** (`v4.13.8`, `ENGINE_VERSION` `0.1.42`) -> `.agents/skills/impeccable/` (craft floor, `Operate`/`Read`/`Persuade`/`Experience` modes, audit playbooks).
2. **`https://github.com/nutlope/hallmark`** -> `.agents/skills/hallmark/` + `verdict/scripts/antislop/sloplint.mjs` & `sloplint-render.mjs` (mechanical CSS token, stamp, `overflow-x: clip`, `11px uppercase`, and SVG accessibility enforcement).
3. **`https://github.com/Leonxlnx/taste-skill`** -> `.agents/skills/taste-skill/` (with `LICENSE`, palettes/type libraries, micro-interaction standards).
4. **`https://github.com/muris11/anti-ai-slop`** -> `.agents/skills/anti-ai-slop/` (`antislop-rules.md`, `antislop-ui.md`, `antislop-copywriting.md`, `contrast-check.py`, `LICENSE`).
5. **`https://github.com/Studio-Groei/anti-slop`** -> `.agents/skills/anti-slop/` + `verdict/scripts/antislop/slop-scan.mjs` (strict copy/layout scanner for em-dash density, rule-of-three triads, `grid-cols-3`).
6. **`humanizer`** (workspace skill) -> `.agents/skills/humanizer/`.

Permanent enforcement runs via `npm run antislop` (`verdict/scripts/antislop/run-antislop.mjs`), `lefthook.yml`, and `AGENTS.md`. Excluded from `eslint.config.mjs` and the production client bundle.

### Motion, 3D & Creative Repositories (11 Evaluated)
| Repository | Package / Version / License | Status & Decision |
|---|---|---|
| `https://github.com/greensock/GSAP` | `gsap@3.15.1` (Standard no-charge) | **Installed & Active** — Masthead choreography, `IntegrityGraph` SVG stroke-dashoffset |
| `https://github.com/darkroomengineering/lenis` | `lenis@1.3.30` (MIT) | **Installed & Active** — `SmoothScrollProvider` synced to `gsap.ticker` |
| `https://github.com/motiondivision/motion` | `motion@15.0.2` (MIT) | **Installed & Active** — `layoutId` tab rail, `VerdictSeal` stamp, difficulty bars |
| `https://github.com/theatre-js/theatre` | `@theatre/core@0.7.2` (Apache-2.0) | **Evaluated & Rejected** — Keyframe studio overhead unnecessary for reactive auditing |
| `https://github.com/mrdoob/three.js` | `three@0.187.0` (MIT) | **Evaluated & Rejected** — 2D SVG `IntegrityGraph` gives sharper text/node legibility |
| `https://github.com/pmndrs/react-three-fiber` | `@react-three/fiber@9.8.2` (MIT) | **Evaluated & Rejected** — Unnecessary React/WebGL bundle weight |
| `https://github.com/oframe/ogl` | `ogl@1.0.11` (Unlicense) | **Evaluated & Rejected** — No WebGL surface required by product |
| `https://github.com/codrops` | N/A | **Not Cloned** — Transient `github.com` DNS resolution failure during `git ls-remote` |
| `https://github.com/qualixar/brief2motion` | N/A | **Not Cloned** — Transient `github.com` DNS resolution failure during `git ls-remote` |
| `https://github.com/Z4YT0N/awwwards-collection` | N/A | **Not Cloned** — Transient `github.com` DNS resolution failure during `git ls-remote` |
| `https://github.com/TweenLabs/TweenLabs` | N/A | **Not Cloned** — Transient `github.com` DNS resolution failure during `git ls-remote` |

---

## 5A. High-End Frontend Upgrade & Quality Rubrics (Target: 95/100)

### 5 Creative Directions Explored
1. Preliminary Broadsheet (warm archival paper + static 2-column layout) — *Rejected as too passive.*
2. Retro-CRT / Hacker Terminal — *Rejected as cliché and hard to read for proofs.*
3. **Swiss Typographic Metrology / Forensic Specimen Lab (Selected)** — Precision instrument aesthetic treating problem auditing as forensic verification.
4. High-Contrast Darkroom Oscilloscope — *Rejected to avoid generic dark-mode AI dashboard tropes.*
5. Bauhaus Primary-Color Modular Grid — *Rejected as too visually noisy alongside code.*

### Honest Self-Assessments & Upgrade Roadmap to 95+/100
- **Design Rubric (~88/100)**: Strong bespoke topology (`IntegrityGraph`), tokenized CSS (`@theme inline`), `0` Hallmark/Studio-Groei failures. **Next upgrades**: add inline character/token-level diff highlighting inside `ReportPanel` evidence, side-by-side expanded revision diff drawer, and keyboard shortcut overlay (`Ctrl+Enter`, `1–5`).
- **Motion Rubric (~87/100)**: Clean GSAP/Lenis/Motion separation, `prefers-reduced-motion` support, `216ms` DOMContentLoaded, `0` console errors. **Next upgrades**: record live DevTools FPS/frame-pacing trace, run `sloplint.mjs --render` live-DOM gate, and run `@axe-core/playwright` WCAG AA audit.

---

## 6. Demo Fixtures & Acceptance Matrix (`fixtures/index.ts`, `tests/verdict.test.ts`)

### Fixtures
- **`distinct-budget-defective`**: Statement omits distinct-price restriction; editorial omits exchange proof; sample `4 7 / 2 2 3 5` expects `3` (reference outputs `2`); weak test `3 6 / 1 2 3` gives `3` for both reference and faulty non-deduplicating candidate.
- **`distinct-budget-corrected`**: Restores distinct-price restriction, exchange proof, sample expected `2`, and adds `DISTINGUISHING_TEST_DISTINCT_BUDGET` (`3 4 / 2 2 3`, oracle `1` vs candidate `2`).
- **`distinct-budget-quadratic`**: Nested-loop `O(n^2)` reference against `n <= 200,000` for AT-04.

### Acceptance Test Coverage (`npm test` -> `9/9` passing)
- **AT-01**: Empty statement & `>16 KiB` code rejected; all 3 fixtures valid.
- **AT-02**: Anchored concerns, schema repair, model never emits `verified`.
- **AT-03**: All-0 -> `800–1000`, all-100 -> `2200–2600`.
- **AT-04**: `O(n^2)` vs `n <= 200,000` flagged without claiming measured timeout.
- **AT-05**: Sample mismatch (`3` vs `2`) + Judge0 `/languages` Python 3 ID discovery (`71`).
- **AT-06**: Weak suite `3 6 / 1 2 3` misses candidate; `3 4 / 2 2 3` kills candidate (`distinguishingCaseId: "distinguishing-dup"`).
- **AT-07**: Missing credentials produce `unavailable` / `needs_review`, never `ready_for_review`.
- **AT-08**: `stableKey` preserves paraphrased findings with identical excerpts; edited vanished excerpts marked `uncertain`.

---

## 7. Local Run, Verification & Known Limitations

### Commands (`cd verdict`)
```bash
cp .env.example .env.local   # Optional: MODEL_API_KEY, GEMINI_MODEL, RUNNER_BASE_URL, RUNNER_API_KEY
npm install
npm run dev                  # Dev server on http://localhost:3000
npm run antislop             # Hallmark sloplint + Studio-Groei slop-scan
npm run typecheck            # tsc --noEmit
npm test                     # vitest run (9/9)
npm run lint                 # eslint (0 errors, 0 warnings)
npm run build                # next build
npm run start                # Production server
```

### Current Known Limitations
- **External APIs Unconfigured Locally**: `MODEL_API_KEY` and `RUNNER_BASE_URL` are unset in this environment, so live Gemini and Judge0 calls degrade to `unavailable` until `.env.local` is populated.
- **Deployment**: `VERCEL_TOKEN` is unset; local production build and `http://localhost:3000` runtime are verified, while remote Vercel deployment has not been executed.
- **Browser Automation**: Live Playwright QA verified `0` console errors and `0` horizontal overflow at `1440x900` and `390x844`; automated `@axe-core/playwright` and `sloplint.mjs --render` DOM assertions are available to run as a follow-up if desired.
