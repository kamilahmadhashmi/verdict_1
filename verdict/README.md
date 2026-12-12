# VERDICT

**Competitive Programming Problem Integrity Engine** — *Find the flaws before the contestants do.*

VERDICT is a pre-publication integrity studio for competitive programming authors, setters, and testers. It audits problem statements, constraints, reference solutions, editorials, sample cases, and candidate/oracle pairs in one revision-bound instrument with deterministic provenance.

## Key Capabilities

- **3D Spatial Arrival & Launch (`Three.js` + `@react-three/fiber`)**: Interactive smoked-glass octahedral prism with pointer parallax and seamless transition into the studio workspace.
- **Five Purpose-Built Workspaces**:
  - **Statement & Bounds**: Borderless editorial specification, `Write / Split / Preview` Markdown + KaTeX math rendering, and `log10` parsed constraint scale tracks.
  - **Reference Code**: Custom Obsidian-themed CodeMirror 6 Python 3 IDE with line numbers, code folding, bracket matching, and 16 KiB payload budget tracking.
  - **Editorial**: Technical publication view with KaTeX mathematical notation, read-time telemetry, and proof strategy callouts.
  - **Samples & Tests**: Interactive test laboratory with `NumberOdometer` telemetry, distinguishing test injection, and recorded runner evidence.
  - **Candidate & Oracle**: Resizable split-pane CodeMirror editors (`react-resizable-panels`), line-by-line diff (`diff`), and differential runtime evidence.
- **3D Artifact Integrity Topology (`d3-force-3d` + Three.js)**: Live 3D force-directed evidence network with 5-stage verification choreography, camera focus, node inspection drawer, and accessible 2D SVG fallback.
- **Verdict Dossier & Revision Provenance**: Numbered PS 3 Check Ledger, deterministic `sha256` revision IDs, revision diffing, JSON/Markdown export, and explicit separation of verified runtime evidence from model concerns.
- **Google OAuth 2.0 Sign-In**: Server-side Authorization Code flow with HMAC-SHA256 signed `HttpOnly` session cookies.

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.
