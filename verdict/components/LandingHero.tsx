"use client";

import React, { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ArrowRight } from "lucide-react";
import { MOTION_EASE, prefersReducedMotion } from "@/lib/motion";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { TactileButton } from "./MotionPrimitives";

const VerdictPrism3D = dynamic(
  () => import("./VerdictPrism3D").then((m) => m.VerdictPrism3D),
  { ssr: false }
);

interface LandingHeroProps {
  onLaunch: () => void;
  launching: boolean;
}

export function LandingHero({ onLaunch, launching }: LandingHeroProps) {
  const rootRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: MOTION_EASE.gsapOut,
        clearProps: "transform,opacity",
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={rootRef}
      aria-label="VERDICT Arrival"
      className="relative min-h-dvh flex flex-col justify-between bg-canvas text-ink overflow-hidden px-6 sm:px-10 lg:px-16 py-8"
    >
      <header className="hero-stagger flex items-center justify-between max-w-7xl w-full mx-auto">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-xl font-bold tracking-tight text-ink">VERDICT</span>
          <span className="font-mono text-xs text-ink-tertiary">HOLOCRON 2026 PS 3</span>
        </div>
        <div className="flex items-center gap-4">
          <GoogleAuthButton />
          <button
            type="button"
            onClick={onLaunch}
            className="text-xs font-mono text-ink-secondary hover:text-ink transition-colors"
          >
            Skip to studio
          </button>
        </div>
      </header>

      <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8 items-center my-auto py-8">
        <div className="space-y-7 max-w-2xl">
          <h1 className="hero-stagger font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold tracking-[-0.035em] leading-[1.02] text-ink">
            Find the flaws{" "}
            <span className="font-serif-editorial italic font-normal text-accent">
              before
            </span>{" "}
            the contestants do.
          </h1>

          <p className="hero-stagger text-base sm:text-lg text-ink-secondary leading-relaxed max-w-xl">
            VERDICT audits competitive programming problems across statement semantics, constraints, editorials, isolated Judge0 sample runs, and differential test suites in one revision-bound instrument.
          </p>

          <div className="hero-stagger flex flex-wrap items-center gap-4 pt-2">
            <TactileButton
              onClick={onLaunch}
              stateKey={launching ? "launching" : "launch"}
              className="px-7 py-3.5 rounded-full bg-accent text-canvas font-display text-sm font-semibold tracking-tight hover:bg-accent-hover transition-colors"
            >
              <span>{launching ? "Entering Studio…" : "Launch Studio"}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </TactileButton>

            <span className="text-xs font-mono text-ink-tertiary">
              Python 3, Judge0 CE, Gemini Structured Audit
            </span>
          </div>
        </div>

        <div className="hero-stagger relative h-[360px] sm:h-[480px] lg:h-[540px] w-full">
          <VerdictPrism3D launching={launching} />
        </div>
      </div>

      <footer className="hero-stagger max-w-7xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-5 text-xs font-mono text-ink-tertiary">
        <span>Deterministic provenance separated from model concerns</span>
        <span>Press Enter or Launch Studio to begin</span>
      </footer>
    </section>
  );
}
