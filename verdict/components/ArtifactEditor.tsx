"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Code2, FileCheck2, FileText, FlaskConical, ShieldCheck } from "lucide-react";
import type { AuditReport, ProblemPackage } from "@/lib/contracts";
import { MOTION_EASE, MOTION_SPRING, prefersReducedMotion } from "@/lib/motion";
import { SquircleSurface } from "./SquircleSurface";
import { CandidateWorkspace } from "./workspaces/CandidateWorkspace";
import { EditorialWorkspace } from "./workspaces/EditorialWorkspace";
import { ReferenceWorkspace } from "./workspaces/ReferenceWorkspace";
import { StatementWorkspace } from "./workspaces/StatementWorkspace";
import { TestsWorkspace } from "./workspaces/TestsWorkspace";

export type ArtifactTab =
  | "statement"
  | "referenceCode"
  | "editorial"
  | "tests"
  | "candidate";

interface ArtifactEditorProps {
  pkg: ProblemPackage;
  report?: AuditReport | null;
  activeTab: ArtifactTab;
  onSelectTab: (tab: ArtifactTab) => void;
  onChange: (updater: (prev: ProblemPackage) => ProblemPackage) => void;
  fieldErrors: Record<string, string>;
}

const TABS: Array<{
  id: ArtifactTab;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "statement", label: "Statement & Bounds", subtitle: "Spec & Math", icon: FileText },
  { id: "referenceCode", label: "Reference Code", subtitle: "Python 3 IDE", icon: Code2 },
  { id: "editorial", label: "Editorial", subtitle: "Proof Notes", icon: FileCheck2 },
  { id: "tests", label: "Samples & Tests", subtitle: "Test Lab", icon: FlaskConical },
  { id: "candidate", label: "Candidate & Oracle", subtitle: "Comparison", icon: ShieldCheck },
];

export function ArtifactEditor({
  pkg,
  report,
  activeTab,
  onSelectTab,
  onChange,
  fieldErrors,
}: ArtifactEditorProps) {
  const reduced = prefersReducedMotion();

  const hasError = (tabId: ArtifactTab): boolean => {
    if (tabId === "statement") {
      return Boolean(fieldErrors.title || fieldErrors.statement || fieldErrors.constraints);
    }
    if (tabId === "referenceCode") return Boolean(fieldErrors.referenceCode);
    if (tabId === "editorial") return Boolean(fieldErrors.editorial);
    return false;
  };

  const isPopulated = (tabId: ArtifactTab): boolean => {
    if (tabId === "statement") return Boolean(pkg.title.trim() && pkg.statement.trim());
    if (tabId === "referenceCode") return Boolean(pkg.referenceCode.trim());
    if (tabId === "editorial") return Boolean(pkg.editorial.trim());
    if (tabId === "tests") return pkg.samples.length > 0;
    return Boolean(pkg.candidateCode?.trim() || pkg.oracleCode?.trim());
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
      <nav
        aria-label="Problem artifacts"
        className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0 lg:sticky lg:top-20"
      >
        {TABS.map((tab, idx) => {
          const active = tab.id === activeTab;
          const Icon = tab.icon;
          const err = hasError(tab.id);
          const ready = isPopulated(tab.id);
          const count =
            tab.id === "tests"
              ? `${pkg.samples.length}+${pkg.tests.length}`
              : tab.id === "candidate"
              ? pkg.candidateCode
                ? "1"
                : "0"
              : null;

          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={reduced ? undefined : { scale: 0.98 }}
              onClick={() => onSelectTab(tab.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" || e.key === "ArrowRight") {
                  e.preventDefault();
                  onSelectTab(TABS[(idx + 1) % TABS.length].id);
                } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  onSelectTab(TABS[(idx - 1 + TABS.length) % TABS.length].id);
                }
              }}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl text-left text-xs transition-colors whitespace-nowrap ${
                active
                  ? "text-ink"
                  : "text-ink-secondary hover:text-ink hover:bg-surface/60"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="active-artifact-pill"
                  transition={MOTION_SPRING.snappy}
                  className="absolute inset-0 rounded-2xl bg-surface border border-hairline-strong shadow-xs -z-10"
                  aria-hidden="true"
                />
              )}
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    err
                      ? "bg-err-ink"
                      : ready
                      ? "bg-ok-ink"
                      : "bg-ink-tertiary"
                  }`}
                  aria-hidden="true"
                />
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="flex flex-col min-w-0">
                  <span className="font-display font-medium truncate">{tab.label}</span>
                  <span className="hidden lg:block font-mono text-xs text-ink-tertiary">
                    {tab.subtitle}
                  </span>
                </span>
              </span>
              {count !== null && (
                <span className="font-mono text-xs px-1.5 py-0.5 rounded-md bg-canvas text-ink-secondary tabular-nums">
                  {count}
                </span>
              )}
            </motion.button>
          );
        })}
      </nav>

      <SquircleSurface
        cornerRadius={24}
        cornerSmoothing={0.8}
        className="border border-hairline bg-surface p-5 sm:p-7"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: MOTION_EASE.swissOut }}
          >
            {activeTab === "statement" && (
              <StatementWorkspace
                pkg={pkg}
                onChange={onChange}
                fieldErrors={fieldErrors}
              />
            )}
            {activeTab === "referenceCode" && (
              <ReferenceWorkspace
                pkg={pkg}
                onChange={onChange}
                fieldErrors={fieldErrors}
              />
            )}
            {activeTab === "editorial" && (
              <EditorialWorkspace
                pkg={pkg}
                onChange={onChange}
                fieldErrors={fieldErrors}
              />
            )}
            {activeTab === "tests" && (
              <TestsWorkspace
                pkg={pkg}
                report={report}
                onChange={onChange}
              />
            )}
            {activeTab === "candidate" && (
              <CandidateWorkspace
                pkg={pkg}
                report={report}
                onChange={onChange}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </SquircleSurface>
    </div>
  );
}
