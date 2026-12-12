"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { MOTION_EASE, prefersReducedMotion } from "@/lib/motion";
import {
  STATE_LABELS,
  type NodeIntegrityState,
  type TopologyEdgeData,
  type TopologyNodeData,
} from "@/lib/topology";

interface Topology2DFallbackProps {
  nodes: TopologyNodeData[];
  edges: TopologyEdgeData[];
  selectedNodeId: string | null;
  isAuditing: boolean;
  highlightConnected: boolean;
  onSelectNode: (id: string | null) => void;
}

const NODE_POS_2D: Record<string, { x: number; y: number }> = {
  statement: { x: 115, y: 64 },
  constraints: { x: 345, y: 64 },
  editorial: { x: 575, y: 64 },
  referenceCode: { x: 185, y: 184 },
  samples: { x: 405, y: 184 },
  candidateCode: { x: 615, y: 184 },
  oracleCode: { x: 405, y: 274 },
};

function stateColors(state: NodeIntegrityState) {
  if (state === "verified_defect") {
    return { fill: "var(--err-bg)", stroke: "var(--err-ink)" };
  }
  if (state === "concern") {
    return { fill: "var(--warn-bg)", stroke: "var(--warn-ink)" };
  }
  if (state === "clean") {
    return { fill: "var(--ok-bg)", stroke: "var(--ok-ink)" };
  }
  return { fill: "var(--surface)", stroke: "var(--hairline-strong)" };
}

export function Topology2DFallback({
  nodes,
  edges,
  selectedNodeId,
  isAuditing,
  highlightConnected,
  onSelectNode,
}: Topology2DFallbackProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const paths = svgRef.current?.querySelectorAll(".verdict-edge-2d");
      if (!paths || paths.length === 0) return;

      if (isAuditing) {
        gsap.to(paths, {
          strokeDashoffset: -24,
          duration: 0.7,
          repeat: -1,
          ease: "none",
        });
      } else {
        gsap.fromTo(
          paths,
          { opacity: 0.35 },
          { opacity: 1, duration: 0.45, stagger: 0.04, ease: MOTION_EASE.gsapOut }
        );
      }
    }, svgRef);

    return () => ctx.revert();
  }, [isAuditing, nodes.length]);

  const hasOracle = nodes.some((n) => n.id === "oracleCode");
  const viewBoxHeight = hasOracle ? 320 : 244;

  const connectedSet = new Set<string>();
  if (selectedNodeId && highlightConnected) {
    connectedSet.add(selectedNodeId);
    for (const e of edges) {
      if (e.from === selectedNodeId) connectedSet.add(e.to);
      if (e.to === selectedNodeId) connectedSet.add(e.from);
    }
  }

  return (
    <div className="w-full h-full flex flex-col justify-center p-4 sm:p-6">
      <svg
        ref={svgRef}
        viewBox={`0 0 730 ${viewBoxHeight}`}
        className="w-full h-auto max-h-[430px] select-none"
        role="img"
        aria-label="Accessible 2D artifact causal integrity graph"
      >
        {edges.map((edge) => {
          const a = NODE_POS_2D[edge.from];
          const b = NODE_POS_2D[edge.to];
          if (!a || !b) return null;
          const { stroke } = stateColors(edge.state);
          const isConn =
            !selectedNodeId ||
            !highlightConnected ||
            edge.from === selectedNodeId ||
            edge.to === selectedNodeId;
          const midY = (a.y + b.y) / 2;
          const d = `M ${a.x} ${a.y} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`;

          return (
            <path
              key={edge.id}
              d={d}
              fill="none"
              stroke={isAuditing ? "var(--accent)" : stroke}
              strokeWidth={isConn ? 2 : 1.2}
              strokeOpacity={isConn ? 0.9 : 0.22}
              strokeDasharray={isAuditing || edge.state === "idle" ? "5 5" : undefined}
              className="verdict-edge-2d transition-opacity"
            />
          );
        })}

        {nodes.map((node) => {
          const pos = NODE_POS_2D[node.id];
          if (!pos) return null;
          const { fill, stroke } = stateColors(node.state);
          const selected = selectedNodeId === node.id;
          const dimmed = Boolean(selectedNodeId && highlightConnected && !connectedSet.has(node.id));

          return (
            <g
              key={node.id}
              transform={`translate(${pos.x - 74}, ${pos.y - 26})`}
              onClick={() => onSelectNode(selected ? null : node.id)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              aria-label={`Inspect ${node.label} (${STATE_LABELS[node.state]})`}
              style={{ opacity: dimmed ? 0.35 : 1 }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectNode(selected ? null : node.id);
                }
              }}
            >
              <rect
                width={148}
                height={52}
                rx={14}
                fill={fill}
                stroke={selected ? "var(--accent)" : stroke}
                strokeWidth={selected ? 2 : 1.25}
              />
              <text
                x={74}
                y={22}
                textAnchor="middle"
                fill="var(--ink)"
                className="font-sans text-xs font-semibold"
              >
                {node.label}
              </text>
              <text
                x={74}
                y={38}
                textAnchor="middle"
                fill="var(--ink-secondary)"
                className="font-mono text-xs"
              >
                {`${node.shortCode} ${STATE_LABELS[node.state]}`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
