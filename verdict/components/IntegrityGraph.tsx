"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Expand,
  Focus,
  GitBranch,
  Layers,
  Maximize2,
  Minimize2,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Shrink,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { AuditReport, ProblemPackage } from "@/lib/contracts";
import { MOTION_SPRING, prefersReducedMotion } from "@/lib/motion";
import {
  CLUSTER_LABELS,
  STATE_LABELS,
  buildTopologyModel,
  type TopologyArtifactTab,
  type TopologyCluster,
} from "@/lib/topology";
import { SquircleSurface } from "./SquircleSurface";
import { Topology2DFallback } from "./Topology2DFallback";
import type { VerificationStage } from "./TopologyScene3D";

const TopologyScene3D = dynamic(
  () => import("./TopologyScene3D").then((m) => m.TopologyScene3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center text-xs font-mono text-ink-tertiary">
        Initializing 3D evidence topology…
      </div>
    ),
  }
);

interface IntegrityGraphProps {
  report: AuditReport | null;
  pkg?: ProblemPackage | null;
  isAuditing: boolean;
  onSelectArtifact: (tab: TopologyArtifactTab) => void;
}

type FilterMode = "all" | TopologyCluster | "issues";

const STAGE_TITLES: Record<VerificationStage, string> = {
  1: "Stage 1 · Assembly",
  2: "Stage 2 · Connection",
  3: "Stage 3 · Verification",
  4: "Stage 4 · Integrity Resolution",
  5: "Stage 5 · Final Topology",
};

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function IntegrityGraph({
  report,
  pkg,
  isAuditing,
  onSelectArtifact,
}: IntegrityGraphProps) {
  const [webglSupported] = useState<boolean>(() => detectWebGL());
  const [reducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const [viewMode, setViewMode] = useState<"3d" | "2d">(() =>
    detectWebGL() ? "3d" : "2d"
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [ambientPaused, setAmbientPaused] = useState(false);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [clusterExpanded, setClusterExpanded] = useState(false);
  const [highlightConnected, setHighlightConnected] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomSignal, setZoomSignal] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);

  const [stage, setStage] = useState<VerificationStage>(() =>
    prefersReducedMotion() ? 5 : 1
  );
  const [replayNonce, setReplayNonce] = useState(0);
  const timersRef = useRef<number[]>([]);

  const model = useMemo(() => buildTopologyModel(report, pkg), [report, pkg]);

  const filteredNodes = useMemo(() => {
    if (filterMode === "all") return model.nodes;
    if (filterMode === "issues") {
      return model.nodes.filter(
        (n) => n.state === "verified_defect" || n.state === "concern"
      );
    }
    return model.nodes.filter((n) => n.cluster === filterMode);
  }, [model.nodes, filterMode]);

  const filteredNodeIds = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const filteredEdges = useMemo(
    () =>
      model.edges.filter(
        (e) => filteredNodeIds.has(e.from) && filteredNodeIds.has(e.to)
      ),
    [model.edges, filteredNodeIds]
  );

  const selectedNode = useMemo(
    () => model.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [model.nodes, selectedNodeId]
  );

  const connectedNeighbors = useMemo(() => {
    if (!selectedNode) return [];
    const items: Array<{ id: string; label: string; relationship: string; state: string }> = [];
    for (const edge of model.edges) {
      if (edge.from === selectedNode.id) {
        const target = model.nodes.find((n) => n.id === edge.to);
        if (target) {
          items.push({
            id: target.id,
            label: target.label,
            relationship: edge.relationship,
            state: STATE_LABELS[target.state],
          });
        }
      } else if (edge.to === selectedNode.id) {
        const source = model.nodes.find((n) => n.id === edge.from);
        if (source) {
          items.push({
            id: source.id,
            label: source.label,
            relationship: edge.relationship,
            state: STATE_LABELS[source.state],
          });
        }
      }
    }
    return items;
  }, [selectedNode, model.edges, model.nodes]);

  // 5-stage signature verification choreography
  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    if (reducedMotion || isAuditing) {
      return;
    }

    const t0 = window.setTimeout(() => setStage(1), 0);
    const t1 = window.setTimeout(() => setStage(2), 520);
    const t2 = window.setTimeout(() => setStage(3), 1080);
    const t3 = window.setTimeout(() => setStage(4), 1780);
    const t4 = window.setTimeout(() => setStage(5), 2420);
    timersRef.current = [t0, t1, t2, t3, t4];

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [report?.revisionId, isAuditing, replayNonce, reducedMotion]);

  const effectiveStage: VerificationStage = reducedMotion ? 5 : isAuditing ? 3 : stage;

  const handleSkipStage = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setStage(5);
  };

  const handleResetView = () => {
    setSelectedNodeId(null);
    setResetSignal((v) => v + 1);
  };

  const stateBadgeClass = (state: string) => {
    if (state === "verified_defect") {
      return "border-err-border bg-err-bg text-err-ink";
    }
    if (state === "concern") {
      return "border-warn-border bg-warn-bg text-warn-ink";
    }
    if (state === "clean") {
      return "border-ok-border bg-ok-bg text-ok-ink";
    }
    return "border-hairline-strong bg-surface-subtle text-ink-secondary";
  };

  return (
    <SquircleSurface
      cornerRadius={24}
      cornerSmoothing={0.8}
      className={
        isFullscreen
          ? "fixed inset-3 z-50 border border-hairline-strong bg-surface p-4 sm:p-6 flex flex-col shadow-2xl"
          : "border border-hairline bg-surface p-5 sm:p-6 flex flex-col gap-4"
      }
    >
      {/* Header + 5-Stage Choreography Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-lg font-semibold tracking-tight text-ink">
              Artifact Integrity Topology
            </h2>
            <span className="font-mono text-xs px-2 py-0.5 rounded-full border border-hairline bg-surface-subtle text-ink-secondary">
              {report ? report.revisionId : "Awaiting audit"}
            </span>
          </div>
          <p className="text-xs text-ink-secondary mt-0.5">
            Spatial 3D evidence network linking specification, execution, and differential verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas px-3 py-1 text-xs font-mono text-ink-secondary">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isAuditing || effectiveStage < 5 ? "bg-accent animate-pulse" : "bg-ok-ink"
              }`}
            />
            <span>{STAGE_TITLES[effectiveStage]}</span>
            {effectiveStage < 5 && !isAuditing ? (
              <button
                type="button"
                onClick={handleSkipStage}
                className="ml-1 text-accent hover:text-accent-hover underline-offset-2 hover:underline"
              >
                Skip
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setReplayNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
            title="Replay 5-stage verification sequence"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode((m) => (m === "3d" ? "2d" : "3d"))}
            disabled={!webglSupported}
            className="inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink transition-colors disabled:opacity-45"
            title="Switch between 3D WebGL and 2D Accessible Topology"
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{viewMode === "3d" ? "2D View" : "3D View"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            aria-label={isFullscreen ? "Exit fullscreen topology" : "Expand fullscreen topology"}
            className="inline-flex items-center justify-center rounded-full border border-hairline-strong bg-surface-subtle p-1.5 text-ink-secondary hover:text-ink transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Filter & Camera Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-hairline py-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter topology artifacts">
          {(
            [
              { id: "all", label: "All Artifacts" },
              { id: "spec", label: "Specification" },
              { id: "execution", label: "Execution" },
              { id: "verification", label: "Verification" },
              { id: "issues", label: "Issues Only" },
            ] as const
          ).map((item) => {
            const active = filterMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilterMode(item.id)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-accent text-canvas font-semibold"
                    : "bg-surface-subtle text-ink-secondary hover:text-ink border border-hairline"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {viewMode === "3d" ? (
            <>
              <button
                type="button"
                onClick={() => setZoomSignal((z) => z + 1)}
                aria-label="Zoom in"
                title="Zoom in"
                className="rounded-full border border-hairline bg-surface-subtle p-1.5 text-ink-secondary hover:text-ink"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoomSignal((z) => z - 1)}
                aria-label="Zoom out"
                title="Zoom out"
                className="rounded-full border border-hairline bg-surface-subtle p-1.5 text-ink-secondary hover:text-ink"
              >
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Fit and reset view"
                title="Fit network / Reset camera"
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-subtle px-2.5 py-1 text-xs text-ink-secondary hover:text-ink"
              >
                <Focus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fit</span>
              </button>
              <button
                type="button"
                onClick={() => setAutoOrbit((o) => !o)}
                aria-pressed={autoOrbit}
                title="Toggle auto-orbit"
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  autoOrbit
                    ? "border-accent/50 bg-accent/15 text-ink"
                    : "border-hairline bg-surface-subtle text-ink-secondary hover:text-ink"
                }`}
              >
                <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Orbit</span>
              </button>
              <button
                type="button"
                onClick={() => setClusterExpanded((c) => !c)}
                aria-pressed={clusterExpanded}
                title="Expand or contract spatial clusters"
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  clusterExpanded
                    ? "border-accent/50 bg-accent/15 text-ink"
                    : "border-hairline bg-surface-subtle text-ink-secondary hover:text-ink"
                }`}
              >
                {clusterExpanded ? (
                  <Shrink className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{clusterExpanded ? "Contract" : "Expand"}</span>
              </button>
              <button
                type="button"
                onClick={() => setAmbientPaused((p) => !p)}
                aria-pressed={ambientPaused}
                title={ambientPaused ? "Resume ambient motion" : "Pause ambient motion"}
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-subtle px-2.5 py-1 text-xs text-ink-secondary hover:text-ink"
              >
                {ambientPaused ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{ambientPaused ? "Resume" : "Pause"}</span>
              </button>
            </>
          ) : null}

          <button
            type="button"
            onClick={() => setHighlightConnected((h) => !h)}
            aria-pressed={highlightConnected}
            title="Highlight connected evidence paths on selection"
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors ${
              highlightConnected
                ? "border-accent/50 bg-accent/15 text-ink"
                : "border-hairline bg-surface-subtle text-ink-secondary hover:text-ink"
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Paths</span>
          </button>

          <button
            type="button"
            onClick={handleResetView}
            aria-label="Reset topology selection"
            className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-subtle px-2.5 py-1 text-xs text-ink-secondary hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main Spatial Canvas + Inspection Drawer */}
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-hairline bg-canvas ${
          isFullscreen ? "flex-1 min-h-[420px]" : "h-[460px] sm:h-[520px]"
        }`}
      >
        {filteredNodes.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center">
            <p className="text-sm font-medium text-ink">
              No artifacts match the current filter.
            </p>
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className="rounded-full border border-hairline-strong bg-surface px-3 py-1.5 text-xs text-ink hover:border-accent"
            >
              Show All Artifacts
            </button>
          </div>
        ) : (
          <>
            {webglSupported ? (
              <div className={viewMode === "3d" ? "w-full h-full" : "hidden"}>
                <TopologyScene3D
                  nodes={filteredNodes}
                  edges={filteredEdges}
                  selectedNodeId={selectedNodeId}
                  hoveredNodeId={hoveredNodeId}
                  isAuditing={isAuditing}
                  stage={effectiveStage}
                  ambientPaused={ambientPaused}
                  autoOrbit={autoOrbit}
                  clusterExpanded={clusterExpanded}
                  highlightConnected={highlightConnected}
                  reducedMotion={reducedMotion}
                  zoomSignal={zoomSignal}
                  resetSignal={resetSignal}
                  onSelectNode={setSelectedNodeId}
                  onHoverNode={setHoveredNodeId}
                />
              </div>
            ) : null}
            {viewMode === "2d" || !webglSupported ? (
              <Topology2DFallback
                nodes={filteredNodes}
                edges={filteredEdges}
                selectedNodeId={selectedNodeId}
                isAuditing={isAuditing}
                highlightConnected={highlightConnected}
                onSelectNode={setSelectedNodeId}
              />
            ) : null}
          </>
        )}

        {/* Bottom-left Legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-full border border-hairline bg-surface/85 backdrop-blur-md px-3 py-1.5 text-xs font-mono text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ok-ink" />
            Checked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-warn-ink" />
            Concern
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-err-ink" />
            Defect
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Active Flow
          </span>
        </div>

        {/* Interactive Node Inspection Drawer */}
        <AnimatePresence>
          {selectedNode ? (
            <motion.aside
              key={selectedNode.id}
              initial={reducedMotion ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, x: 24 }}
              transition={MOTION_SPRING.drawer}
              aria-label={`Inspecting ${selectedNode.label}`}
              className="absolute top-3 right-3 bottom-3 w-[calc(100%-1.5rem)] sm:w-[340px] rounded-2xl border border-hairline-strong bg-surface/95 backdrop-blur-xl p-4 flex flex-col gap-3 overflow-y-auto shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-ink-tertiary">
                      {selectedNode.shortCode}
                    </span>
                    <span className="text-xs text-ink-secondary">
                      {CLUSTER_LABELS[selectedNode.cluster]}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-ink mt-0.5">
                    {selectedNode.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  aria-label="Close node inspection"
                  className="rounded-full border border-hairline bg-surface-subtle p-1 text-ink-secondary hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-canvas px-3 py-2 text-xs">
                <span
                  className={`rounded-full border px-2 py-0.5 font-mono ${stateBadgeClass(
                    selectedNode.state
                  )}`}
                >
                  {STATE_LABELS[selectedNode.state]}
                </span>
                <span className="font-mono text-ink-secondary">
                  {selectedNode.metricLabel}: <strong className="text-ink">{selectedNode.metricValue}</strong>
                </span>
              </div>

              <p className="text-xs text-ink-secondary leading-relaxed">
                {selectedNode.summary}
              </p>

              <div>
                <h4 className="text-xs font-semibold text-ink mb-1.5">
                  Connected Evidence Paths ({connectedNeighbors.length})
                </h4>
                <div className="space-y-1.5">
                  {connectedNeighbors.map((nb) => (
                    <button
                      key={`${nb.id}-${nb.relationship}`}
                      type="button"
                      onClick={() => setSelectedNodeId(nb.id)}
                      className="w-full flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface-subtle px-2.5 py-1.5 text-left text-xs hover:border-accent transition-colors"
                    >
                      <div>
                        <p className="font-medium text-ink">{nb.label}</p>
                        <p className="text-xs text-ink-tertiary">{nb.relationship}</p>
                      </div>
                      <span className="font-mono text-xs text-ink-secondary">{nb.state}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-ink mb-1.5">
                  Audit Findings ({selectedNode.findings.length})
                </h4>
                {selectedNode.findings.length === 0 ? (
                  <p className="rounded-xl border border-hairline bg-canvas p-2.5 text-xs text-ink-secondary">
                    {report
                      ? "No findings recorded for this artifact."
                      : "Run an audit to populate verified findings."}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {selectedNode.findings.map((f) => (
                      <li
                        key={f.stableKey}
                        className="rounded-xl border border-hairline bg-canvas p-2.5 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-ink">{f.severity}</span>
                          <span className="font-mono text-ink-secondary">{f.provenance}</span>
                        </div>
                        <p className="font-medium text-ink">{f.title}</p>
                        <p className="text-ink-secondary">{f.explanation}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-auto pt-2">
                <button
                  type="button"
                  onClick={() => onSelectArtifact(selectedNode.tab)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-canvas hover:bg-accent-hover transition-colors"
                >
                  <span>Open in Compose Editor</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </motion.aside>
          ) : null}
        </AnimatePresence>
      </div>
    </SquircleSurface>
  );
}
