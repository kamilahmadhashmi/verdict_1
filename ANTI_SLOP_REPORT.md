# Anti-Slop Hardening Report (`algo zenith stuff`)

## 1. Repository Baseline
- **Path**: `C:\Users\KIIT\Desktop\algo zenith stuff`
- **Initial State**: Empty directory (0 files, not a Git repository).
- **Hardened State**: Initialized Git repository with permanent root `AGENTS.md`, workspace skills (`impeccable`, `humanizer`), `lefthook.yml` pre-commit gates, GitHub Actions CI (`.github/workflows/ci.yml`), and contribution/security policies (`AI_POLICY.md`, `CONTRIBUTING.md`, `SECURITY.md`, PR/issue templates).

## 2. Researched Upstream Tools (Included vs. Excluded)

| Repository | Version / Commit Pinned | License | Decision | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) | `b1f13fb119aae2a19c84545bc2f57d71c6cd2a20` | Apache-2.0 | **Included** (`.agents/skills/impeccable`) | Anti-slop UI design critique & vocabulary |
| [`blader/humanizer`](https://github.com/blader/humanizer) | `a32f24407364c74c812b43c15926d638bee1e072` | MIT | **Included** (`.agents/skills/humanizer`) | Removes AI-writing tells from docs & prose |
| [`rhysd/actionlint`](https://github.com/rhysd/actionlint) | `rhysd.actionlint` | MIT | **Included** (Global CLI + `lefthook.yml`) | Validates `.github/workflows/*.yml` |
| [`obra/superpowers`](https://github.com/obra/superpowers) | Global `elite-dev-suite` | MIT | **Already Active** | Planning, debugging, TDD, verification |
| [`upstash/context7`](https://github.com/upstash/context7) | Global MCP | MIT | **Already Active** | Version-matched library docs |
| [`astral-sh/ruff`](https://github.com/astral-sh/ruff) | `0.17.7` (Global CLI) | MIT | **Already Active** | Python lint & format |
| [`kucherenko/jscpd`](https://github.com/kucherenko/jscpd) | `5.4.3` (Global CLI) | MIT | **Already Active** | Duplicate/copy-paste detection |
| [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks) | `8.30.1` (Global CLI) | MIT | **Already Active** | Secret leak detection |
| [`google/osv-scanner`](https://github.com/google/osv-scanner) | `2.7.1` (Global CLI) | Apache-2.0 | **Already Active** | Dependency CVE scanning |
| [`webpro-nl/knip`](https://github.com/webpro-nl/knip) | `6.55.0` | ISC | **Per-Project** | Install via `npm i -D knip` once `package.json` is created |
| [`stryker-mutator/stryker-js`](https://github.com/stryker-mutator/stryker-js) | `3.5k ★` | Apache-2.0 | **Per-Project (Optional)** | Mutation testing for critical JS/TS modules |
| [`semgrep/semgrep`](https://github.com/semgrep/semgrep) | `18.3k ★` | LGPL-2.1 | **Optional (CI)** | Heavy locally on Windows; `osv-scanner` + `gitleaks` + `ruff` cover baseline |
| [`vale-cli/vale`](https://github.com/vale-cli/vale) | `6.5k ★` | MIT | **Optional** | Add if writing large documentation sites |
| [`pre-commit/pre-commit`](https://github.com/pre-commit/pre-commit) | `15.7k ★` | MIT | **Excluded** | Replaced by `lefthook` (already installed, faster Go binary) |
| `miqdadbadjuber/anti-slop`, `Mo-Awadalla/anti-slop`, `DevgenX/slop-skills`, `Quegenx/agent-skills` | — | — | **Excluded** | Overlaps `AGENTS.md` + `impeccable`, or 0-star / unlicensed |

## 3. Reproducible Verification Procedure
Run inside `C:\Users\KIIT\Desktop\algo zenith stuff`:
```powershell
git status
gitleaks detect --source . --no-git
jscpd --silent .
actionlint .github\workflows\ci.yml
```
When you add `package.json` or `pyproject.toml`, also run:
- **JS/TS**: `npx @biomejs/biome check .`, `npx tsc --noEmit`, `npx knip`, `osv-scanner scan dir .`
- **Python**: `ruff check .`, `ruff format --check .`, `pytest`, `osv-scanner scan dir .`
