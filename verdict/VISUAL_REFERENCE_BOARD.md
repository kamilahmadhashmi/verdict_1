# VERDICT Visual Reference Board (`VISUAL_REFERENCE_BOARD.md`)

**Captured**: 2026-12-12 | **Viewport**: `1440×900` (Playwright Chromium) | **Screenshots**: `design-reference/references/` (`26` captured) and `design-reference/before/` (`5` captured)

---

## 1. Inspected Live References

| # | Source | File | Key Visual & Interaction Observations |
|---|---|---|---|
| 01 | `https://www.apple.com/` | `ref-01-apple.png` | Porcelain `#FFFFFF` / `#F5F5F7` canvas, `#1D1D1F` tight-tracked sans headline, `#0071E3` primary pill CTA + hairline secondary CTA, generous negative space. |
| 02 | `https://www.apple.com/macbook-pro/` | `ref-02-apple-mbp.png` | High-contrast hardware studio lighting, restrained specification hierarchy. |
| 03 | `https://www.apple.com/apple-vision-pro/` | `ref-03-apple-vision.png` | Translucent glass chrome, spatial depth, optical alignment. |
| 04 | `https://www.apple.com/os/macos/` | `ref-04-apple-macos.png` | Segmented pill navigation (`Overview / iOS / macOS / iPadOS`), crisp frosted window surfaces, clean sidebar + spacious main canvas. |
| 05 | `https://linear.app/` | `ref-05-linear.png` | **Key workspace inspiration**: slim left navigation rail, clean top breadcrumb, segmented view pills (`Overview / Activity / Signals / Issues`), and slide-over inspector drawer instead of cramped 2-column form boxes. |
| 06 | `https://www.raycast.com/` | `ref-06-raycast.png` | Floating translucent top bar, keyboard-first `Cmd+K` ergonomics, disciplined typography. |
| 07 | `https://vercel.com/` | `ref-07-vercel.png` | Hairline 1px grid precision, monochrome contrast with surgical accent color. |
| 08 | `https://stripe.com/in` | `ref-08-stripe.png` | Clean white surface, expressive multi-line typographic hierarchy, crisp 1px structural lines. |
| 09 | `https://resend.com/` | `ref-09-resend.png` | Developer-grade restraint, crisp monospace code presentation. |
| 10 | `https://www.figma.com/` | `ref-10-figma.png` | Interactive canvas-first spatial layout, clear tool-mode switching. |
| 11 | `https://www.attio.com/` | `ref-11-attio.png` | Crisp light-mode data workspace, structured table/property density without clutter. |
| 12 | `https://nothing.tech/` | `ref-12-nothing.png` | Industrial hardware precision, dot-matrix/monospace telemetry accents. |
| 13 | `https://lusion.co/` | `ref-13-lusion.png` | Intentional entrance choreography and custom interactive cursor/stage polish. |
| 14 | `https://locomotive.ca/` | `ref-14-locomotive.png` | **Blocked**: Cloudflare `403` challenge (`Just a moment...`). |
| 15 | `https://minimal.gallery/` | `ref-15-minimal-gallery.png` | Editorial restraint, generous margins, zero decorative chrome. |
| 16 | `https://godly.website/` | *(timeout)* | Redirected to `recent.design/?ref=godly` and timed out waiting for webfont load. |
| 17 | `https://www.awwwards.com/` | `ref-17-awwwards.png` | Bold display scale paired with structured metadata strips. |
| 18–20 | Apple `macbook-air`, `iphone`, `ipad-pro` | `ref-18`..`ref-20` | Consistent `#F5F5F7` / `#FFFFFF` porcelain rhythm, crisp `12px–20px` radii on hardware frames, zero border clutter. |
| 21 | `https://developer.apple.com/design/human-interface-guidelines/` | `ref-21-apple-hig.png` | HIG clarity: clear semantic hierarchy, 44px touch targets, legible tabular data. |
| 22–27 | `railway.com`, `arc.net`, `tympanus.net/codrops/`, `land-book.com`, `a1.gallery`, `framer.com/community/gallery/` | `ref-22`..`ref-27` | Modern studio spacing, focused single-task stages, and restrained motion cues. |

---

## 2. Five Creative Directions Evaluated

- **Direction A — Apple-Inspired Porcelain Studio (SELECTED)**:
  - `#F5F5F7` studio canvas + `#FFFFFF` elevated sheets + translucent frosted top navigation (`backdrop-filter: saturate(180%) blur(20px)`) + `#1D1D1F` primary ink + `#0071E3` precision action accent.
  - Replaces the static 2-column form dashboard (`before-1440.png`) with an **Apple/Linear-inspired 3-Stage Studio** (`Compose` | `Topology & Diff` | `Verdict Dossier`) plus a persistent slim left artifact rail and slide-over Referee Inspector!
- **Direction B — Titanium & Graphite Industrial Precision**: Dark `#0C0C0D` / `#242426` hardware look. *Rejected*: risks looking like a generic dark-mode AI dashboard.
- **Direction C — Swiss Editorial Intelligence**: Warm paper `#F6F3EC` + serif masthead (the previous `before-1440.png` build). *Rejected*: user found it flat and indistinguishable from a styled HTML form.
- **Direction D — Futuristic Scientific Instrument**: Oscilloscope dark grid. *Rejected*: excessive visual noise for reading 20,000-char problem statements.
- **Direction E — Raw Monochrome Brutalism**: High-contrast 1px black/white. *Rejected*: lacks the refined tactile warmth and depth of Apple/Linear software.
