"use client";

import React from "react";
import { motion } from "motion/react";
import type { AuditReport } from "@/lib/contracts";
import { MOTION_SPRING, prefersReducedMotion } from "@/lib/motion";

interface VerdictSealProps {
  readiness: AuditReport["readiness"];
  revisionId: string;
}

export function VerdictSeal({ readiness, revisionId }: VerdictSealProps) {
  const reduced = prefersReducedMotion();
  const color =
    readiness === "blocked"
      ? "var(--err-ink)"
      : readiness === "needs_review"
      ? "var(--warn-ink)"
      : "var(--ok-ink)";

  const label =
    readiness === "blocked"
      ? "BLK"
      : readiness === "needs_review"
      ? "REV"
      : "OK";

  return (
    <motion.div
      key={`${readiness}-${revisionId}`}
      initial={reduced ? false : { scale: 1.25, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={MOTION_SPRING.stamp}
      className="shrink-0"
      aria-hidden="true"
    >
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <circle cx="22" cy="22" r="20" stroke={color} strokeWidth="1.5" />
        <circle cx="22" cy="22" r="16" stroke={color} strokeWidth="0.75" strokeDasharray="2 2" />
        <text
          x="22"
          y="26"
          textAnchor="middle"
          fill={color}
          className="font-mono text-xs font-semibold"
        >
          {label}
        </text>
      </svg>
    </motion.div>
  );
}
