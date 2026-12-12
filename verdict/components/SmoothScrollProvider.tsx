"use client";

import { useEffect } from "react";
import gsap from "gsap";
import Lenis from "lenis";

export function SmoothScrollProvider() {
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    let lenis: Lenis | null = null;
    const onTick = (time: number) => lenis?.raf(time * 1000);
    function reconcile() {
      const enabled = !reducedMotion.matches && !coarsePointer.matches && !document.hidden;
      if (!enabled && lenis) {
        gsap.ticker.remove(onTick);
        lenis.destroy();
        lenis = null;
      } else if (enabled && !lenis) {
        lenis = new Lenis({
          duration: 0.95,
          smoothWheel: true,
          prevent: (node) => node.tagName === "TEXTAREA" || node.tagName === "PRE" || node.tagName === "DIALOG",
        });
        gsap.ticker.add(onTick);
      }
    }
    reconcile();
    reducedMotion.addEventListener("change", reconcile);
    coarsePointer.addEventListener("change", reconcile);
    document.addEventListener("visibilitychange", reconcile);

    return () => {
      gsap.ticker.remove(onTick);
      lenis?.destroy();
      reducedMotion.removeEventListener("change", reconcile);
      coarsePointer.removeEventListener("change", reconcile);
      document.removeEventListener("visibilitychange", reconcile);
    };
  }, []);

  return null;
}
