"use client";

import React, { useMemo, useState } from "react";
import type { ProblemPackage } from "@/lib/contracts";
import { MathDocument } from "../MathDocument";

interface EditorialWorkspaceProps {
  pkg: ProblemPackage;
  onChange: (updater: (prev: ProblemPackage) => ProblemPackage) => void;
  fieldErrors: Record<string, string>;
}

export function EditorialWorkspace({
  pkg,
  onChange,
  fieldErrors,
}: EditorialWorkspaceProps) {
  const [mode, setMode] = useState<"split" | "read" | "write">("split");

  const stats = useMemo(() => {
    const words = pkg.editorial.trim() ? pkg.editorial.trim().split(/\s+/).length : 0;
    const readMin = Math.max(1, Math.ceil(words / 180));
    return { words, readMin };
  }, [pkg.editorial]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink">
            Editorial &amp; Proof Publication
          </h2>
          <p className="font-mono text-xs text-ink-tertiary mt-0.5 tabular-nums">
            {stats.words} words · {stats.readMin} min read
          </p>
        </div>

        <div
          className="inline-flex items-center rounded-full border border-hairline bg-canvas p-0.5"
          role="group"
          aria-label="Editorial view mode"
        >
          {(
            [
              { id: "read", label: "Publication" },
              { id: "split", label: "Split" },
              { id: "write", label: "Source" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                mode === item.id
                  ? "bg-surface text-ink"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {(pkg.intendedAlgorithm || pkg.intendedComplexity) && (
        <div className="rounded-2xl border border-hairline bg-canvas/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <span className="font-mono text-ink-tertiary">Intended Proof Strategy</span>
            <p className="text-ink font-medium">
              {pkg.intendedAlgorithm || "Not specified"}
            </p>
          </div>
          {pkg.intendedComplexity ? (
            <span className="font-mono text-accent">{pkg.intendedComplexity}</span>
          ) : null}
        </div>
      )}

      <div
        className={
          mode === "split"
            ? "grid grid-cols-1 lg:grid-cols-2 gap-5"
            : "grid grid-cols-1"
        }
      >
        {mode !== "read" && (
          <div>
            <label htmlFor="pkg-editorial" className="sr-only">
              Editorial Markdown Source
            </label>
            <textarea
              id="pkg-editorial"
              rows={14}
              value={pkg.editorial}
              onChange={(e) => onChange((p) => ({ ...p, editorial: e.target.value }))}
              placeholder="Write proof sketch, invariants, and complexity derivation in Markdown + $LaTeX$…"
              className="w-full rounded-2xl border border-hairline-strong bg-canvas/80 px-4 py-3.5 font-mono text-xs text-ink leading-relaxed focus:border-accent focus:outline-none"
            />
            {fieldErrors.editorial && (
              <p className="mt-1.5 text-xs text-err-ink">{fieldErrors.editorial}</p>
            )}
          </div>
        )}

        {mode !== "write" && (
          <article className="rounded-2xl border border-hairline bg-surface-subtle/50 p-5 sm:p-6 min-h-[320px]">
            <div className="font-serif-editorial italic text-xl text-ink mb-3 pb-2 border-b border-hairline">
              {pkg.title || "Editorial Notes"}
            </div>
            <MathDocument
              content={pkg.editorial}
              emptyMessage="Add editorial notes to render formatted proof and math."
            />
          </article>
        )}
      </div>
    </div>
  );
}
