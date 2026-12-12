# VERDICT Continuous Geometry System (`GEOMETRY_SYSTEM.md`)

## 1. Nested Continuous Squircle Hierarchy

VERDICT eliminates sharp rectangular boxes in favor of nested continuous superellipse surfaces (`figma-squircle` SVG `clipPath` + CSS `corner-shape: squircle`):

| Tier | Token | Value | Application |
|---|---|---|---|
| **Outer Container** | `--radius-outer` | `24px` | Primary authoring sheet (`ArtifactEditor`), `VerdictHero`, `ReportPanel` sections (`SquircleSurface` with `cornerSmoothing: 0.8`) |
| **Inner Surface** | `--radius-inner` | `16px` | Nested sample/test blocks, revision diff summaries, skeleton placeholders (maintaining `outer - padding = inner` optical nesting) |
| **Control / Input** | `--radius-control` | `12px` | Text inputs, textareas, export buttons, sidebar pills |
| **Capsule / CTA** | `rounded-full` | `9999px` | Top studio mode switcher, Dynamic Island status pill, primary `Run Audit` / `Launch Studio` CTAs |

## 2. 3D Sculptural Geometry (`VerdictPrism3D.tsx`)

- **Core**: Smoked-glass octahedral prism (`OctahedronGeometry(1.15, 0)`) with `MeshPhysicalMaterial` (`transmission: 0.55`, `clearcoat: 1`) + copper wireframe cage (`#d97736`).
- **Orbital Facets**: Six machined-titanium plates (`boxGeometry(0.42, 0.68, 0.06)`) representing Statement, Constraints, Reference, Samples, Editorial, and Candidate, suspended within dual concentric calibration rings (`TorusGeometry`).
