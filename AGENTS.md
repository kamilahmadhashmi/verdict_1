# Project Engineering & Anti-AI-Slop Rules (`AGENTS.md`)

These rules apply permanently to every session and contributor in this repository.

## 1. Evidence Over Assumptions
- Never fabricate APIs, methods, classes, imports, packages, configuration options, or endpoints.
- Verify unfamiliar APIs using installed source code, official documentation, or Context7 matching the installed dependency version.
- Never claim a command succeeded unless it was executed and observed succeeding.
- Never fabricate test results, logs, screenshots, benchmarks, or security findings.
- Clearly distinguish verified facts from assumptions.

## 2. Minimal and Maintainable Code
- Prefer the simplest correct implementation; follow existing project conventions and reuse existing components.
- Avoid speculative abstractions, premature optimization, and unnecessary wrappers, factories, services, or helper layers.
- Avoid duplicate logic and copy-paste implementations (verify with `jscpd`).
- Remove confirmed unused imports, exports, files, and dependencies (verify with `knip` / `ruff`). Do not remove dynamically referenced code without verification.
- Keep changes narrowly scoped; do not rewrite unrelated working code or add dependencies when existing functionality suffices.

## 3. No Fake Functionality
Prohibit:
- Buttons or controls that perform no action.
- Fake authentication/authorization or simulated database persistence presented as real.
- Hardcoded API responses, fake dashboard statistics, or invented testimonials/users/metrics presented as live data.
- Placeholder business logic or `TODO` stubs presented as completed/production-ready.
- Silent exception swallowing (`catch {}`) or success messages for failed operations.
- Mock services accidentally enabled in production.

Mocks and fixtures are allowed only when clearly identified and isolated. Every advertised feature must have a real implementation or be explicitly marked incomplete.

## 4. Comments and Naming
- Use meaningful, domain-specific names; avoid vague names (`data`, `stuff`, `helper`, `manager`, `processor`) when a precise name exists.
- Do not write comments that merely repeat the code or decorative section banners.
- Explain non-obvious decisions, invariants, security requirements, and important trade-offs.
- Preserve useful existing documentation; do not generate unnecessary docstrings for trivial functions.

## 5. Dependency Security
Before introducing any dependency:
- Confirm the exact package name in the official registry, verify publisher/upstream repo, check maintenance/license/CVEs (`osv-scanner`), inspect install scripts, and check for typosquatting.
- Confirm runtime compatibility, use reproducible lockfiles, avoid unnecessary transitive dependencies, and do not silently upgrade unrelated dependencies.

## 6. Security Engineering
- Validate untrusted input at system boundaries; enforce authentication and authorization on the server (never client-only).
- Prevent injection (use parameterized queries), XSS, CSRF, SSRF, and unauthorized resource access.
- Never hardcode credentials, tokens, or API keys (verify with `gitleaks`), and never log passwords, tokens, or sensitive personal data.
- Use secure session/cookie settings, appropriate rate limits, and least-privilege permissions. Never disable security checks or add hidden telemetry.

## 7. Testing Integrity
- Test behavior (normal, invalid, boundary, failure, auth/isolation, and real integration boundaries), not implementation details alone.
- Add regression tests for confirmed bugs; avoid tautological assertions or tests that only assert mocked return values.
- Never modify, skip, or delete a correct failing test to conceal defects; verify critical tests fail when protected behavior is deliberately broken.

## 8. Frontend Anti-Slop Rules
Use `impeccable`, `hallmark`, `taste-skill`, `anti-ai-slop`, and `anti-slop` (`.agents/skills/`) when building or auditing UI. Establish a deliberate visual direction before designing, and enforce `npm run antislop` (`sloplint.mjs` + `slop-scan.mjs`) before completion.
- Avoid defaulting to purple-blue gradients, excessive glassmorphism, decorative glows, excessively rounded/nested cards, generic dashboard templates, unnecessary badges/pills, decorative icons, excessive animation, fake stats, or meaningless hero copy unless justified by product design.
- Prioritize clear hierarchy, consistent typography, intentional spacing, WCAG AA contrast, responsive layouts, keyboard navigation, visible focus indicators, semantic HTML, useful loading/error/empty states, and real content.

## 9. Documentation and Copy
Apply `humanizer` (and `vale` where configured).
- Write direct, specific, technically accurate prose; avoid promotional filler, unsupported scalability/security claims, excessive em dashes/emojis/bolding, and stock AI clichés ("seamlessly integrates", "cutting-edge", "revolutionary", "robust ecosystem", "delve into").
- Document tested install/run commands, real limitations, and incomplete features without repeating identical info across sections.

## 10. Git and Change Management
- Inspect `git status` before editing; preserve existing user modifications and never discard unrelated changes.
- Never force-push, reset branches destructively, commit secrets, or commit/push without authorization.
- Keep diffs focused and reviewable; explain architectural changes before implementing them.
