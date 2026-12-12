# Contributing

Thank you for contributing to this project.

## Requirements
1. Read `AGENTS.md` and `AI_POLICY.md` before making changes.
2. Keep pull requests focused and narrowly scoped.
3. Run local quality gates before opening a PR:
   - `gitleaks detect --source .`
   - `osv-scanner scan dir .` (when lockfiles exist)
   - `jscpd .`
   - Stack-specific lint, type-check, and tests (`ruff`, `pytest`, `biome`, `tsc`, etc.)
4. Never commit secrets, `.env` files, or unverified dependencies.
