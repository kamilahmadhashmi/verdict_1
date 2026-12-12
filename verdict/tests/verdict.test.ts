import { describe, expect, it } from "vitest";
import { DEMO_FIXTURES, DISTINGUISHING_TEST_DISTINCT_BUDGET } from "@/fixtures";
import { runAudit } from "@/lib/audit";
import { PACKAGE_LIMITS, ProblemPackageSchema } from "@/lib/contracts";
import { computeDifficultyEstimate } from "@/lib/difficulty";
import {
  buildSemanticStableKey,
  compareRevisions,
  deriveReadiness,
} from "@/lib/evidence";
import { runSemanticAudit } from "@/lib/model";
import { clearLanguageCache, discoverPython3LanguageId, executeIsolatedPython } from "@/lib/runner";
import {
  normalizeOutput,
  runDistinctBudgetOracle,
  validateTestInput,
} from "@/lib/validation";

describe("AT-01: Contracts, Size Limits & Validators", () => {
  it("accepts all three Distinct-Value Budget fixtures", () => {
    for (const entry of Object.values(DEMO_FIXTURES)) {
      expect(ProblemPackageSchema.safeParse(entry.pkg).success).toBe(true);
    }
  });

  it("rejects empty statement and >16 KiB source code", () => {
    const base = DEMO_FIXTURES["distinct-budget-defective"].pkg;
    expect(ProblemPackageSchema.safeParse({ ...base, statement: "" }).success).toBe(false);
    expect(
      ProblemPackageSchema.safeParse({
        ...base,
        referenceCode: "x".repeat(PACKAGE_LIMITS.MAX_SOURCE_BYTES + 1),
      }).success
    ).toBe(false);
  });

  it("validates distinct_budget_v1 bounds and computes small-domain oracle", () => {
    expect(validateTestInput("3 4\n2 2 3\n", "distinct_budget_v1").valid).toBe(true);
    expect(validateTestInput("200001 10\n1\n", "distinct_budget_v1").valid).toBe(false);
    expect(runDistinctBudgetOracle("4 7\n2 2 3 5\n")).toBe("2");
    expect(runDistinctBudgetOracle("3 4\n2 2 3\n")).toBe("1");
    expect(normalizeOutput("  2 \r\n ")).toBe("2");
  });
});

describe("AT-03: Difficulty Calibration (0–100 Factors)", () => {
  it("maps all-0 to 800–1000 and all-100 to 2200–2600", () => {
    const low = computeDifficultyEstimate({
      reasoning: { score: 0, justification: "Trivial" },
      concepts: { score: 0, justification: "Basic" },
      implementation: { score: 0, justification: "Minimal" },
      mathematics: { score: 0, justification: "None" },
      edgeCases: { score: 0, justification: "None" },
    });
    expect(low.status).toBe("available");
    expect(low.centre).toBe(800);
    expect(low.range).toEqual([800, 1000]);

    const high = computeDifficultyEstimate({
      reasoning: { score: 100, justification: "Hard" },
      concepts: { score: 100, justification: "Advanced" },
      implementation: { score: 100, justification: "Complex" },
      mathematics: { score: 100, justification: "Deep" },
      edgeCases: { score: 100, justification: "Many" },
    });
    expect(high.status).toBe("available");
    expect(high.centre).toBe(2400);
    expect(high.range).toEqual([2200, 2600]);
  });
});

describe("AT-02, AT-04, AT-05, AT-06, AT-07, AT-08: Orchestration, Judge0 & Revision Diff", () => {
  it("AT-04: flags quadratic O(n^2) complexity against n <= 200000 without claiming timeout", async () => {
    const quadPkg = DEMO_FIXTURES["distinct-budget-quadratic"].pkg;
    const report = await runAudit(quadPkg, {
      runModel: async () => ({ status: "unavailable", reason: "No API key" }),
      runCode: async () => ({ status: "completed", stdout: "2\n", stderrSummary: "" }),
    });
    const compFinding = report.findings.find((f) => f.category === "complexity_review");
    expect(compFinding).toBeDefined();
    expect(compFinding?.provenance).toBe("concern");
    expect(compFinding?.explanation).toContain("200,000");
  });

  it("AT-05 & AT-06: detects sample mismatch on defective fixture and kills candidate with 3 4 / 2 2 3", async () => {
    const defective = DEMO_FIXTURES["distinct-budget-defective"].pkg;

    const runnerDouble = async (code: string, stdin: string) => {
      const lines = stdin.trim().split("\n");
      const [, rawB] = lines[0].trim().split(/\s+/);
      const budget = Number(rawB);
      const rawPrices = lines[1].trim().split(/\s+/).map(Number);
      const prices = code.includes("set(")
        ? Array.from(new Set(rawPrices)).sort((a, b) => a - b)
        : [...rawPrices].sort((a, b) => a - b);
      let rem = budget;
      let count = 0;
      for (const p of prices) {
        if (p <= rem) {
          rem -= p;
          count++;
        }
      }
      return {
        status: "completed" as const,
        stdout: `${count}\n`,
        stderrSummary: "",
        runnerStatus: "Accepted",
        submissionId: "sub-test-1",
      };
    };

    const reportWeak = await runAudit(defective, {
      runModel: async () => ({ status: "unavailable", reason: "No API key" }),
      runCode: runnerDouble,
    });

    expect(reportWeak.readiness).toBe("blocked");
    expect(reportWeak.findings.some((f) => f.provenance === "verified" && f.category === "sample_validation")).toBe(true);
    expect(reportWeak.coverageSummary.candidateDetected).toBe(false);

    // Add distinguishing test 3 4 / 2 2 3 and fix sample + statement
    const corrected = DEMO_FIXTURES["distinct-budget-corrected"].pkg;
    const reportStrong = await runAudit(corrected, {
      runModel: async () => ({
        status: "completed",
        payload: {
          findings: [],
          proposedInputs: [],
          difficultyFactors: {
            reasoning: { score: 25, justification: "Greedy sorting" },
            concepts: { score: 25, justification: "Sorting + set" },
            implementation: { score: 20, justification: "Simple loop" },
            mathematics: { score: 15, justification: "Exchange argument" },
            edgeCases: { score: 20, justification: "Duplicate prices" },
          },
        },
      }),
      runCode: runnerDouble,
    });

    expect(reportStrong.coverageSummary.candidateDetected).toBe(true);
    expect(reportStrong.coverageSummary.distinguishingCaseId).toBe(DISTINGUISHING_TEST_DISTINCT_BUDGET.id);
    expect(reportStrong.readiness).toBe("ready_for_review");
  });

  it("AT-07: unavailable model/runner never produces verified or ready_for_review", async () => {
    const pkg = DEMO_FIXTURES["distinct-budget-corrected"].pkg;
    const modelRes = await runSemanticAudit(pkg, { apiKey: "" });
    expect(modelRes.status).toBe("unavailable");

    const runnerRes = await executeIsolatedPython("print(1)", "", { baseUrl: "" });
    expect(runnerRes.status).toBe("unavailable");

    expect(
      deriveReadiness([], [
        { id: "sample_validation", label: "Samples", ps3Capability: "Sample validation", status: "unavailable" },
      ])
    ).toBe("needs_review");
  });

  it("AT-08: stableKey preserves paraphrased findings with identical excerpts and marks vanished edited excerpts uncertain", async () => {
    const defective = DEMO_FIXTURES["distinct-budget-defective"].pkg;
    const excerpt = "Select items with total cost at most B";

    const key1 = buildSemanticStableKey("statement_consistency", "statement", excerpt, "Title A");
    const key2 = buildSemanticStableKey("statement_consistency", "statement", excerpt, "Paraphrased Title B");
    expect(key1).toBe(key2);

    const prevReport = await runAudit(defective, {
      runModel: async () => ({
        status: "completed",
        payload: {
          findings: [
            {
              category: "statement_consistency",
              severity: "high",
              artifact: "statement",
              title: "Original title",
              excerpt,
              explanation: "Missing distinct restriction.",
              correction: "Add distinct restriction.",
            },
          ],
          proposedInputs: [],
        },
      }),
      runCode: async () => ({ status: "completed", stdout: "2\n", stderrSummary: "" }),
    });

    const corrected = DEMO_FIXTURES["distinct-budget-corrected"].pkg;
    const currReport = await runAudit(corrected, {
      runModel: async () => ({
        status: "completed",
        payload: { findings: [], proposedInputs: [] },
      }),
      runCode: async () => ({ status: "completed", stdout: "2\n", stderrSummary: "" }),
    });

    const diff = compareRevisions(prevReport, currReport, corrected);
    // Deterministic sample mismatch resolved because sample_validation succeeded
    expect(diff.resolved.some((f) => f.category === "sample_validation")).toBe(true);
    // Semantic finding whose excerpt was edited out of corrected statement -> uncertain
    expect(diff.uncertain.some((f) => f.category === "statement_consistency")).toBe(true);
  });

  it("discovers Python 3 language ID from Judge0 /languages endpoint", async () => {
    clearLanguageCache();
    const mockFetch: typeof fetch = async () =>
      new Response(JSON.stringify([{ id: 70, name: "Python (2.7.17)" }, { id: 71, name: "Python (3.8.1)" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });

    const id = await discoverPython3LanguageId("https://ce.judge0.com", "", mockFetch);
    expect(id).toBe(71);
  });
});
