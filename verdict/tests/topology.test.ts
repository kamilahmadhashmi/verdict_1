import { describe, expect, it } from "vitest";
import { buildTopologyModel } from "@/lib/topology";
import type { AuditReport, ProblemPackage } from "@/lib/contracts";

const SAMPLE_PKG: ProblemPackage = {
  id: "pkg-1",
  revisionId: "rev-001",
  title: "Test Problem",
  statement: "Given n integers, find sum.",
  constraints: "1 <= n <= 1000",
  intendedAlgorithm: "Prefix sum",
  intendedComplexity: "O(n)",
  language: "python3",
  referenceCode: "print(sum(map(int, input().split())))",
  editorial: "Read and sum.",
  samples: [{ id: "s1", stdin: "1 2\n", expectedOutput: "3" }],
  tests: [],
  validatorProfile: "none",
};

describe("buildTopologyModel", () => {
  it("builds 6 core artifact nodes and 8 causal edges when oracle is absent", () => {
    const model = buildTopologyModel(null, SAMPLE_PKG);
    expect(model.nodes).toHaveLength(6);
    expect(model.edges).toHaveLength(8);
    expect(model.nodes.every((n) => n.state === "idle")).toBe(true);
  });

  it("includes oracleCode node when oracleCode is provided", () => {
    const model = buildTopologyModel(null, { ...SAMPLE_PKG, oracleCode: "print(1)" });
    expect(model.nodes.some((n) => n.id === "oracleCode")).toBe(true);
    expect(model.edges.some((e) => e.from === "oracleCode" && e.to === "samples")).toBe(true);
  });

  it("maps verified and concern findings to node and edge integrity states", () => {
    const report: AuditReport = {
      id: "rep-1",
      revisionId: "rev-001",
      timestamp: new Date().toISOString(),
      readiness: "blocked",
      checks: [],
      evidence: [],
      findings: [
        {
          stableKey: "f1",
          revisionId: "rev-001",
          category: "statement_ambiguity",
          artifact: "statement",
          severity: "critical",
          provenance: "verified",
          title: "Ambiguous tie-breaker",
          explanation: "Statement omits tie-breaking rule.",
          correction: "Specify lexicographical order.",
          evidenceIds: [],
        },
        {
          stableKey: "f2",
          revisionId: "rev-001",
          category: "coverage_gap",
          artifact: "samples",
          severity: "medium",
          provenance: "concern",
          title: "Weak sample coverage",
          explanation: "Only one sample case.",
          correction: "Add boundary sample.",
          evidenceIds: [],
        },
      ],
      difficulty: { status: "unavailable", reason: "No model key" },
      coverageSummary: {
        status: "unavailable",
        totalValidTests: 0,
        totalInvalidTests: 0,
        candidateDetected: null,
        truncated: false,
        reason: "No runner",
      },
      limitations: [],
    };

    const model = buildTopologyModel(report, SAMPLE_PKG);
    const stmt = model.nodes.find((n) => n.id === "statement");
    const samples = model.nodes.find((n) => n.id === "samples");
    const editorial = model.nodes.find((n) => n.id === "editorial");

    expect(stmt?.state).toBe("verified_defect");
    expect(samples?.state).toBe("concern");
    expect(editorial?.state).toBe("clean");
  });
});
