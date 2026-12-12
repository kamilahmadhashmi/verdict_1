# VERDICT Design System (`DESIGN_SYSTEM.md`)

**Direction**: Apple-Inspired Porcelain Studio (`modern-minimal` / `app screen`)  
**Reference Benchmark**: Apple macOS / HIG + Linear Workspace + Raycast Command Ergonomics

---

## 1. Color Architecture (Porcelain + Precision Semantic Tokens)

Defined in `app/globals.css` under `@theme inline`:

| Token | Hex / Value | Role |
|---|---|---|
| `--canvas` | `#F5F5F7` | Studio background canvas (Apple Porcelain) |
| `--surface` | `#FFFFFF` | Primary elevated authoring & dossier sheets |
| `--surface-subtle` | `#FBFBFD` | Secondary inset code/input surfaces |
| `--surface-glass` | `rgba(255, 255, 255, 0.78)` | Frosted floating top studio bar (`backdrop-filter: saturate(180%) blur(20px)`) |
| `--ink` | `#1D1D1F` | Primary text & active headings (Apple charcoal) |
| `--ink-secondary` | `#6E6E73` | Secondary metadata, descriptions, labels |
| `--ink-tertiary` | `#86868B` | Captions, shortcuts, subtle hints |
| `--hairline` | `rgba(0, 0, 0, 0.08)` | Specular hairline borders (replaces heavy 1px/2px boxes) |
| `--hairline-strong` | `rgba(0, 0, 0, 0.16)` | Interactive input & button borders |
| `--accent` | `#0071E3` | Precision primary CTA (`Run Audit`), active focus & links |
| `--accent-hover` | `#0077ED` | Hover state for primary CTA |
| `--ok-bg` / `--ok-ink` | `#EAF7EE` / `#157F3D` | Verified match / Ready for Review |
| `--warn-bg` / `--warn-ink` | `#FFF7E6` / `#B25E09` | AI Concern / Needs Review / Pre-Flight warning |
| `--err-bg` / `--err-ink` | `#FEF1F0` / `#C92A2A` | Verified Blocker / Mismatch / Error |

---

## 2. Typography

- **Primary UI & Display**: `Inter` (`--font-sans`, optical tracking `-0.025em` on display headings, `-0.011em` on UI headings, `font-feature-settings: "cv02", "cv03", "cv04", "cv11"`).
- **Code, Telemetry & Revisions**: `JetBrains Mono` (`--font-mono`, `tabular-nums`).

---

## 3. Spatial Architecture (Breaking Out of the 2-Column Box)

1. **Floating Frosted Studio Bar**: Sticky translucent header (`height: 60px`) with VERDICT mark, centered **Apple-style Segmented Mode Switcher** (`Compose` | `Integrity Map` | `Verdict Dossier`) powered by Motion `layoutId`, `Cmd+K` Command Palette trigger, Fixture selector, and `#0071E3` pill `Run Audit` CTA.
2. **Spacious Single-Focus Canvas**:
   - **Compose Mode**: Left slim MacOS-style artifact sidebar (`240px`) + wide, uncluttered `#FFFFFF` authoring sheet (`max-width: 920px`) with generous padding, clean live Pre-Flight banner, and a collapsible **Live Audit Summary Pill** in the bottom-right corner.
   - **Integrity Map Mode**: Full-width interactive **Artifact Integrity Topology** + live **Differential Coverage & Difficulty Gauge** side-by-side.
   - **Verdict Dossier Mode**: Focused referee report with **Apple-calibrated Verdict Banner**, animated **5-Factor Difficulty Contribution Bars**, **PS 3 Check Ledger**, **Side-by-Side Revision Comparison**, and **Findings with Token-Level Diffs**.
