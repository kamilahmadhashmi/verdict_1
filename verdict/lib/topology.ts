import type { AuditReport, ProblemPackage } from "./contracts";

export type TopologyFinding = AuditReport["findings"][number];

export type TopologyArtifactTab =
  | "statement"
  | "referenceCode"
  | "editorial"
  | "tests"
  | "candidate";

export type TopologyCluster = "spec" | "execution" | "verification";

export type NodeIntegrityState = "verified_defect" | "concern" | "clean" | "idle";

export interface TopologyNodeData {
  id: string;
  label: string;
  shortCode: string;
  cluster: TopologyCluster;
  tab: TopologyArtifactTab;
  artifactKeys: string[];
  state: NodeIntegrityState;
  findings: TopologyFinding[];
  metricLabel: string;
  metricValue: string;
  summary: string;
  anchor: [number, number, number];
}

export interface TopologyEdgeData {
  id: string;
  from: string;
  to: string;
  relationship: string;
  state: NodeIntegrityState;
}

export interface TopologyGraphModel {
  nodes: TopologyNodeData[];
  edges: TopologyEdgeData[];
}

function deriveNodeState(
  report: AuditReport | null,
  artifactKeys: string[]
): { state: NodeIntegrityState; findings: TopologyFinding[] } {
  if (!report) {
    return { state: "idle", findings: [] };
  }
  const findings = report.findings.filter((f) => artifactKeys.includes(f.artifact));
  if (findings.some((f) => f.provenance === "verified")) {
    return { state: "verified_defect", findings };
  }
  if (findings.length > 0) {
    return { state: "concern", findings };
  }
  return { state: "clean", findings: [] };
}

function worstState(a: NodeIntegrityState, b: NodeIntegrityState): NodeIntegrityState {
  const rank: Record<NodeIntegrityState, number> = {
    idle: 0,
    clean: 1,
    concern: 2,
    verified_defect: 3,
  };
  return rank[a] >= rank[b] ? a : b;
}

export function buildTopologyModel(
  report: AuditReport | null,
  pkg?: ProblemPackage | null
): TopologyGraphModel {
  const baseNodes: Array<{
    id: string;
    label: string;
    shortCode: string;
    cluster: TopologyCluster;
    tab: TopologyArtifactTab;
    artifactKeys: string[];
    metricLabel: string;
    metricValue: string;
    summary: string;
    anchor: [number, number, number];
  }> = [
    {
      id: "statement",
      label: "Statement",
      shortCode: "STM",
      cluster: "spec",
      tab: "statement",
      artifactKeys: ["statement"],
      metricLabel: "Length",
      metricValue: pkg ? `${pkg.statement.length} chars` : "Specification",
      summary: "Natural-language problem specification, definitions, and edge-case wording.",
      anchor: [-1.55, 0.78, 0.45],
    },
    {
      id: "constraints",
      label: "Constraints",
      shortCode: "BND",
      cluster: "spec",
      tab: "statement",
      artifactKeys: ["constraints"],
      metricLabel: "Complexity",
      metricValue: pkg?.intendedComplexity || "Time / Space bounds",
      summary: "Input bounds, time limit, and intended asymptotic complexity contract.",
      anchor: [0.0, 1.05, -0.55],
    },
    {
      id: "editorial",
      label: "Editorial",
      shortCode: "EDT",
      cluster: "spec",
      tab: "editorial",
      artifactKeys: ["editorial"],
      metricLabel: "Length",
      metricValue: pkg ? `${pkg.editorial.length} chars` : "Proof & intuition",
      summary: "Authorial proof sketch and intended algorithmic justification.",
      anchor: [1.55, 0.78, 0.35],
    },
    {
      id: "referenceCode",
      label: "Reference",
      shortCode: "REF",
      cluster: "execution",
      tab: "referenceCode",
      artifactKeys: ["referenceCode"],
      metricLabel: "Source",
      metricValue: pkg ? `${pkg.referenceCode.split("\n").length} lines` : "Python 3",
      summary: "Authorial reference solution executed against samples and test suites.",
      anchor: [-0.85, -0.35, -0.7],
    },
    {
      id: "samples",
      label: "Samples & Tests",
      shortCode: "TST",
      cluster: "execution",
      tab: "tests",
      artifactKeys: ["samples", "tests"],
      metricLabel: "Cases",
      metricValue: pkg ? `${pkg.samples.length}S + ${pkg.tests.length}T` : "Test suite",
      summary: "Public sample cases and deterministic validator-checked test inputs.",
      anchor: [0.7, -0.4, 0.65],
    },
    {
      id: "candidateCode",
      label: "Candidate",
      shortCode: "CND",
      cluster: "verification",
      tab: "candidate",
      artifactKeys: ["candidateCode"],
      metricLabel: "Target",
      metricValue: pkg?.candidateLabel || (pkg?.candidateCode ? "Attached" : "Optional"),
      summary: "Sub-optimal or flawed candidate submission used to test suite discrimination.",
      anchor: [1.65, -0.95, -0.4],
    },
  ];

  const hasOracle =
    Boolean(pkg?.oracleCode?.trim()) ||
    Boolean(report?.findings.some((f) => f.artifact === "oracleCode"));

  if (hasOracle) {
    baseNodes.push({
      id: "oracleCode",
      label: "Oracle",
      shortCode: "ORC",
      cluster: "verification",
      tab: "candidate",
      artifactKeys: ["oracleCode"],
      metricLabel: "Verifier",
      metricValue: pkg?.oracleCode ? `${pkg.oracleCode.split("\n").length} lines` : "Oracle",
      summary: "Independent brute-force or ground-truth oracle for differential checking.",
      anchor: [-1.5, -0.95, 0.6],
    });
  }

  const nodes: TopologyNodeData[] = baseNodes.map((n) => {
    const { state, findings } = deriveNodeState(report, n.artifactKeys);
    return {
      ...n,
      state,
      findings,
    };
  });

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  const edgeSpecs: Array<{ from: string; to: string; relationship: string }> = [
    { from: "statement", to: "constraints", relationship: "Specification bounds" },
    { from: "statement", to: "editorial", relationship: "Proof alignment" },
    { from: "statement", to: "referenceCode", relationship: "Semantic implementation" },
    { from: "constraints", to: "referenceCode", relationship: "Complexity budget" },
    { from: "constraints", to: "samples", relationship: "Validator contract" },
    { from: "referenceCode", to: "samples", relationship: "Sample & differential run" },
    { from: "samples", to: "candidateCode", relationship: "Defect discrimination" },
    { from: "referenceCode", to: "candidateCode", relationship: "Unintended path check" },
  ];

  if (hasOracle) {
    edgeSpecs.push({
      from: "oracleCode",
      to: "samples",
      relationship: "Ground-truth output",
    });
  }

  const edges: TopologyEdgeData[] = edgeSpecs
    .filter((e) => nodeById.has(e.from) && nodeById.has(e.to))
    .map((e) => {
      const a = nodeById.get(e.from)!;
      const b = nodeById.get(e.to)!;
      return {
        id: `${e.from}__${e.to}`,
        from: e.from,
        to: e.to,
        relationship: e.relationship,
        state: worstState(a.state, b.state),
      };
    });

  return { nodes, edges };
}

export const STATE_LABELS: Record<NodeIntegrityState, string> = {
  verified_defect: "Defect",
  concern: "Concern",
  clean: "Checked",
  idle: "Pending",
};

export const CLUSTER_LABELS: Record<TopologyCluster, string> = {
  spec: "Specification",
  execution: "Execution",
  verification: "Verification",
};
