"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { AuditReport, ExecutionEvidence, Finding } from "@/lib/contracts";
import type { RevisionComparison as Comparison } from "@/lib/evidence";
import { MOTION_EASE, MOTION_SPRING, prefersReducedMotion } from "@/lib/motion";
import { AnimatedCheckbox, NumberOdometer, TiltSurface } from "./MotionPrimitives";
import { RevisionComparison } from "./RevisionComparison";
import { SquircleSurface } from "./SquircleSurface";
import { VerdictSeal } from "./VerdictSeal";

interface ReportPanelProps {
  report: AuditReport | null;
  previousReport?: AuditReport | null;
  comparison: Comparison | null;
  currentRevisionId: string;
  isAuditing: boolean;
  errorMessage: string | null;
  onRetry?: () => void;
  onExportJson: () => void;
  onExportMarkdown: () => void;
}

const READINESS_META: Record<
  AuditReport["readiness"],
  { label: string; classes: string; note: string }
> = {
  blocked: {
    label: "Blocked",
    classes: "bg-err-bg border-err-border text-err-ink",
    note: "Verified blocking defect detected.",
  },
  needs_review: {
    label: "Needs Review",
    classes: "bg-warn-bg border-warn-border text-warn-ink",
    note: "Unresolved concerns or incomplete mandatory checks remain.",
  },
  ready_for_review: {
    label: "Ready for Review",
    classes: "bg-ok-bg border-ok-border text-ok-ink",
    note: "All mandatory checks completed without unresolved findings. Not a publication guarantee.",
  },
};

function StatusTag({ status }: { status: string }) {
  const dotColors: Record<string, string> = {
    completed: "bg-ok-ink",
    verified: "bg-err-ink",
    concern: "bg-warn-ink",
    partial: "bg-warn-ink",
    inconclusive: "bg-warn-ink",
    unavailable: "bg-ink-tertiary",
    error: "bg-err-ink",
  };
  const textColors: Record<string, string> = {
    completed: "text-ok-ink",
    verified: "text-err-ink",
    concern: "text-warn-ink",
    partial: "text-warn-ink",
    inconclusive: "text-warn-ink",
    unavailable: "text-ink-tertiary",
    error: "text-err-ink",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-mono tracking-tight ${
        textColors[status] ?? "text-ink-secondary"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${dotColors[status] ?? "bg-ink-tertiary"}`}
        aria-hidden="true"
      />
      <span>{status}</span>
    </span>
  );
}

export function ReportPanel({
  report,
  previousReport,
  comparison,
  currentRevisionId,
  isAuditing,
  errorMessage,
  onRetry,
  onExportJson,
  onExportMarkdown,
}: ReportPanelProps) {
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  if (isAuditing) {
    return (
      <section className="squircle-outer border border-hairline bg-surface p-8 space-y-5">
        <div className="space-y-2">
          <p className="text-lg font-semibold tracking-tight shimmer-text">
            Auditing {currentRevisionId}
          </p>
          <p className="text-sm text-ink-secondary">
            Validating schemas, running bounded checks, and querying configured providers.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-24 squircle-inner organic-shimmer border border-hairline" />
          <div className="h-24 squircle-inner organic-shimmer border border-hairline" />
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section role="alert" className="rounded-2xl border border-err-border bg-err-bg p-6 space-y-3">
        <h2 className="text-base font-semibold text-err-ink">Audit Request Failed</h2>
        <p className="text-sm text-err-ink">{errorMessage}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-1.5 rounded-full bg-surface border border-err-border text-xs font-medium text-err-ink hover:bg-canvas transition-colors"
          >
            Retry Audit
          </button>
        )}
      </section>
    );
  }

  if (!report) {
    return (
      <section className="rounded-2xl border border-hairline bg-surface p-8 shadow-xs space-y-2">
        <h2 className="text-lg font-semibold tracking-tight text-ink">Verdict Dossier</h2>
        <p className="text-sm text-ink-secondary leading-relaxed">
          Run an integrity audit from the studio bar to inspect PS 3 check statuses, execution evidence, difficulty calibration, and revision diffs.
        </p>
      </section>
    );
  }

  const isStale = report.revisionId !== currentRevisionId;
  const readiness = READINESS_META[report.readiness];
  const evidenceMap = new Map<string, ExecutionEvidence>(
    report.evidence.map((ev) => [ev.id, ev])
  );

  const visibleFindings = verifiedOnly
    ? report.findings.filter((f) => f.provenance === "verified")
    : report.findings;

  return (
    <div className="space-y-6">
      {isStale && (
        <div role="status" className="squircle-inner border border-warn-border bg-warn-bg p-4 text-xs text-warn-ink">
          <strong>Stale Dossier:</strong> Package edited ({currentRevisionId}) since {report.revisionId}. Rerun audit to compare revisions.
        </div>
      )}

      <TiltSurface>
        <SquircleSurface className={`border p-6 space-y-3 ${readiness.classes}`}>
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-serif-editorial italic text-4xl sm:text-5xl tracking-[-0.02em] leading-none">
                  {readiness.label}
                </span>
                <span className="text-xs font-mono tabular-nums opacity-75">{report.revisionId}</span>
              </div>
              <p className="text-sm leading-relaxed opacity-90">{readiness.note}</p>
            </div>
            <VerdictSeal readiness={report.readiness} revisionId={report.revisionId} />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={onExportJson}
              className="px-3.5 py-1.5 squircle-control text-xs font-medium border border-hairline-strong bg-surface text-ink hover:bg-canvas transition-colors"
            >
              Export JSON
            </button>
            <button
              type="button"
              onClick={onExportMarkdown}
              className="px-3.5 py-1.5 squircle-control text-xs font-medium border border-hairline-strong bg-surface text-ink hover:bg-canvas transition-colors"
            >
              Export Markdown
            </button>
          </div>
        </SquircleSurface>
      </TiltSurface>

      {comparison && (
        <section className="rounded-2xl border border-hairline bg-surface p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-ink">Revision Diff</h2>
              <p className="font-mono text-xs text-ink-secondary">
                {comparison.prevRevisionId} → {comparison.currRevisionId}
              </p>
            </div>
            <RevisionComparison comparison={comparison} previousReport={previousReport} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
            <div className="rounded-xl border border-ok-border bg-ok-bg p-3 text-ok-ink">
              Resolved: {comparison.resolved.length}
            </div>
            <div className="rounded-xl border border-warn-border bg-warn-bg p-3 text-warn-ink">
              Persistent: {comparison.persistent.length}
            </div>
            <div className="rounded-xl border border-err-border bg-err-bg p-3 text-err-ink">
              New: {comparison.newFindings.length}
            </div>
            <div className="rounded-xl border border-hairline bg-canvas p-3 text-ink-secondary">
              Uncertain: {comparison.uncertain.length}
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.65fr] gap-6 items-start">
        <section className="squircle-outer border border-hairline bg-surface p-6 sm:p-7 space-y-4">
          <div className="flex items-baseline justify-between border-b border-hairline pb-3">
            <h2 className="font-display text-lg font-semibold tracking-tight text-ink">
              PS 3 Check Ledger
            </h2>
            <span className="font-mono text-xs text-ink-tertiary">
              {report.checks.length} checks
            </span>
          </div>
          <ol className="divide-y divide-hairline">
            {report.checks.map((chk, idx) => (
              <li key={chk.id} className="py-3 first:pt-0 last:pb-0 grid grid-cols-[24px_1fr_auto] gap-x-3 items-baseline">
                <span className="font-mono text-xs text-ink-tertiary tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="space-y-0.5 min-w-0">
                  <div className="font-display text-sm font-medium text-ink">{chk.label}</div>
                  {chk.reason && <p className="text-xs text-ink-secondary">{chk.reason}</p>}
                </div>
                <StatusTag status={chk.status} />
              </li>
            ))}
          </ol>
        </section>

        <div className="space-y-6">
          <section className="squircle-outer border border-hairline bg-surface p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2.5">
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">Difficulty Estimate</h2>
              <StatusTag status={report.difficulty.status === "available" ? "completed" : "unavailable"} />
            </div>
            {report.difficulty.status === "available" && report.difficulty.range ? (
              <div className="space-y-3">
                <p className="text-lg font-mono font-semibold text-ink tabular-nums">
                  <NumberOdometer value={report.difficulty.range[0]} /> to{" "}
                  <NumberOdometer value={report.difficulty.range[1]} />{" "}
                  <span className="text-xs font-normal text-ink-secondary">
                    (centre <NumberOdometer value={report.difficulty.centre ?? 800} />)
                  </span>
                </p>
                <ul className="space-y-2.5">
                  {report.difficulty.factors?.map((f) => (
                    <li key={f.key} className="text-xs text-ink-secondary space-y-1">
                      <div className="flex justify-between font-medium text-ink">
                        <span>{f.label} ({Math.round(f.weight * 100)}%)</span>
                        <span className="font-mono tabular-nums">{f.score}/100</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-canvas overflow-hidden">
                        <motion.div
                          initial={prefersReducedMotion() ? false : { scaleX: 0 }}
                          animate={{ scaleX: f.score / 100 }}
                          transition={{ duration: 0.45, ease: MOTION_EASE.swissOut }}
                          style={{ transformOrigin: "left" }}
                          className="h-full rounded-full bg-accent"
                        />
                      </div>
                      <p className="text-xs text-ink-secondary">{f.justification}</p>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-ink-tertiary">{report.difficulty.limitations}</p>
              </div>
            ) : (
              <p className="text-xs text-ink-secondary">{report.difficulty.reason}</p>
            )}
          </section>

          <section className="squircle-outer border border-hairline bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2.5">
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">Differential Coverage</h2>
              <StatusTag status={report.coverageSummary.status} />
            </div>
            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div>
                <div className="font-display text-2xl font-semibold text-ink">
                  <NumberOdometer value={report.coverageSummary.totalValidTests} />
                </div>
                <div className="font-mono text-xs text-ink-tertiary">Valid</div>
              </div>
              <div>
                <div className="font-display text-2xl font-semibold text-ink">
                  <NumberOdometer value={report.coverageSummary.totalInvalidTests} />
                </div>
                <div className="font-mono text-xs text-ink-tertiary">Rejected</div>
              </div>
              <div>
                <div className="font-display text-2xl font-semibold text-ink">
                  {report.coverageSummary.candidateDetected === null
                    ? "N/A"
                    : report.coverageSummary.candidateDetected
                    ? "YES"
                    : "NO"}
                </div>
                <div className="font-mono text-xs text-ink-tertiary">Killed</div>
              </div>
            </div>
            {report.coverageSummary.reason && (
              <p className="text-xs text-ink-secondary">{report.coverageSummary.reason}</p>
            )}
          </section>
        </div>
      </div>

      <section className="squircle-outer border border-hairline bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-2.5">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            Findings (<NumberOdometer value={visibleFindings.length} />)
          </h2>
          <AnimatedCheckbox
            checked={verifiedOnly}
            onChange={setVerifiedOnly}
            label="Verified defects only"
          />
        </div>
        {visibleFindings.length === 0 ? (
          <p className="text-sm text-ink-secondary">No findings reported for this filter.</p>
        ) : (
          <motion.div layout className="divide-y divide-hairline">
            <AnimatePresence initial={false}>
              {visibleFindings.map((finding: Finding) => (
                <motion.article
                  layout
                  key={finding.stableKey}
                  initial={prefersReducedMotion() ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion() ? undefined : { opacity: 0, y: -4 }}
                  transition={MOTION_SPRING.snappy}
                  className="py-4 first:pt-0 last:pb-0 space-y-2"
                >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusTag status={finding.provenance} />
                  <span className="text-xs font-mono font-medium text-ink">
                    {finding.severity}
                  </span>
                  <span className="text-xs font-mono text-ink-secondary">
                    {finding.artifact}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-ink">{finding.title}</h3>
                <p className="text-xs text-ink-secondary leading-relaxed">{finding.explanation}</p>
                <p className="text-xs text-ink font-medium">
                  Correction: {finding.correction}
                </p>
                {finding.excerpt && (
                  <p className="text-xs font-mono rounded-lg bg-canvas border border-hairline p-2.5 text-ink-secondary">
                    Excerpt ({finding.excerptAnchored ? "anchored" : "unanchored"}): &ldquo;{finding.excerpt}&rdquo;
                  </p>
                )}
                {finding.evidenceIds.length > 0 && (
                  <details className="pt-1">
                    <summary className="text-xs font-medium text-accent cursor-pointer hover:underline">
                      Inspect execution evidence ({finding.evidenceIds.length})
                    </summary>
                    <div className="mt-2 space-y-2">
                      {finding.evidenceIds.map((evId) => {
                        const ev = evidenceMap.get(evId);
                        if (!ev) return null;
                        return (
                          <div
                            key={evId}
                            className="text-xs font-mono rounded-lg bg-canvas border border-hairline p-3 space-y-1"
                          >
                            <div>
                              case={ev.caseId} outcome={ev.outcome}
                            </div>
                            <div>input: {JSON.stringify(ev.input)}</div>
                            {ev.expected !== undefined && (
                              <div>expected: {JSON.stringify(ev.expected)}</div>
                            )}
                            {ev.actual !== undefined && (
                              <div>actual: {JSON.stringify(ev.actual)}</div>
                            )}
                            {ev.stderrSummary && <div>stderr: {ev.stderrSummary}</div>}
                          </div>
                        );
                      })}
                    </div>
                  </details>
                )}
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </section>

      {report.limitations.length > 0 && (
        <section className="rounded-2xl border border-hairline bg-surface-subtle p-5 space-y-1.5">
          <h2 className="text-xs font-semibold text-ink">Disclosed Limitations</h2>
          <ul className="list-disc pl-4 space-y-1 text-xs text-ink-secondary">
            {report.limitations.map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
