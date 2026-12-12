import { useSyncExternalStore } from "react";

/**
 * Unified Motion Design Language for VERDICT.
 * Strict separation of concerns:
 * - GSAP: Master entrance choreography, SVG stroke-draw, and ScrollTrigger sequences.
 * - Lenis: Smooth scroll interpolation synced with GSAP ticker (bypassed on reduced-motion).
 * - Motion (`motion/react`): Spring layout transitions (`layoutId`), interruptible micro-interactions, and AnimatePresence.
 * Never animate the same CSS property on the same element with both GSAP and Motion.
 */

export const MOTION_DURATION = {
  instant: 0.12,
  fast: 0.22,
  normal: 0.38,
  slow: 0.65,
  choreography: 0.85,
} as const;

export const MOTION_EASE = {
  swissOut: [0.16, 1, 0.3, 1] as const,
  gsapOut: "power3.out",
  gsapInOut: "power2.inOut",
} as const;

export const MOTION_SPRING = {
  snappy: { type: "spring" as const, stiffness: 460, damping: 34, mass: 0.8 },
  stamp: { type: "spring" as const, stiffness: 320, damping: 22, mass: 0.9 },
  drawer: { type: "spring" as const, stiffness: 340, damping: 32 },
};

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => true);
}
