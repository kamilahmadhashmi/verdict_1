# VERDICT Motion System (`MOTION_SYSTEM.md`)

**Stack**: `gsap@3.15.1` + `lenis@1.3.30` + `motion@15.0.2` (`motion/react`)  
**Tokens**: `lib/motion.ts`

---

## 1. Separation of Concerns

| Engine | Responsibility | Target Components |
|---|---|---|
| **GSAP** | Initial studio entrance choreography (`clearProps`), SVG `stroke-dashoffset` telemetry flow | `VerdictWorkspace.tsx`, `IntegrityGraph.tsx` |
| **Lenis** | Smooth wheel scroll interpolation synced to `gsap.ticker` (bypassed on coarse touch & reduced motion) | `SmoothScrollProvider.tsx` |
| **Motion (`motion/react`)** | Segmented mode switcher `layoutId`, stage cross-transitions (`AnimatePresence`), spring `VerdictSeal`, animated difficulty bars | `VerdictWorkspace.tsx`, `ArtifactEditor.tsx`, `ReportPanel.tsx`, `VerdictSeal.tsx` |

Never animate the same CSS property on the same DOM element with both GSAP and Motion.

---

## 2. Signature Motion Experiences

1. **Frosted Studio Bar & Segmented Mode Switcher (`layoutId="studio-mode-pill"`)**: Spring-driven (`stiffness: 460, damping: 34`) Apple-style segmented control switching cleanly between `Compose`, `Integrity Map`, and `Verdict Dossier`.
2. **Stage Cross-Transition (`AnimatePresence mode="wait"`)**: Crisp `opacity + translateY(6px)` transitions between studio stages with `0.22s` Apple ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`).
3. **Interactive Causal Topology (`IntegrityGraph.tsx`)**: Smooth cubic-Bezier curves connecting the 6 artifacts with GSAP-animated data-flow dashes during audit and click-to-jump navigation.
4. **Tactile Verdict Seal (`VerdictSeal.tsx`)**: Geometric SVG seal stamping into place with `MOTION_SPRING.stamp` when an audit completes.
5. **Progressive Difficulty Contribution Bars (`ReportPanel.tsx`)**: Compositor-only `scaleX` bars animating from `0` to `score / 100`.
6. **Command Palette (`Cmd+K`) & Crisp Sonner Toasts**: Instant keyboard command surface and subtle confirmation feedback.

All motion respects `prefers-reduced-motion: reduce`.
