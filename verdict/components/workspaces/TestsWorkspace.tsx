"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import { CheckCircle2, Plus, Trash2, XCircle } from "lucide-react";
import type { AuditReport, ProblemPackage } from "@/lib/contracts";
import { DISTINGUISHING_TEST_DISTINCT_BUDGET } from "@/fixtures";
import { MOTION_SPRING } from "@/lib/motion";
import { NumberOdometer } from "../MotionPrimitives";

interface TestsWorkspaceProps {
  pkg: ProblemPackage;
  report?: AuditReport | null;
  onChange: (updater: (prev: ProblemPackage) => ProblemPackage) => void;
}

type CaseKind = "sample" | "test";

interface SelectedCaseRef {
  kind: CaseKind;
  index: number;
}

export function TestsWorkspace({
  pkg,
  report,
  onChange,
}: TestsWorkspaceProps) {
  const [filter, setFilter] = useState<"all" | "sample" | "test">("all");
  const [selected, setSelected] = useState<SelectedCaseRef>({
    kind: "sample",
    index: 0,
  });

  const hasDistinguishingTest = pkg.tests.some(
    (t) => t.id === DISTINGUISHING_TEST_DISTINCT_BUDGET.id
  );

  const items = useMemo(() => {
    const list: Array<{
      kind: CaseKind;
      index: number;
      id: string;
      subtitle: string;
      stdin: string;
      expectedOutput?: string;
    }> = [];
    if (filter !== "test") {
      pkg.samples.forEach((s, i) =>
        list.push({
          kind: "sample",
          index: i,
          id: s.id,
          subtitle: "Sample",
          stdin: s.stdin,
          expectedOutput: s.expectedOutput,
        })
      );
    }
    if (filter !== "sample") {
      pkg.tests.forEach((t, i) =>
        list.push({
          kind: "test",
          index: i,
          id: t.id,
          subtitle: `${t.origin} · ${t.validationStatus}`,
          stdin: t.stdin,
          expectedOutput: t.expectedOutput,
        })
      );
    }
    return list;
  }, [pkg.samples, pkg.tests, filter]);

  const activeItem =
    items.find(
      (it) => it.kind === selected.kind && it.index === selected.index
    ) ??
    items[0] ??
    null;

  const matchingEvidence = useMemo(() => {
    if (!activeItem || !report) return [];
    return report.evidence.filter((ev) => ev.caseId === activeItem.id);
  }, [activeItem, report]);

  return (
    <div className="space-y-5">
      {/* Aggregate Laboratory Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4">
        <div className="flex flex-wrap items-center gap-6 tabular-nums">
          <div>
            <div className="font-display text-2xl font-semibold text-ink">
              <NumberOdometer value={pkg.samples.length} />
              <span className="text-ink-tertiary mx-0.5">+</span>
              <NumberOdometer value={pkg.tests.length} />
            </div>
            <div className="font-mono text-xs text-ink-tertiary">
              Samples + Suite
            </div>
          </div>
          {report ? (
            <div>
              <div className="font-display text-2xl font-semibold text-ink">
                <NumberOdometer value={report.coverageSummary.totalValidTests} />
              </div>
              <div className="font-mono text-xs text-ink-tertiary">
                Valid Executed
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pkg.validatorProfile === "distinct_budget_v1" &&
            !hasDistinguishingTest && (
              <button
                type="button"
                onClick={() => {
                  const nextIdx = pkg.tests.length;
                  onChange((p) => ({
                    ...p,
                    tests: [...p.tests, DISTINGUISHING_TEST_DISTINCT_BUDGET],
                  }));
                  setSelected({ kind: "test", index: nextIdx });
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-accent text-canvas hover:bg-accent-hover transition-colors"
              >
                Add Distinguishing Test (3 4 / 2 2 3)
              </button>
            )}

          <button
            type="button"
            disabled={pkg.samples.length >= 10}
            onClick={() => {
              const nextIdx = pkg.samples.length;
              onChange((p) => ({
                ...p,
                samples: [
                  ...p.samples,
                  {
                    id: `sample-${p.samples.length + 1}`,
                    stdin: "",
                    expectedOutput: "",
                  },
                ],
              }));
              setSelected({ kind: "sample", index: nextIdx });
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-hairline-strong bg-surface-subtle text-ink hover:border-accent transition-colors disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Sample</span>
          </button>

          <button
            type="button"
            disabled={pkg.tests.length >= 20}
            onClick={() => {
              const nextIdx = pkg.tests.length;
              onChange((p) => ({
                ...p,
                tests: [
                  ...p.tests,
                  {
                    id: `test-${p.tests.length + 1}`,
                    stdin: "",
                    expectedOutput: "",
                    origin: "manual",
                    validationStatus: "unvalidated",
                  },
                ],
              }));
              setSelected({ kind: "test", index: nextIdx });
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-hairline-strong bg-surface-subtle text-ink hover:border-accent transition-colors disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Test</span>
          </button>
        </div>
      </div>

      {/* Case Selector Rail + Active Case Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-5 items-start">
        <div className="space-y-3">
          <div className="inline-flex w-full rounded-full border border-hairline bg-canvas p-0.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "sample", label: `S (${pkg.samples.length})` },
                { id: "test", label: `T (${pkg.tests.length})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`flex-1 rounded-full py-1 text-xs font-mono transition-colors ${
                  filter === f.id
                    ? "bg-surface text-ink"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
            {items.map((item) => {
              const isActive =
                activeItem?.kind === item.kind && activeItem?.index === item.index;
              return (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onClick={() =>
                    setSelected({ kind: item.kind, index: item.index })
                  }
                  className={`relative w-full text-left rounded-xl px-3 py-2.5 text-xs transition-colors ${
                    isActive
                      ? "text-ink"
                      : "text-ink-secondary hover:text-ink hover:bg-surface-subtle/60"
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="active-test-case-pill"
                      transition={MOTION_SPRING.snappy}
                      className="absolute inset-0 rounded-xl border border-hairline-strong bg-surface-subtle -z-10"
                      aria-hidden="true"
                    />
                  ) : null}
                  <div className="font-mono font-medium text-ink">{item.id}</div>
                  <div className="font-mono text-xs text-ink-tertiary">
                    {item.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Case Inspector */}
        {activeItem ? (
          <div className="rounded-2xl border border-hairline bg-canvas/60 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
              <div>
                <h3 className="font-mono text-sm font-semibold text-ink">
                  {activeItem.id}
                </h3>
                <p className="font-mono text-xs text-ink-tertiary">
                  {activeItem.subtitle}
                </p>
              </div>

              {(activeItem.kind === "test" || pkg.samples.length > 1) && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeItem.kind === "sample") {
                      onChange((p) => ({
                        ...p,
                        samples: p.samples.filter((_, i) => i !== activeItem.index),
                      }));
                    } else {
                      onChange((p) => ({
                        ...p,
                        tests: p.tests.filter((_, i) => i !== activeItem.index),
                      }));
                    }
                    setSelected({ kind: "sample", index: 0 });
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-err-border bg-err-bg px-3 py-1 text-xs text-err-ink hover:opacity-90"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-xs text-ink-secondary mb-1.5">
                  stdin
                </label>
                <textarea
                  rows={5}
                  value={activeItem.stdin}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (activeItem.kind === "sample") {
                      onChange((p) => ({
                        ...p,
                        samples: p.samples.map((s, i) =>
                          i === activeItem.index ? { ...s, stdin: val } : s
                        ),
                      }));
                    } else {
                      onChange((p) => ({
                        ...p,
                        tests: p.tests.map((t, i) =>
                          i === activeItem.index ? { ...t, stdin: val } : t
                        ),
                      }));
                    }
                  }}
                  className="w-full rounded-xl border border-hairline-strong bg-surface px-3.5 py-2.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-xs text-ink-secondary mb-1.5">
                  {activeItem.kind === "sample"
                    ? "expectedOutput"
                    : "expectedOutput (optional if oracle active)"}
                </label>
                <textarea
                  rows={5}
                  value={activeItem.expectedOutput ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (activeItem.kind === "sample") {
                      onChange((p) => ({
                        ...p,
                        samples: p.samples.map((s, i) =>
                          i === activeItem.index
                            ? { ...s, expectedOutput: val }
                            : s
                        ),
                      }));
                    } else {
                      onChange((p) => ({
                        ...p,
                        tests: p.tests.map((t, i) =>
                          i === activeItem.index
                            ? { ...t, expectedOutput: val || undefined }
                            : t
                        ),
                      }));
                    }
                  }}
                  className="w-full rounded-xl border border-hairline-strong bg-surface px-3.5 py-2.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Genuine Execution Evidence (only when an audit produced evidence for this case) */}
            {matchingEvidence.length > 0 && (
              <div className="border-t border-hairline pt-3 space-y-2">
                <div className="font-mono text-xs text-ink-tertiary">
                  Recorded Runner Evidence
                </div>
                {matchingEvidence.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-hairline bg-surface p-3 text-xs font-mono space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-ink">
                        {ev.outcome === "match" ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-ok-ink" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-err-ink" aria-hidden="true" />
                        )}
                        <span>{ev.outcome}</span>
                      </span>
                      {ev.durationMs !== undefined ? (
                        <span className="text-ink-tertiary">{ev.durationMs} ms</span>
                      ) : null}
                    </div>
                    {ev.actual !== undefined ? (
                      <div className="text-ink-secondary">actual: {ev.actual}</div>
                    ) : null}
                    {ev.stderrSummary ? (
                      <div className="text-err-ink">{ev.stderrSummary}</div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-hairline bg-canvas/60 p-6 text-xs text-ink-secondary">
            No cases match this filter.
          </div>
        )}
      </div>
    </div>
  );
}
