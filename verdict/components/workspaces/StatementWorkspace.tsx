"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import type { ProblemPackage } from "@/lib/contracts";
import { MOTION_SPRING } from "@/lib/motion";
import { MathDocument } from "../MathDocument";

interface StatementWorkspaceProps {
  pkg: ProblemPackage;
  onChange: (updater: (prev: ProblemPackage) => ProblemPackage) => void;
  fieldErrors: Record<string, string>;
}

interface ParsedBound {
  variable: string;
  minLabel: string;
  maxLabel: string;
  maxLog10: number;
}

function parseNumericToken(raw: string): { label: string; log10: number } | null {
  const cleaned = raw.trim().replace(/,/g, "");
  const powMatch = /^10\^(\d+)$/.exec(cleaned);
  if (powMatch) {
    const exp = Number(powMatch[1]);
    return { label: `10^${exp}`, log10: exp };
  }
  const num = Number(cleaned);
  if (Number.isFinite(num) && num >= 0) {
    return {
      label: cleaned,
      log10: num <= 1 ? 0 : Math.log10(num),
    };
  }
  return null;
}

function extractBounds(constraints: string): ParsedBound[] {
  const regex =
    /([0-9]+(?:\^[0-9]+)?)\s*(?:<=|<)\s*([A-Za-z_][A-Za-z0-9_]*)\s*(?:<=|<)\s*([0-9]+(?:\^[0-9]+)?)/g;
  const results: ParsedBound[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(constraints)) !== null) {
    const minTok = parseNumericToken(match[1]);
    const maxTok = parseNumericToken(match[3]);
    if (minTok && maxTok) {
      results.push({
        variable: match[2],
        minLabel: minTok.label,
        maxLabel: maxTok.label,
        maxLog10: Math.min(18, Math.max(0.5, maxTok.log10)),
      });
    }
  }
  return results;
}

export function StatementWorkspace({
  pkg,
  onChange,
  fieldErrors,
}: StatementWorkspaceProps) {
  const [viewMode, setViewMode] = useState<"split" | "edit" | "preview">("split");
  const parsedBounds = useMemo(() => extractBounds(pkg.constraints), [pkg.constraints]);

  return (
    <div className="space-y-7">
      {/* Editorial Borderless Title */}
      <div className="border-b border-hairline pb-5">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label
            htmlFor="pkg-title"
            className="font-mono text-xs text-ink-tertiary"
          >
            Problem Specification
          </label>
          <span className="font-mono text-xs text-ink-tertiary tabular-nums">
            {pkg.statement.length} chars
          </span>
        </div>

        <div className="relative flex items-center">
          <input
            id="pkg-title"
            type="text"
            value={pkg.title}
            onChange={(e) => onChange((p) => ({ ...p, title: e.target.value }))}
            placeholder="Untitled Problem"
            className="w-full bg-transparent pr-10 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink placeholder:text-ink-tertiary focus:outline-none"
          />
          <AnimatePresence>
            {pkg.title.length > 0 && (
              <motion.button
                type="button"
                aria-label="Clear problem title"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={MOTION_SPRING.snappy}
                onClick={() => onChange((p) => ({ ...p, title: "" }))}
                className="absolute right-1 p-1.5 rounded-full text-ink-tertiary hover:text-ink hover:bg-surface-subtle transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
        {fieldErrors.title && (
          <p className="mt-1.5 text-xs text-err-ink">{fieldErrors.title}</p>
        )}
      </div>

      {/* Statement Mode Switcher + Split/Edit/Preview */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="pkg-statement"
            className="font-display text-sm font-semibold text-ink"
          >
            Statement &amp; Math
          </label>
          <div
            className="inline-flex items-center rounded-full border border-hairline bg-canvas p-0.5"
            role="group"
            aria-label="Statement view mode"
          >
            {(
              [
                { id: "edit", label: "Write" },
                { id: "split", label: "Split" },
                { id: "preview", label: "Preview" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  viewMode === m.id
                    ? "bg-surface text-ink"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={
            viewMode === "split"
              ? "grid grid-cols-1 lg:grid-cols-2 gap-4"
              : "grid grid-cols-1"
          }
        >
          {viewMode !== "preview" && (
            <div>
              <textarea
                id="pkg-statement"
                rows={8}
                value={pkg.statement}
                onChange={(e) => onChange((p) => ({ ...p, statement: e.target.value }))}
                placeholder="Write problem statement with Markdown and $LaTeX$ math…"
                className="w-full rounded-2xl border border-hairline-strong bg-canvas/80 px-4 py-3.5 text-sm text-ink leading-relaxed focus:border-accent focus:outline-none"
              />
              {fieldErrors.statement && (
                <p className="mt-1.5 text-xs text-err-ink">{fieldErrors.statement}</p>
              )}
            </div>
          )}

          {viewMode !== "edit" && (
            <div className="rounded-2xl border border-hairline bg-surface-subtle/60 px-5 py-4 min-h-[210px]">
              <div className="font-mono text-xs text-ink-tertiary mb-2">
                Rendered Specification
              </div>
              <MathDocument content={pkg.statement} />
            </div>
          )}
        </div>
      </div>

      {/* Constraints + Logarithmic Scale Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-6 pt-5 border-t border-hairline">
        <div className="space-y-3">
          <label
            htmlFor="pkg-constraints"
            className="block font-display text-sm font-semibold text-ink"
          >
            Constraints
          </label>
          <textarea
            id="pkg-constraints"
            rows={4}
            value={pkg.constraints}
            onChange={(e) => onChange((p) => ({ ...p, constraints: e.target.value }))}
            className="w-full rounded-2xl border border-hairline-strong bg-canvas/80 px-4 py-3 text-xs font-mono text-ink leading-relaxed focus:border-accent focus:outline-none"
          />

          {parsedBounds.length > 0 && (
            <div className="rounded-2xl border border-hairline bg-canvas/50 p-3.5 space-y-2.5">
              <div className="font-mono text-xs text-ink-tertiary">
                Parsed Scale Tracks (log10)
              </div>
              {parsedBounds.map((b) => {
                const pct = Math.max(8, Math.min(100, Math.round((b.maxLog10 / 18) * 100)));
                return (
                  <div key={`${b.variable}-${b.maxLabel}`} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-ink font-medium">{b.variable}</span>
                      <span className="text-ink-secondary tabular-nums">
                        {b.minLabel} .. {b.maxLabel}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                      <motion.div
                        initial={false}
                        animate={{ width: `${pct}%` }}
                        transition={MOTION_SPRING.snappy}
                        className="h-full rounded-full bg-accent"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="pkg-complexity"
              className="block font-display text-sm font-semibold text-ink mb-2"
            >
              Intended Complexity
            </label>
            <input
              id="pkg-complexity"
              type="text"
              value={pkg.intendedComplexity}
              onChange={(e) =>
                onChange((p) => ({ ...p, intendedComplexity: e.target.value }))
              }
              className="w-full rounded-xl border border-hairline-strong bg-canvas/80 px-3.5 py-2.5 text-xs font-mono text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="pkg-validator"
              className="block font-display text-sm font-semibold text-ink mb-2"
            >
              Input Validator Profile
            </label>
            <select
              id="pkg-validator"
              value={pkg.validatorProfile}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  validatorProfile: e.target.value as ProblemPackage["validatorProfile"],
                }))
              }
              className="w-full rounded-xl border border-hairline-strong bg-surface-subtle px-3.5 py-2.5 text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="distinct_budget_v1">
                distinct_budget_v1 (n in 1..200000, B in 0..10^14)
              </option>
              <option value="none">none (unvalidated extra tests)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pkg-algorithm"
              className="block font-display text-sm font-semibold text-ink mb-2"
            >
              Intended Algorithm
            </label>
            <textarea
              id="pkg-algorithm"
              rows={2}
              value={pkg.intendedAlgorithm}
              onChange={(e) =>
                onChange((p) => ({ ...p, intendedAlgorithm: e.target.value }))
              }
              className="w-full rounded-xl border border-hairline-strong bg-canvas/80 px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
