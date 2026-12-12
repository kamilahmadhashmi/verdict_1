"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "motion/react";
import { Toaster, toast } from "sonner";
import { DEMO_FIXTURES } from "@/fixtures";
import type { AuditReport, ProblemPackage } from "@/lib/contracts";
import { AuditReportSchema, ProblemDraftSchema } from "@/lib/contracts";
import { compareRevisions, type RevisionComparison } from "@/lib/evidence";
import { MOTION_EASE, MOTION_SPRING, prefersReducedMotion } from "@/lib/motion";
import { runClientPreflight } from "@/lib/preflight";
import { computePackageRevision } from "@/lib/validation";
import { ArtifactEditor, type ArtifactTab } from "./ArtifactEditor";
import { CommandPalette, type StudioMode } from "./CommandPalette";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { IntegrityGraph } from "./IntegrityGraph";
import { KeyboardHelp } from "./KeyboardHelp";
import { LandingHero } from "./LandingHero";
import { ActionHoverLink, SuccessCheckSvg, TactileButton } from "./MotionPrimitives";
import { ReportPanel } from "./ReportPanel";
import { SmoothScrollProvider } from "./SmoothScrollProvider";

const DRAFT_STORAGE_KEY = "verdict:v2:draft";
const REPORT_STORAGE_KEY = "verdict:v2:report";
const PREV_REPORT_STORAGE_KEY = "verdict:v2:prev_report";

interface HealthState {
  status: string;
  modelConfigured: boolean;
  runnerConfigured: boolean;
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function reportToMarkdown(report: AuditReport): string {
  const lines = [
    `# VERDICT Audit Report (${report.revisionId})`,
    "",
    `- **Readiness**: \`${report.readiness}\``,
    `- **Generated**: ${report.timestamp}`,
    "",
    "## Check Statuses",
    ...report.checks.map(
      (c) => `- **${c.label}**: \`${c.status}\`${c.reason ? ` (${c.reason})` : ""}`
    ),
    "",
    "## Findings",
    ...(report.findings.length === 0
      ? ["No findings reported."]
      : report.findings.map(
          (f) =>
            `### [${f.provenance.toUpperCase()} / ${f.severity.toUpperCase()}] ${f.title}\n- Key: \`${f.stableKey}\`\n- Artifact: \`${f.artifact}\`\n- ${f.explanation}\n- Correction: ${f.correction}`
        )),
    "",
    "## Limitations",
    ...report.limitations.map((l) => `- ${l}`),
  ];
  return lines.join("\n");
}

const STUDIO_MODES: Array<{ id: StudioMode; label: string }> = [
  { id: "compose", label: "Compose" },
  { id: "topology", label: "Integrity Map" },
  { id: "dossier", label: "Verdict Dossier" },
];

export function VerdictWorkspace() {
  const defaultFixture = DEMO_FIXTURES["distinct-budget-defective"].pkg;

  const [pkg, setPkg] = useState<ProblemPackage>(defaultFixture);
  const [showLanding, setShowLanding] = useState(true);
  const [launching, setLaunching] = useState(false);
  const [studioMode, setStudioMode] = useState<StudioMode>("compose");
  const [report, setReport] = useState<AuditReport | null>(null);
  const [previousReport, setPreviousReport] = useState<AuditReport | null>(null);
  const [comparison, setComparison] = useState<RevisionComparison | null>(null);
  const [activeTab, setActiveTab] = useState<ArtifactTab>("statement");
  const [health, setHealth] = useState<HealthState | null>(null);
  const [healthFailed, setHealthFailed] = useState(false);
  const [isAuditing, setIsAuditing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmClear, setConfirmClear] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const auditPending = useRef(false);
  const auditController = useRef<AbortController | null>(null);
  const preflightIssues = useMemo(() => runClientPreflight(pkg), [pkg]);

  // GSAP studio bar entrance choreography
  useEffect(() => {
    if (!headerRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".studio-reveal", {
        y: 6,
        opacity: 0,
        duration: 0.4,
        stagger: 0.05,
        ease: MOTION_EASE.gsapOut,
        clearProps: "transform,opacity",
      });
    }, headerRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const savedDraft = window.localStorage.getItem(DRAFT_STORAGE_KEY);
        let restoredPkg: ProblemPackage | null = null;
        if (savedDraft) {
          const parsed = ProblemDraftSchema.safeParse(JSON.parse(savedDraft));
          if (parsed.success) {
            restoredPkg = { ...parsed.data, revisionId: computePackageRevision(parsed.data) };
            setPkg(restoredPkg);
          } else {
            window.localStorage.removeItem(DRAFT_STORAGE_KEY);
            setStorageWarning("Discarded corrupted draft from browser storage.");
          }
        }
        const savedReportRaw = window.localStorage.getItem(REPORT_STORAGE_KEY);
        const savedPrevRaw = window.localStorage.getItem(PREV_REPORT_STORAGE_KEY);
        let currentParsed: AuditReport | null = null;
        let previousParsed: AuditReport | null = null;
        if (savedReportRaw) {
          const r = AuditReportSchema.safeParse(JSON.parse(savedReportRaw));
          if (r.success) {
            currentParsed = r.data;
            setReport(r.data);
          }
        }
        if (savedPrevRaw) {
          const p = AuditReportSchema.safeParse(JSON.parse(savedPrevRaw));
          if (p.success) {
            previousParsed = p.data;
            setPreviousReport(p.data);
          }
        }
        if (currentParsed && previousParsed && previousParsed.revisionId !== currentParsed.revisionId) {
          setComparison(compareRevisions(previousParsed, currentParsed, restoredPkg ?? defaultFixture));
        }
      } catch {
        setStorageWarning("Unable to restore local draft from browser storage.");
      }
    });

    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: HealthState | null) => {
        if (!cancelled) {
          if (data) setHealth(data);
          else setHealthFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHealth(null);
          setHealthFailed(true);
        }
      });

    return () => {
      cancelled = true;
      auditController.current?.abort();
    };
  }, [defaultFixture]);

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("workspace") === "1") {
      Promise.resolve().then(() => setShowLanding(false));
    }
  }, []);

  const handleLaunchStudio = useCallback(() => {
    if (prefersReducedMotion()) {
      setShowLanding(false);
      return;
    }
    setLaunching(true);
    window.setTimeout(() => {
      setShowLanding(false);
      setLaunching(false);
    }, 460);
  }, []);

  function persistDraft(next: ProblemPackage) {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      setStorageWarning("Browser storage quota exceeded or unavailable; draft not persisted.");
    }
  }

  function updatePackage(updater: (prev: ProblemPackage) => ProblemPackage) {
    setFieldErrors({});
    setPkg((prev) => {
      const updated = updater(prev);
      const next = { ...updated, revisionId: computePackageRevision(updated) };
      persistDraft(next);
      return next;
    });
  }

  function loadFixture(key: string) {
    const entry = DEMO_FIXTURES[key];
    if (!entry) return;
    setFieldErrors({});
    setErrorMessage(null);
    setPkg(entry.pkg);
    persistDraft(entry.pkg);
    setConfirmClear(false);
    toast.success(`Loaded ${entry.label}`);
  }

  const handleRunAudit = useCallback(async () => {
    if (auditPending.current) return;
    auditPending.current = true;
    const controller = new AbortController();
    auditController.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 40_000);

    setIsAuditing(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(pkg),
      });

      let body: Record<string, unknown> = {};
      try {
        body = (await res.json()) as Record<string, unknown>;
      } catch {
        throw new Error(`Audit failed with HTTP ${res.status}.`);
      }

      if (!res.ok) {
        if (Array.isArray(body.fieldErrors)) {
          const map: Record<string, string> = {};
          for (const fe of body.fieldErrors as Array<{ path: string; message: string }>) {
            map[fe.path] = fe.message;
          }
          setFieldErrors(map);
        }
        setErrorMessage(
          typeof body.error === "string" ? body.error : `Audit failed with HTTP ${res.status}.`
        );
        setStudioMode("dossier");
        return;
      }

      const parsedReport = AuditReportSchema.safeParse(body);
      if (!parsedReport.success || parsedReport.data.revisionId !== pkg.revisionId) {
        throw new Error("The server returned an invalid or mismatched audit report. Please retry.");
      }

      const nextReport = parsedReport.data;
      if (report && report.revisionId !== nextReport.revisionId) {
        setPreviousReport(report);
        setComparison(compareRevisions(report, nextReport, pkg));
        try {
          window.localStorage.setItem(PREV_REPORT_STORAGE_KEY, JSON.stringify(report));
        } catch {
          setStorageWarning("The previous report could not be saved to browser storage.");
        }
      } else {
        setComparison(null);
        setPreviousReport(null);
      }

      setReport(nextReport);
      setStudioMode("dossier");
      toast.success(`Audit finished: ${nextReport.readiness.replaceAll("_", " ")}`);
      if (nextReport.readiness === "ready_for_review" && !prefersReducedMotion()) {
        confetti({
          particleCount: 36,
          spread: 55,
          origin: { y: 0.75 },
          disableForReducedMotion: true,
        });
      }
      try {
        window.localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(nextReport));
      } catch {
        setStorageWarning("Report generated, but could not be saved to browser storage.");
      }
    } catch (err) {
      setErrorMessage(
        controller.signal.aborted
          ? "Stopped waiting for the audit. You can retry."
          : err instanceof Error
          ? err.message
          : "Network error while running audit."
      );
      setStudioMode("dossier");
    } finally {
      window.clearTimeout(timeout);
      auditController.current = null;
      auditPending.current = false;
      setIsAuditing(false);
    }
  }, [pkg, report]);

  // Keyboard shortcuts: Ctrl/Cmd+Enter -> Run Audit, 1..5 -> Artifact Tabs (when outside inputs)
  useEffect(() => {
    const tabOrder: ArtifactTab[] = ["statement", "referenceCode", "editorial", "tests", "candidate"];
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        void handleRunAudit();
        return;
      }
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (!isInput && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < tabOrder.length) {
          setStudioMode("compose");
          setActiveTab(tabOrder[idx]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRunAudit]);

  function handleClearDraft() {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      window.localStorage.removeItem(REPORT_STORAGE_KEY);
      window.localStorage.removeItem(PREV_REPORT_STORAGE_KEY);
      setStorageWarning(null);
    } catch {
      setStorageWarning("Failed to clear browser storage.");
    }
    setPkg(DEMO_FIXTURES["distinct-budget-defective"].pkg);
    setReport(null);
    setPreviousReport(null);
    setComparison(null);
    setErrorMessage(null);
    setFieldErrors({});
    setConfirmClear(false);
    setStudioMode("compose");
  }

  if (showLanding) {
    return <LandingHero onLaunch={handleLaunchStudio} launching={launching} />;
  }

  return (
    <motion.div
      initial={prefersReducedMotion() ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: MOTION_EASE.swissOut }}
      className="min-h-screen flex flex-col"
    >
      <a href="#workspace" className="skip-link">
        Skip to problem workspace
      </a>
      <Toaster
        position="bottom-right"
        toastOptions={{
          className:
            "font-sans text-xs squircle-control border border-hairline bg-surface text-ink shadow-lg",
        }}
      />
      <SmoothScrollProvider />

      <header
        ref={headerRef}
        className="sticky top-0 z-40 bg-surface/85 backdrop-blur-xl border-b border-hairline px-4 sm:px-6 py-2.5"
      >
        <div className="max-w-7xl mx-auto flex flex-wrap xl:flex-nowrap items-center justify-between gap-3">
          <div className="studio-reveal flex items-center gap-2.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setShowLanding(true)}
              className="font-display text-lg font-bold tracking-tight text-ink hover:text-accent transition-colors"
              title="Return to arrival screen"
            >
              VERDICT
            </button>
            <motion.div
              layout
              animate={errorMessage && !prefersReducedMotion() ? { x: [-5, 5, -3, 3, 0] } : { x: 0 }}
              transition={MOTION_SPRING.snappy}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-subtle border border-hairline text-xs font-mono tabular-nums"
            >
              {isAuditing ? (
                <span className="shimmer-text">Auditing…</span>
              ) : report?.readiness === "ready_for_review" ? (
                <span className="inline-flex items-center gap-1 text-ok-ink">
                  <SuccessCheckSvg className="w-3.5 h-3.5" />
                  <span>{pkg.revisionId}</span>
                </span>
              ) : (
                <span className="text-ink-secondary">{pkg.revisionId}</span>
              )}
            </motion.div>
          </div>

          <nav
            aria-label="Studio stages"
            className="studio-reveal inline-flex items-center rounded-full bg-canvas p-1 border border-hairline"
          >
            {STUDIO_MODES.map((mode) => {
              const active = studioMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setStudioMode(mode.id)}
                  className={`relative px-3.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    active ? "text-ink" : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="studio-mode-pill"
                      transition={MOTION_SPRING.snappy}
                      className="absolute inset-0 rounded-full bg-surface shadow-xs border border-hairline -z-10"
                      aria-hidden="true"
                    />
                  )}
                  <span>{mode.label}</span>
                  {mode.id === "dossier" && report && (
                    <span className="ml-1.5 font-mono text-xs text-ink-tertiary">
                      {report.findings.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="studio-reveal flex flex-wrap items-center gap-2">
            <GoogleAuthButton compact />
            <CommandPalette
              onRunAudit={handleRunAudit}
              onSelectTab={setActiveTab}
              onSelectMode={setStudioMode}
              onLoadFixture={loadFixture}
              onExportJson={() => {
                if (!report) return;
                downloadFile(
                  `verdict-${report.revisionId}.json`,
                  JSON.stringify(report, null, 2),
                  "application/json"
                );
                toast.success("Exported JSON report");
              }}
              onExportMarkdown={() => {
                if (!report) return;
                downloadFile(
                  `verdict-${report.revisionId}.md`,
                  reportToMarkdown(report),
                  "text/markdown"
                );
                toast.success("Exported Markdown report");
              }}
              hasReport={Boolean(report)}
              isAuditing={isAuditing}
            />
            <KeyboardHelp />

            <label htmlFor="fixture-select" className="sr-only">
              Load demo fixture
            </label>
            <select
              id="fixture-select"
              disabled={isAuditing}
              value={pkg.fixtureKey ?? ""}
              onChange={(e) => loadFixture(e.target.value)}
              className="rounded-full border border-hairline-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink max-w-[160px]"
            >
              <option value="" disabled>
                Load fixture…
              </option>
              {Object.entries(DEMO_FIXTURES).map(([key, item]) => (
                <option key={key} value={key}>
                  {item.label}
                </option>
              ))}
            </select>

            <TactileButton
              type="button"
              disabled={isAuditing}
              stateKey={isAuditing ? "auditing" : report ? "rerun" : "run"}
              onClick={handleRunAudit}
              className="px-4 py-1.5 rounded-full text-xs font-semibold bg-accent text-canvas hover:bg-accent-hover transition-colors disabled:opacity-60"
            >
              {isAuditing ? "Auditing…" : report ? "Rerun Audit" : "Run Audit"}
            </TactileButton>

            {isAuditing && (
              <button
                type="button"
                onClick={() => auditController.current?.abort()}
                className="rounded-full border border-hairline-strong bg-surface px-3 py-1.5 text-xs text-ink"
              >
                Stop
              </button>
            )}

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                disabled={isAuditing}
                className="px-3 py-1.5 rounded-full text-xs font-medium border border-hairline-strong bg-surface text-ink-secondary hover:text-ink transition-colors"
              >
                Clear
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleClearDraft}
                  disabled={isAuditing}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold bg-err-ink text-canvas"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2.5 py-1.5 rounded-full text-xs border border-hairline-strong bg-surface text-ink-secondary"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="border-b border-hairline bg-surface-subtle px-4 sm:px-6 py-2">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
          <div className="flex flex-wrap items-center gap-4 font-mono">
            <span>
              Model API:{" "}
              <strong className="text-ink">
                {health
                  ? health.modelConfigured
                    ? "configured"
                    : "unavailable"
                  : healthFailed
                  ? "status unavailable"
                  : "checking…"}
              </strong>
            </span>
            <span>
              Judge0 Runner:{" "}
              <strong className="text-ink">
                {health
                  ? health.runnerConfigured
                    ? "configured"
                    : "unavailable"
                  : healthFailed
                  ? "status unavailable"
                  : "checking…"}
              </strong>
            </span>
          </div>
          <p className="text-xs text-ink-tertiary">
            Local unencrypted browser drafts. External providers receive submitted artifacts on audit.
          </p>
        </div>
      </div>

      {storageWarning && (
        <div role="status" className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-4">
          <p className="rounded-xl text-xs bg-warn-bg border border-warn-border text-warn-ink px-4 py-2.5">
            {storageWarning}
          </p>
        </div>
      )}

      {preflightIssues.length > 0 && (
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-4">
          <div className="rounded-xl border border-warn-border bg-warn-bg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-warn-ink">
            <div>
              <strong>Pre-Flight:</strong> {preflightIssues[0].message}
              {preflightIssues.length > 1 ? ` (+${preflightIssues.length - 1} more)` : ""}
            </div>
            <ActionHoverLink
              label={`Inspect ${preflightIssues[0].artifact}`}
              onClick={() => {
                setStudioMode("compose");
                setActiveTab(preflightIssues[0].artifact);
              }}
              className="font-mono"
            />
          </div>
        </div>
      )}

      <main id="workspace" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <AnimatePresence mode="wait">
          {studioMode === "compose" && (
            <motion.div
              key="stage-compose"
              initial={prefersReducedMotion() ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion() ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: MOTION_EASE.swissOut }}
            >
              <ArtifactEditor
                pkg={pkg}
                report={report}
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                onChange={updatePackage}
                fieldErrors={fieldErrors}
              />
            </motion.div>
          )}

          {studioMode === "topology" && (
            <motion.div
              key="stage-topology"
              initial={prefersReducedMotion() ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion() ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: MOTION_EASE.swissOut }}
              className="space-y-6"
            >
              <IntegrityGraph
                report={report}
                pkg={pkg}
                isAuditing={isAuditing}
                onSelectArtifact={(tab) => {
                  setActiveTab(tab);
                  setStudioMode("compose");
                }}
              />
            </motion.div>
          )}

          {studioMode === "dossier" && (
            <motion.div
              key="stage-dossier"
              initial={prefersReducedMotion() ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion() ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: MOTION_EASE.swissOut }}
            >
              <ReportPanel
                report={report}
                previousReport={previousReport}
                comparison={comparison}
                currentRevisionId={pkg.revisionId}
                isAuditing={isAuditing}
                errorMessage={errorMessage}
                onRetry={handleRunAudit}
                onExportJson={() => {
                  if (!report) return;
                  downloadFile(
                    `verdict-${report.revisionId}.json`,
                    JSON.stringify(report, null, 2),
                    "application/json"
                  );
                  toast.success("Exported JSON report");
                }}
                onExportMarkdown={() => {
                  if (!report) return;
                  downloadFile(
                    `verdict-${report.revisionId}.md`,
                    reportToMarkdown(report),
                    "text/markdown"
                  );
                  toast.success("Exported Markdown report");
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </motion.div>
  );
}
