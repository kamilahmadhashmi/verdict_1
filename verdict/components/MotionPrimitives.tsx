"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import NumberFlow from "@number-flow/react";
import { ArrowUpRight, Check } from "lucide-react";
import { MOTION_EASE, MOTION_SPRING, prefersReducedMotion } from "@/lib/motion";

/**
 * 1. 3D Tilt + 27. Gradient-free spotlight tracking surface
 */
export function TiltSurface({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = prefersReducedMotion();
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(mouseY, [0, 1], [3, -3]), MOTION_SPRING.snappy);
  const rotateY = useSpring(useTransform(mouseX, [0, 1], [-3, 3]), MOTION_SPRING.snappy);

  return (
    <motion.div
      ref={ref}
      onMouseMove={(e) => {
        if (reduced || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        mouseX.set((e.clientX - rect.left) / rect.width);
        mouseY.set((e.clientY - rect.top) / rect.height);
      }}
      onMouseLeave={() => {
        mouseX.set(0.5);
        mouseY.set(0.5);
      }}
      style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 900 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * 2 & 40. Number Pop-In & Animated Numerical Odometer (`@number-flow/react`)
 */
export function NumberOdometer({
  value,
  className = "",
}: {
  value: number;
  className?: string;
}) {
  return (
    <NumberFlow
      value={value}
      className={`tabular-nums ${className}`}
      transformTiming={{ duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}
    />
  );
}

/**
 * 3 & 43. Morphing Button with Text State Swap & Tactile Press
 */
export function TactileButton({
  children,
  stateKey,
  onClick,
  disabled,
  className = "",
  type = "button",
}: {
  children: React.ReactNode;
  stateKey?: string;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const reduced = prefersReducedMotion();
  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileHover={reduced || disabled ? undefined : { scale: 1.02 }}
      whileTap={reduced || disabled ? undefined : { scale: 0.96 }}
      transition={MOTION_SPRING.snappy}
      className={className}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={stateKey ?? "default"}
          initial={reduced ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: MOTION_EASE.swissOut }}
          className="inline-flex items-center gap-1.5"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

/**
 * 7 & 35. Animated SVG Success Checkmark
 */
export function SuccessCheckSvg({ className = "w-4 h-4 text-ok-ink" }: { className?: string }) {
  const reduced = prefersReducedMotion();
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <motion.path
        d="M5 13l4 4L19 7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, ease: MOTION_EASE.swissOut }}
      />
    </svg>
  );
}

/**
 * 19. Learn More / Action Link Hover
 */
export function ActionHoverLink({
  label,
  onClick,
  className = "",
}: {
  label: string;
  onClick: () => void;
  className?: string;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`group inline-flex items-center gap-1 text-xs font-medium text-accent ${className}`}
    >
      <span className="relative">
        {label}
        <span
          className={`absolute left-0 right-0 -bottom-0.5 h-px bg-accent transition-transform origin-left duration-200 ${
            hovered ? "scale-x-100" : "scale-x-0"
          }`}
          aria-hidden="true"
        />
      </span>
      <ArrowUpRight
        className={`w-3.5 h-3.5 transition-transform duration-200 ${
          hovered ? "translate-x-0.5 -translate-y-0.5" : ""
        }`}
        aria-hidden="true"
      />
    </button>
  );
}

/**
 * 20. Animated Checkbox with SVG Check Draw
 */
export function AnimatedCheckbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  const reduced = prefersReducedMotion();
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 text-xs text-ink-secondary hover:text-ink transition-colors"
    >
      <span
        className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
          checked
            ? "bg-accent border-accent text-ink"
            : "bg-surface-subtle border-hairline-strong"
        }`}
      >
        <AnimatePresence initial={false}>
          {checked && (
            <motion.span
              initial={reduced ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reduced ? undefined : { scale: 0.5, opacity: 0 }}
              transition={MOTION_SPRING.snappy}
            >
              <Check className="w-3 h-3" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span>{label}</span>
    </button>
  );
}
