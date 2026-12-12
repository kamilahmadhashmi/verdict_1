"use client";

import React, { useMemo, useState } from "react";
import { diffLines } from "diff";
import { Group, Panel, Separator } from "react-resizable-panels";
import type { AuditReport, ProblemPackage } from "@/lib/contracts";
import { CodeStudioEditor } from "../CodeStudioEditor";

interface CandidateWorkspaceProps {
  pkg: ProblemPackage;
  report?: AuditReport | null;
  onChange: (updater: (prev: ProblemPackage) => ProblemPackage) => void;
}

export function CandidateWorkspace({
  pkg,
  report,
  onChange,
}: CandidateWorkspaceProps) {
  const [mode, setMode] = useState<"split" | "diff" | "evidence">("split");

  const diffChunks = useMemo(() => {
    const baseline = pkg.oracleCode?.trim() ? pkg.oracleCode : pkg.referenceCode;
    return diffLines(baseline || "", pkg.candidateCode || "");
  }, [pkg.oracleCode, pkg.referenceCode, pkg.candidateCode]);

  const candidateEvidence = useMemo(() => {
    if (!report) return [];
    return report.evidence.filter((ev) => Boolean(ev.candidateId));
  }, [report]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink">
            Candidate &amp; Oracle Laboratory
          </h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Compare candidate submissions against oracle or reference outputs.
          </p>
        </div>

        <div
          className="inline-flex items-center rounded-full border border-hairline bg-canvas p-0.5"
          role="group"
          aria-label="Comparison view mode"
        >
          {(
            [
              { id: "split", label: "Split Editors" },
              { id: "diff", label: "Line Diff" },
              { id: "evidence", label: `Evidence (${candidateEvidence.length})` },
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

      <div>
        <label
          htmlFor="pkg-cand-label"
          className="block font-mono text-xs text-ink-secondary mb-1.5"
        >
          Faulty Candidate Label
        </label>
        <input
          id="pkg-cand-label"
          type="text"
          value={pkg.candidateLabel ?? ""}
          onChange={(e) =>
            onChange((p) => ({
              ...p,
              candidateLabel: e.target.value || undefined,
            }))
          }
          placeholder="e.g. Faulty Candidate (No Deduplication)"
          className="w-full rounded-xl border border-hairline-strong bg-canvas/80 px-4 py-2 text-sm text-ink focus:border-accent focus:outline-none"
        />
      </div>

      {mode === "split" && (
        <>
          <div className="hidden lg:block">
            <Group orientation="horizontal" className="gap-2">
              <Panel defaultSize={50} minSize={30}>
                <CodeStudioEditor
                  id="pkg-cand-code"
                  label={pkg.candidateLabel || "candidate_solution.py"}
                  value={pkg.candidateCode ?? ""}
                  onChange={(next) =>
                    onChange((p) => ({
                      ...p,
                      candidateCode: next || undefined,
                    }))
                  }
                  placeholder="# Optional Python 3 candidate implementation…"
                  minHeight="320px"
                />
              </Panel>
              <Separator className="w-2 rounded-full bg-surface-subtle hover:bg-accent/40 transition-colors cursor-col-resize" />
              <Panel defaultSize={50} minSize={30}>
                <CodeStudioEditor
                  id="pkg-oracle-code"
                  label="oracle_verifier.py"
                  value={pkg.oracleCode ?? ""}
                  onChange={(next) =>
                    onChange((p) => ({
                      ...p,
                      oracleCode: next || undefined,
                    }))
                  }
                  placeholder="# Optional Python 3 brute-force oracle…"
                  minHeight="320px"
                />
              </Panel>
            </Group>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:hidden">
            <CodeStudioEditor
              id="pkg-cand-code-mobile"
              label={pkg.candidateLabel || "candidate_solution.py"}
              value={pkg.candidateCode ?? ""}
              onChange={(next) =>
                onChange((p) => ({
                  ...p,
                  candidateCode: next || undefined,
                }))
              }
              minHeight="240px"
            />
            <CodeStudioEditor
              id="pkg-oracle-code-mobile"
              label="oracle_verifier.py"
              value={pkg.oracleCode ?? ""}
              onChange={(next) =>
                onChange((p) => ({
                  ...p,
                  oracleCode: next || undefined,
                }))
              }
              minHeight="240px"
            />
          </div>
        </>
      )}

      {mode === "diff" && (
        <div className="space-y-3">
          <p className="text-xs text-ink-tertiary">
            Comparing against {pkg.oracleCode?.trim() ? "Oracle" : "Reference"}. Syntactic differences alone do not prove semantic incorrectness; verify via differential runtime evidence.
          </p>
          <div className="rounded-2xl border border-hairline bg-canvas p-4 font-mono text-xs overflow-x-auto space-y-0.5">
            {diffChunks.map((part, idx) => (
              <pre
                key={idx}
                className={`whitespace-pre-wrap px-2 py-0.5 rounded ${
                  part.added
                    ? "bg-ok-bg text-ok-ink"
                    : part.removed
                    ? "bg-err-bg text-err-ink"
                    : "text-ink-secondary"
                }`}
              >
                {part.value}
              </pre>
            ))}
          </div>
        </div>
      )}

      {mode === "evidence" && (
        <div className="space-y-2.5">
          {candidateEvidence.length === 0 ? (
            <div className="rounded-2xl border border-hairline bg-canvas/60 p-5 text-xs text-ink-secondary">
              {report
                ? "No candidate execution evidence recorded for this audit."
                : "Run an audit with a configured runner to inspect differential candidate outcomes."}
            </div>
          ) : (
            candidateEvidence.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl border border-hairline bg-canvas p-4 font-mono text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink font-semibold">Case {ev.caseId}</span>
                  <span
                    className={
                      ev.outcome === "match" ? "text-ok-ink" : "text-err-ink"
                    }
                  >
                    {ev.outcome}
                  </span>
                </div>
                {ev.expected !== undefined && (
                  <div className="text-ink-secondary">expected: {ev.expected}</div>
                )}
                {ev.actual !== undefined && (
                  <div className="text-ink-secondary">actual: {ev.actual}</div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
