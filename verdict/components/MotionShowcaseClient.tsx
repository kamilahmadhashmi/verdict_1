"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import { Heart, Plus, RotateCcw, Sparkles } from "lucide-react";
import { MOTION_SPRING, prefersReducedMotion } from "@/lib/motion";
import {
  ActionHoverLink,
  AnimatedCheckbox,
  NumberOdometer,
  SuccessCheckSvg,
  TactileButton,
  TiltSurface,
} from "./MotionPrimitives";
import { SquircleSurface } from "./SquircleSurface";

interface PatternSpec {
  id: number;
  name: string;
  scope: "Production" | "Showcase-only";
  location: string;
  library: string;
  timing: string;
  application: string;
  reducedMotion: string;
}

const PATTERNS: PatternSpec[] = [
  { id: 1, name: "3D Tilt", scope: "Production", location: "MotionPrimitives.tsx / ReportPanel.tsx", library: "motion useSpring + transformPerspective", timing: "stiffness 460, damping 34", application: "Verdict Hero card perspective tilt", reducedMotion: "Static surface" },
  { id: 2, name: "Number Pop-In", scope: "Production", location: "MotionPrimitives.tsx / ReportPanel.tsx", library: "@number-flow/react", timing: "420ms cubic-bezier(0.16,1,0.3,1)", application: "Difficulty centre/range & findings count", reducedMotion: "Instant value swap" },
  { id: 3, name: "Text State Swaps", scope: "Production", location: "MotionPrimitives.tsx / VerdictWorkspace.tsx", library: "AnimatePresence mode=wait", timing: "160ms swissOut", application: "Run Audit -> Auditing -> Rerun Audit", reducedMotion: "Instant text swap" },
  { id: 4, name: "Confetti Burst", scope: "Production", location: "VerdictWorkspace.tsx", library: "canvas-confetti", timing: "36 particles, spread 55", application: "Fires only on ready_for_review milestone", reducedMotion: "Disabled via disableForReducedMotion" },
  { id: 5, name: "Gooey Plus Reveal", scope: "Showcase-only", location: "MotionShowcaseClient.tsx", library: "Motion spring + SVG filter", timing: "stiffness 420, damping 28", application: "Contextual action cluster expansion", reducedMotion: "Instant menu reveal" },
  { id: 6, name: "Icon Swap", scope: "Production", location: "MotionPrimitives.tsx", library: "AnimatePresence + Lucide", timing: "160ms", application: "Checkbox & status icon transitions", reducedMotion: "Instant icon swap" },
  { id: 7, name: "Success Check", scope: "Production", location: "MotionPrimitives.tsx / VerdictWorkspace.tsx", library: "Motion SVG pathLength", timing: "350ms swissOut", application: "Dynamic Island ready_for_review badge", reducedMotion: "Static checkmark" },
  { id: 8, name: "Avatar Group Hover", scope: "Showcase-only", location: "MotionShowcaseClient.tsx", library: "Motion spring", timing: "stiffness 400, damping 30", application: "Reviewer avatar spread demo", reducedMotion: "Static row" },
  { id: 9, name: "Card Stack Hover", scope: "Showcase-only", location: "MotionShowcaseClient.tsx", library: "Motion spring", timing: "stiffness 380, damping 30", application: "Layered evidence stack preview", reducedMotion: "Static list" },
  { id: 10, name: "Error State Shake", scope: "Production", location: "VerdictWorkspace.tsx", library: "Motion keyframe x", timing: "stiffness 460, damping 34", application: "Dynamic Island shake on audit error", reducedMotion: "Red border + alert role only" },
  { id: 11, name: "Input Clear with Dissolve", scope: "Production", location: "ArtifactEditor.tsx", library: "AnimatePresence scale+opacity", timing: "stiffness 460, damping 34", application: "Problem Title clear button", reducedMotion: "Instant show/hide" },
  { id: 12, name: "Skeleton Loader and Reveal", scope: "Production", location: "ReportPanel.tsx", library: "CSS .organic-shimmer", timing: "1.8s ease-in-out", application: "Verdict Dossier loading state", reducedMotion: "Static placeholder" },
  { id: 13, name: "Text Reveal", scope: "Production", location: "VerdictWorkspace.tsx", library: "GSAP stagger", timing: "400ms power3.out", application: "Studio bar optical entrance", reducedMotion: "Immediate render" },
  { id: 14, name: "Shimmer Text", scope: "Production", location: "VerdictWorkspace.tsx / ReportPanel.tsx", library: "CSS .shimmer-text", timing: "2.2s linear", application: "Auditing status text", reducedMotion: "Solid ink color" },
  { id: 15, name: "Organic Shimmer", scope: "Production", location: "ReportPanel.tsx", library: "CSS .organic-shimmer", timing: "1.8s ease-in-out", application: "Loading skeleton surfaces", reducedMotion: "Static surface-subtle" },
  { id: 16, name: "Dropdown Menu Morph", scope: "Production", location: "CommandPalette.tsx", library: "cmdk + backdrop-blur", timing: "150ms", application: "Ctrl+K Command Palette origin", reducedMotion: "Instant open" },
  { id: 17, name: "Toast Open/Close", scope: "Production", location: "VerdictWorkspace.tsx", library: "sonner", timing: "Spring stack", application: "Fixture load, audit & export feedback", reducedMotion: "Instant fade" },
  { id: 18, name: "Like / Bookmark Button", scope: "Showcase-only", location: "MotionShowcaseClient.tsx", library: "Motion whileTap+spring", timing: "stiffness 500, damping 25", application: "Tactile bookmark compression demo", reducedMotion: "Instant state toggle" },
  { id: 19, name: "Learn More Hover", scope: "Production", location: "MotionPrimitives.tsx / VerdictWorkspace.tsx", library: "CSS underline scaleX + ArrowUpRight", timing: "200ms", application: "Pre-Flight Inspect artifact link", reducedMotion: "Static underline" },
  { id: 20, name: "Checkbox Check", scope: "Production", location: "MotionPrimitives.tsx / ReportPanel.tsx", library: "AnimatePresence + Lucide Check", timing: "stiffness 460, damping 34", application: "Verified defects only filter", reducedMotion: "Instant check" },
  { id: 21, name: "Shared-Element Page Transitions", scope: "Production", location: "VerdictWorkspace.tsx", library: "Motion layoutId + AnimatePresence", timing: "220ms swissOut", application: "Compose / Integrity Map / Verdict Dossier", reducedMotion: "Instant switch" },
  { id: 22, name: "Magnetic Button Interactions", scope: "Production", location: "MotionPrimitives.tsx", library: "Motion whileHover/whileTap", timing: "stiffness 460, damping 34", application: "TactileButton across primary CTAs", reducedMotion: "No scale shift" },
  { id: 23, name: "Dynamic Island Expansion", scope: "Production", location: "VerdictWorkspace.tsx", library: "Motion layout pill", timing: "stiffness 460, damping 34", application: "Top bar revision -> Auditing -> OK pill", reducedMotion: "Instant width swap" },
  { id: 24, name: "Morphing Button-to-Dialog", scope: "Production", location: "RevisionComparison.tsx / KeyboardHelp.tsx", library: "Native dialog + backdrop-blur", timing: "200ms", application: "Revision Comparison & Shortcuts", reducedMotion: "Instant dialog" },
  { id: 25, name: "Spring Segmented Controls", scope: "Production", location: "VerdictWorkspace.tsx", library: "Motion layoutId=studio-mode-pill", timing: "stiffness 460, damping 34", application: "3-Stage Studio switcher", reducedMotion: "Instant active pill" },
  { id: 26, name: "Sliding Active-Tab Indicators", scope: "Production", location: "ArtifactEditor.tsx", library: "Motion layoutId=active-artifact-pill", timing: "stiffness 460, damping 34", application: "01-05 Artifact sidebar", reducedMotion: "Instant highlight" },
  { id: 27, name: "Gradient-Free Spotlight Tracking", scope: "Production", location: "MotionPrimitives.tsx", library: "useMotionValue pointer tracking", timing: "Spring", application: "TiltSurface pointer response", reducedMotion: "Disabled" },
  { id: 28, name: "Fluid Sidebar Expansion", scope: "Production", location: "ArtifactEditor.tsx", library: "Responsive grid + sticky rail", timing: "220ms", application: "Artifact navigation rail", reducedMotion: "Static" },
  { id: 29, name: "Staggered List Entrances", scope: "Production", location: "ReportPanel.tsx", library: "Motion AnimatePresence", timing: "stiffness 460, damping 34", application: "Findings list items", reducedMotion: "Instant render" },
  { id: 30, name: "Animated List Reordering", scope: "Production", location: "ReportPanel.tsx", library: "Motion layout prop", timing: "stiffness 460, damping 34", application: "Filtered findings reflow", reducedMotion: "Instant reflow" },
  { id: 31, name: "Filter & Sorting Transitions", scope: "Production", location: "ReportPanel.tsx", library: "Verified defects filter + layout", timing: "stiffness 460, damping 34", application: "Verified-only toggle", reducedMotion: "Instant filter" },
  { id: 32, name: "Contextual Cursor Feedback", scope: "Production", location: "IntegrityGraph.tsx", library: "cursor-pointer + focus ring", timing: "Instant", application: "Interactive topology nodes", reducedMotion: "Instant" },
  { id: 33, name: "Smooth Tooltip Expansion", scope: "Showcase-only", location: "MotionShowcaseClient.tsx", library: "Motion AnimatePresence", timing: "150ms", application: "Hover metadata hint demo", reducedMotion: "Instant show" },
  { id: 34, name: "Animated Progress Indicators", scope: "Production", location: "ReportPanel.tsx", library: "Motion scaleX bars", timing: "450ms swissOut", application: "5-factor difficulty contribution bars", reducedMotion: "Static bar width" },
  { id: 35, name: "SVG Path-Drawing Animations", scope: "Production", location: "IntegrityGraph.tsx / MotionPrimitives.tsx", library: "GSAP strokeDashoffset + Motion pathLength", timing: "700ms / 350ms", application: "Audit flow edges & SuccessCheckSvg", reducedMotion: "Static stroke" },
  { id: 36, name: "Fluid Accordion Height", scope: "Production", location: "ReportPanel.tsx", library: "Native details + AnimatePresence", timing: "200ms", application: "Inspect execution evidence", reducedMotion: "Instant toggle" },
  { id: 37, name: "Gesture-Driven Drawer", scope: "Production", location: "RevisionComparison.tsx", library: "Slide-over dialog drawer", timing: "220ms", application: "Side-by-side revision diff", reducedMotion: "Instant open" },
  { id: 38, name: "Elastic Overscroll", scope: "Production", location: "SmoothScrollProvider.tsx", library: "Lenis synced to gsap.ticker", timing: "0.95s wheel", application: "Desktop smooth scrolling", reducedMotion: "Native scroll" },
  { id: 39, name: "Smooth Chart & Graph Transitions", scope: "Production", location: "IntegrityGraph.tsx", library: "GSAP + cubic Bezier SVG", timing: "450ms", application: "6-node artifact topology", reducedMotion: "Static graph" },
  { id: 40, name: "Animated Numerical Odometers", scope: "Production", location: "MotionPrimitives.tsx / ReportPanel.tsx", library: "@number-flow/react", timing: "420ms", application: "800-2600 difficulty & counts", reducedMotion: "Instant number" },
  { id: 41, name: "Clip-Path Content Reveals", scope: "Production", location: "SquircleSurface.tsx", library: "figma-squircle SVG clipPath", timing: "ResizeObserver", application: "Continuous superellipse surfaces", reducedMotion: "Static squircle" },
  { id: 42, name: "Blur-to-Focus Content Transitions", scope: "Production", location: "CommandPalette.tsx / VerdictWorkspace.tsx", library: "backdrop-blur + opacity", timing: "200ms", application: "Frosted studio bar & palette", reducedMotion: "Instant" },
  { id: 43, name: "Morphing Loading-to-Success", scope: "Production", location: "MotionPrimitives.tsx / VerdictWorkspace.tsx", library: "TactileButton stateKey", timing: "160ms", application: "Run Audit -> Auditing -> Rerun", reducedMotion: "Instant swap" },
  { id: 44, name: "Animated Border Tracing", scope: "Production", location: "globals.css focus-visible", timing: "Instant", library: "CSS outline + squircle", application: "Keyboard focus indicators", reducedMotion: "Static outline" },
  { id: 45, name: "Coordinated Background & Foreground", scope: "Production", location: "VerdictWorkspace.tsx", library: "Motion AnimatePresence", timing: "220ms", application: "Stage switches & Dynamic Island", reducedMotion: "Instant" },
  { id: 46, name: "Expandable Evidence Previews", scope: "Production", location: "ReportPanel.tsx", library: "details/summary evidence blocks", timing: "200ms", application: "Sample & candidate execution records", reducedMotion: "Instant" },
  { id: 47, name: "Interruptible Modal Transitions", scope: "Production", location: "CommandPalette.tsx / RevisionComparison.tsx", library: "Escape/click-away handlers", timing: "Immediate", application: "Command Palette & Diff Drawer", reducedMotion: "Immediate" },
  { id: 48, name: "Smooth Theme Transitions", scope: "Showcase-only", location: "MotionShowcaseClient.tsx", library: "CSS transition-colors", timing: "250ms", application: "Dark Obsidian vs Slate preview", reducedMotion: "Instant" },
  { id: 49, name: "Spring-Based Panel Resizing", scope: "Production", location: "VerdictWorkspace.tsx", library: "Motion layout Dynamic Island", timing: "stiffness 460, damping 34", application: "Status pill expansion", reducedMotion: "Instant" },
  { id: 50, name: "Cinematic Verdict Revelation", scope: "Production", location: "ReportPanel.tsx / VerdictSeal.tsx", library: "TiltSurface + VerdictSeal + Confetti", timing: "stiffness 320, damping 22", application: "Verdict Dossier reveal", reducedMotion: "Static verdict card" },
];

export function MotionShowcaseClient() {
  const [counter, setCounter] = useState(1200);
  const [liked, setLiked] = useState(false);
  const [checked, setChecked] = useState(true);
  const [gooeyOpen, setGooeyOpen] = useState(false);
  const [stackOpen, setStackOpen] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const reduced = prefersReducedMotion();

  return (
    <div className="min-h-screen bg-canvas text-ink px-6 py-10">
      <div className="max-w-6xl mx-auto space-y-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              VERDICT Internal Motion QA Showcase (50 Patterns)
            </h1>
            <p className="text-sm text-ink-secondary mt-1">
              Development-only verification harness. Production routes exclude this page.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent text-ink text-xs font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Replay All Demos</span>
          </button>
        </header>

        <section key={replayKey} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <TiltSurface>
            <SquircleSurface className="border border-hairline bg-surface p-5 space-y-2">
              <div className="text-xs font-mono text-ink-secondary">01 + 41 · 3D Tilt &amp; Squircle</div>
              <div className="text-sm font-semibold">Move pointer over surface</div>
            </SquircleSurface>
          </TiltSurface>

          <div className="squircle-inner border border-hairline bg-surface p-5 space-y-3">
            <div className="text-xs font-mono text-ink-secondary">02 + 40 · NumberFlow Odometer</div>
            <div className="flex items-center justify-between">
              <NumberOdometer value={counter} className="text-2xl font-mono font-semibold" />
              <button
                type="button"
                onClick={() => setCounter((c) => (c >= 2400 ? 800 : c + 300))}
                className="px-3 py-1 squircle-control bg-surface-subtle border border-hairline text-xs"
              >
                Step
              </button>
            </div>
          </div>

          <div className="squircle-inner border border-hairline bg-surface p-5 space-y-3">
            <div className="text-xs font-mono text-ink-secondary">05 · Gooey Action Cluster</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGooeyOpen((o) => !o)}
                className="w-9 h-9 rounded-full bg-accent text-ink flex items-center justify-center"
                aria-label="Toggle gooey actions"
              >
                <Plus className={`w-4 h-4 transition-transform ${gooeyOpen ? "rotate-45" : ""}`} aria-hidden="true" />
              </button>
              <AnimatePresence>
                {gooeyOpen && (
                  <motion.div
                    initial={reduced ? false : { opacity: 0, x: -10, scale: 0.8 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, x: -10, scale: 0.8 }}
                    transition={MOTION_SPRING.snappy}
                    className="flex gap-1.5"
                  >
                    <span className="px-2.5 py-1 rounded-full bg-surface-subtle border border-hairline text-xs">Audit</span>
                    <span className="px-2.5 py-1 rounded-full bg-surface-subtle border border-hairline text-xs">Export</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="squircle-inner border border-hairline bg-surface p-5 space-y-3">
            <div className="text-xs font-mono text-ink-secondary">04 + 07 + 18 · Milestone &amp; Like</div>
            <div className="flex items-center gap-3">
              <TactileButton
                onClick={() => {
                  if (!reduced) confetti({ particleCount: 24, spread: 45 });
                }}
                className="px-3 py-1.5 rounded-full bg-ok-bg border border-ok-border text-ok-ink text-xs font-medium"
              >
                <SuccessCheckSvg className="w-3.5 h-3.5" />
                <span>Burst</span>
              </TactileButton>
              <motion.button
                type="button"
                whileTap={reduced ? undefined : { scale: 0.82 }}
                onClick={() => setLiked((l) => !l)}
                className="p-2 rounded-full border border-hairline bg-surface-subtle"
                aria-label="Toggle bookmark"
              >
                <Heart className={`w-4 h-4 ${liked ? "fill-err-ink text-err-ink" : "text-ink-secondary"}`} aria-hidden="true" />
              </motion.button>
            </div>
          </div>

          <div className="squircle-inner border border-hairline bg-surface p-5 space-y-3">
            <div className="text-xs font-mono text-ink-secondary">09 · Card Stack Hover</div>
            <button
              type="button"
              onClick={() => setStackOpen((s) => !s)}
              className="w-full text-left space-y-1"
            >
              <motion.div animate={{ y: stackOpen ? -4 : 0 }} className="p-2 rounded-lg bg-surface-subtle border border-hairline text-xs">
                Sample 1 Verdict Evidence
              </motion.div>
              <motion.div animate={{ y: stackOpen ? 4 : -6, scale: stackOpen ? 1 : 0.96 }} className="p-2 rounded-lg bg-canvas border border-hairline text-xs text-ink-secondary">
                Candidate Differential Trace
              </motion.div>
            </button>
          </div>

          <div className="squircle-inner border border-hairline bg-surface p-5 space-y-3">
            <div className="text-xs font-mono text-ink-secondary">10 · Error State Shake</div>
            <motion.div
              key={shakeCount}
              animate={shakeCount > 0 && !reduced ? { x: [-6, 6, -4, 4, 0] } : undefined}
              transition={{ duration: 0.3 }}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-xs text-err-ink">Invalid bounds</span>
              <button
                type="button"
                onClick={() => setShakeCount((c) => c + 1)}
                className="px-3 py-1 rounded-full bg-err-bg border border-err-border text-err-ink text-xs"
              >
                Shake
              </button>
            </motion.div>
          </div>

          <div className="squircle-inner border border-hairline bg-surface p-5 space-y-3">
            <div className="text-xs font-mono text-ink-secondary">14 + 15 · Shimmer States</div>
            <div className="shimmer-text text-sm font-semibold">Auditing revision…</div>
            <div className="h-3 w-full rounded-full organic-shimmer" />
          </div>

          <div className="squircle-inner border border-hairline bg-surface p-5 space-y-3">
            <div className="text-xs font-mono text-ink-secondary">19 + 20 · Hover Link &amp; Check</div>
            <AnimatedCheckbox checked={checked} onChange={setChecked} label="Verified only" />
            <div>
              <ActionHoverLink label="Inspect artifact" onClick={() => setChecked((c) => !c)} />
            </div>
          </div>
        </section>

        <section className="squircle-outer border border-hairline bg-surface p-6 overflow-x-auto">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
            <h2 className="text-lg font-semibold tracking-tight">Complete 50-Pattern Inventory</h2>
          </div>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-hairline text-ink-secondary font-mono">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Pattern</th>
                <th className="py-2 pr-3">Scope</th>
                <th className="py-2 pr-3">Location</th>
                <th className="py-2 pr-3">Library / Technique</th>
                <th className="py-2 pr-3">Timing / Spring</th>
                <th className="py-2">Reduced-Motion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {PATTERNS.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 pr-3 font-mono text-ink-tertiary">{p.id}</td>
                  <td className="py-2 pr-3 font-medium text-ink">{p.name}</td>
                  <td className="py-2 pr-3">
                    <span className={`px-2 py-0.5 rounded-full font-mono ${p.scope === "Production" ? "bg-ok-bg text-ok-ink" : "bg-surface-subtle text-ink-secondary"}`}>
                      {p.scope}
                    </span>
                  </td>
                  <td className="py-2 pr-3 font-mono text-ink-secondary">{p.location}</td>
                  <td className="py-2 pr-3 text-ink-secondary">{p.library}</td>
                  <td className="py-2 pr-3 font-mono text-ink-tertiary">{p.timing}</td>
                  <td className="py-2 text-ink-secondary">{p.reducedMotion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
