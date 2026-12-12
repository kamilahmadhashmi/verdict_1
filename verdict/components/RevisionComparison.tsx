"use client";

import { useId, useRef } from "react";
import type { AuditReport, Finding } from "@/lib/contracts";
import type { RevisionComparison as Comparison } from "@/lib/evidence";
import { compareText } from "@/lib/text-diff";

export function ComparedText({
  previous,
  current,
  labels = ["Previous", "Current"],
}: {
  previous: string;
  current: string;
  labels?: [string, string];
}) {
  const result = compareText(previous, current);
  return (
    <div className="space-y-2">
      {result.coarse && (
        <p className="text-xs text-ink-secondary">Large text shown as a whole replacement.</p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(["previous", "current"] as const).map((side) => (
          <div key={side} className="min-w-0 rounded-xl bg-surface-subtle border border-hairline p-3">
            <p className="text-xs font-medium text-ink-secondary mb-1.5">
              {side === "previous" ? labels[0] : labels[1]}
            </p>
            <p className="text-sm whitespace-pre-wrap break-words leading-relaxed text-ink">
              {result.changes
                .filter((change) => change.kind !== (side === "previous" ? "added" : "removed"))
                .map((change, index) =>
                  change.kind === "removed" ? (
                    <del key={index} className="bg-err-bg text-err-ink rounded px-0.5">
                      {change.text}
                    </del>
                  ) : change.kind === "added" ? (
                    <ins key={index} className="bg-ok-bg text-ok-ink rounded px-0.5 no-underline font-medium">
                      {change.text}
                    </ins>
                  ) : (
                    <span key={index}>{change.text}</span>
                  )
                )}
              {(side === "previous" ? previous : current) === "" && (
                <span className="text-ink-tertiary">No text supplied.</span>
              )}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RevisionComparison({
  comparison,
  previousReport,
}: {
  comparison: Comparison;
  previousReport?: AuditReport | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const previous = previousReport?.revisionId === comparison.prevRevisionId ? previousReport : null;
  const previousByKey = new Map(previous?.findings.map((finding) => [finding.stableKey, finding]));
  const groups: Array<[string, Finding[]]> = [
    ["Resolved", comparison.resolved],
    ["Persistent", comparison.persistent],
    ["New", comparison.newFindings],
    ["Uncertain", comparison.uncertain],
  ];

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="px-3.5 py-2 rounded-full border border-hairline-strong bg-surface text-xs font-medium text-ink hover:bg-canvas transition-colors"
      >
        Compare revisions side by side
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        onClose={() => trigger.current?.focus()}
        className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-5xl overflow-y-auto border-l border-hairline bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/30"
      >
        <header className="sticky top-0 z-10 bg-surface/90 backdrop-blur-xl border-b border-hairline p-5 sm:p-6 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id={headingId} className="text-xl font-semibold tracking-tight text-ink">
              Revision Comparison
            </h2>
            <p className="mt-1 text-xs font-mono text-ink-secondary break-words">
              {comparison.prevRevisionId} → {comparison.currRevisionId}
            </p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => dialog.current?.close()}
            className="rounded-full border border-hairline-strong bg-surface px-4 py-1.5 text-xs font-medium text-ink hover:bg-canvas transition-colors"
          >
            Close
          </button>
        </header>
        <div className="p-5 sm:p-6 space-y-6" data-lenis-prevent>
          <p className="text-sm text-ink-secondary">
            Findings are matched by server-side stable key. Removed text is struck through; added text is highlighted.
          </p>
          {!previous && (
            <p role="status" className="rounded-xl border border-warn-border bg-warn-bg p-3.5 text-sm text-warn-ink">
              The previous report is unavailable. Persistent findings show only their current text.
            </p>
          )}
          {groups.map(([label, findings]) => (
            <section key={label} className="space-y-4">
              <h3 className="text-base font-semibold tracking-tight border-b border-hairline pb-2 text-ink">
                {label} findings ({findings.length})
              </h3>
              {findings.length === 0 && (
                <p className="text-sm text-ink-tertiary">No findings in this group.</p>
              )}
              {findings.map((finding) => {
                const oldFinding = previousByKey.get(finding.stableKey);
                const hasCurrent = label === "Persistent" || label === "New";
                const before = label === "New" ? undefined : oldFinding ?? (hasCurrent ? undefined : finding);
                return (
                  <article key={finding.stableKey} className="space-y-3 border-b border-hairline pb-5">
                    <h4 className="font-semibold text-sm break-words text-ink">{finding.title}</h4>
                    <p className="text-xs font-mono text-ink-secondary">
                      {finding.artifact} · {finding.provenance} · {finding.severity}
                    </p>
                    {!hasCurrent && (
                      <p className="text-sm text-ink-secondary">
                        {label === "Uncertain"
                          ? "Absent from the current report. Resolution could not be established."
                          : "Absent from the current report after its corresponding check completed."}
                      </p>
                    )}
                    {label === "Persistent" && !before ? (
                      <div className="text-sm space-y-2">
                        <p>{finding.explanation}</p>
                        {finding.excerpt && (
                          <blockquote className="font-mono text-xs bg-canvas rounded-lg p-2.5 break-words">
                            {finding.excerpt}
                          </blockquote>
                        )}
                        <h5 className="font-medium text-xs text-ink-secondary">Suggested correction</h5>
                        <p>{finding.correction}</p>
                      </div>
                    ) : (
                      <>
                        <ComparedText
                          previous={before?.explanation ?? ""}
                          current={hasCurrent ? finding.explanation : ""}
                        />
                        {(before?.excerpt || (hasCurrent && finding.excerpt)) && (
                          <div className="space-y-1.5">
                            <h5 className="text-xs font-medium text-ink-secondary">Quoted evidence</h5>
                            <ComparedText
                              previous={before?.excerpt ?? ""}
                              current={hasCurrent ? finding.excerpt ?? "" : ""}
                            />
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <h5 className="text-xs font-medium text-ink-secondary">Suggested correction</h5>
                          <ComparedText
                            previous={before?.correction ?? ""}
                            current={hasCurrent ? finding.correction : ""}
                          />
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </section>
          ))}
        </div>
      </dialog>
    </>
  );
}
