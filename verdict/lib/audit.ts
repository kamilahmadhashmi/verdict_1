import {
  PACKAGE_LIMITS,
  type AuditReport,
  type CheckResult,
  type CoverageSummary,
  type ExecutionEvidence,
  type Finding,
  type ProblemPackage,
} from "./contracts";
import { computeDifficultyEstimate } from "./difficulty";
import {
  aggregateFindings,
  buildDeterministicStableKey,
  buildSemanticStableKey,
  deriveReadiness,
} from "./evidence";
import { runSemanticAudit, type ModelAdapterResult } from "./model";
import { executeIsolatedPython, type RunnerExecutionResult } from "./runner";
import {
  checkComplexityConflict,
  normalizeOutput,
  runDistinctBudgetOracle,
  validateTestInput,
  validateTests,
} from "./validation";

export interface AuditDependencies {
  runModel?: (pkg: ProblemPackage) => Promise<ModelAdapterResult>;
  runCode?: (code: string, stdin: string) => Promise<RunnerExecutionResult>;
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;

  async function next(): Promise<void> {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(workers);
  return results;
}

export async function runAudit(
  rawPkg: ProblemPackage,
  deps: AuditDependencies = {}
): Promise<AuditReport> {
  const startedAt = Date.now();
  const runModel = deps.runModel ?? ((p) => runSemanticAudit(p));
  const runCode = deps.runCode ?? ((code, stdin) => executeIsolatedPython(code, stdin));

  const validatedTests = validateTests(rawPkg.tests, rawPkg.validatorProfile);
  const pkg: ProblemPackage = { ...rawPkg, tests: validatedTests };

  const findings: Finding[] = [];
  const evidence: ExecutionEvidence[] = [];
  const limitations: string[] = [
    "Whitespace token normalization applies to exact-output checks; special judges and interactive tasks are out of scope.",
    "Semantic findings are AI-generated concerns and do not prove algorithmic correctness.",
  ];

  let runnerCallsUsed = 0;
  let truncated = false;

  // Deterministic invalid test reporting
  for (const tc of validatedTests) {
    if (tc.validationStatus === "invalid") {
      findings.push({
        stableKey: buildDeterministicStableKey("edge_cases", tc.id),
        revisionId: pkg.revisionId,
        category: "edge_cases",
        severity: "medium",
        provenance: "verified",
        artifact: "tests",
        title: `Invalid test case "${tc.id}" rejected by input validator`,
        explanation: tc.validationReason ?? "Test input violates problem bounds.",
        correction: "Fix or remove the out-of-bounds test case before execution.",
        evidenceIds: [],
      });
    }
  }

  // Deterministic complexity sanity check (FR-04 / AT-04)
  const complexityCheck = checkComplexityConflict(pkg);
  if (complexityCheck.flagged && complexityCheck.reason) {
    findings.push({
      stableKey: buildDeterministicStableKey("complexity_review", "quadratic-vs-constraints"),
      revisionId: pkg.revisionId,
      category: "complexity_review",
      severity: "high",
      provenance: "concern",
      artifact: "referenceCode",
      title: "Potential O(n^2) complexity conflict against n <= 200,000 constraints",
      explanation: complexityCheck.reason,
      correction: "Replace nested-loop deduplication/search with O(n log n) or O(n) hashing/sorting.",
      evidenceIds: [],
    });
  }

  // Run semantic audit & sample execution in parallel
  const samplePromise = runWithConcurrency(
    pkg.samples,
    PACKAGE_LIMITS.RUNNER_CONCURRENCY,
    async (sample) => {
      if (runnerCallsUsed >= PACKAGE_LIMITS.MAX_RUNNER_CALLS) {
        truncated = true;
        return null;
      }
      runnerCallsUsed++;
      const res = await runCode(pkg.referenceCode, sample.stdin);
      return { sample, res };
    }
  );

  const [modelRes, sampleRuns] = await Promise.all([runModel(pkg), samplePromise]);

  let sampleStatus: CheckResult["status"] = "completed";
  let sampleReason: string | undefined;

  for (const entry of sampleRuns) {
    if (!entry) continue;
    const { sample, res } = entry;
    const evId = `ev-${sample.id}`;

    if (res.status === "unavailable") {
      sampleStatus = "unavailable";
      sampleReason = res.stderrSummary;
      evidence.push({
        id: evId,
        caseId: sample.id,
        input: sample.stdin,
        expected: sample.expectedOutput,
        outcome: "unavailable",
        revisionId: pkg.revisionId,
        stderrSummary: res.stderrSummary,
      });
      continue;
    }

    if (res.status === "service_failure") {
      sampleStatus = sampleStatus === "completed" ? "error" : sampleStatus;
      sampleReason = res.stderrSummary;
      evidence.push({
        id: evId,
        caseId: sample.id,
        input: sample.stdin,
        expected: sample.expectedOutput,
        outcome: "service_failure",
        revisionId: pkg.revisionId,
        stderrSummary: res.stderrSummary,
        durationMs: res.durationMs,
      });
      continue;
    }

    if (res.status === "timeout" || res.status === "runtime_error" || res.status === "compile_error") {
      evidence.push({
        id: evId,
        caseId: sample.id,
        input: sample.stdin,
        expected: sample.expectedOutput,
        actual: res.stdout,
        outcome: res.status,
        runnerStatus: res.runnerStatus,
        submissionId: res.submissionId,
        revisionId: pkg.revisionId,
        stderrSummary: res.stderrSummary,
        durationMs: res.durationMs,
      });
      findings.push({
        stableKey: buildDeterministicStableKey("sample_validation", sample.id),
        revisionId: pkg.revisionId,
        category: "sample_validation",
        severity: "critical",
        provenance: "verified",
        artifact: "referenceCode",
        title: `Reference solution failed on ${sample.id} (${res.status})`,
        explanation: `Isolated execution ended with ${res.status}: ${res.stderrSummary}`,
        correction: "Fix the reference solution so it completes cleanly within time/memory limits.",
        evidenceIds: [evId],
      });
      continue;
    }

    const normActual = normalizeOutput(res.stdout);
    const normExpected = normalizeOutput(sample.expectedOutput);
    const matched = normActual === normExpected;

    evidence.push({
      id: evId,
      caseId: sample.id,
      input: sample.stdin,
      expected: sample.expectedOutput,
      actual: res.stdout,
      outcome: matched ? "match" : "mismatch",
      runnerStatus: res.runnerStatus,
      submissionId: res.submissionId,
      revisionId: pkg.revisionId,
      stderrSummary: res.stderrSummary,
      durationMs: res.durationMs,
    });

    if (!matched) {
      findings.push({
        stableKey: buildDeterministicStableKey("sample_validation", sample.id),
        revisionId: pkg.revisionId,
        category: "sample_validation",
        severity: "critical",
        provenance: "verified",
        artifact: "samples",
        title: `Sample mismatch on ${sample.id}: expected "${normExpected}", got "${normActual}"`,
        explanation:
          "Isolated execution of referenceCode disagreed with sample expectedOutput. This establishes disagreement, not which artifact is wrong.",
        correction: "Inspect both the problem statement/referenceCode and the sample expectedOutput.",
        evidenceIds: [evId],
      });
    }
  }

  // Merge model-proposed inputs if valid under distinct_budget_v1
  const proposedTests = (modelRes.payload?.proposedInputs ?? []).map((p, idx) => {
    const v = validateTestInput(p.stdin, pkg.validatorProfile);
    return {
      id: `model-proposed-${idx + 1}`,
      stdin: p.stdin,
      expectedOutput:
        pkg.validatorProfile === "distinct_budget_v1" && v.valid
          ? runDistinctBudgetOracle(p.stdin) ?? undefined
          : undefined,
      origin: "model_proposed" as const,
      validationStatus: (pkg.validatorProfile === "none"
        ? "unvalidated"
        : v.valid
        ? "valid"
        : "invalid") as "valid" | "invalid" | "unvalidated",
      validationReason: v.reason,
      rationale: p.rationale,
    };
  });

  // Differential testing against supplied candidateCode + oracle (FR-06 / AT-06)
  const validCandidateTests = [
    ...pkg.tests
      .filter((t) => t.validationStatus === "valid")
      .map((t) => ({
        id: t.id,
        stdin: t.stdin,
        expectedOutput:
          t.expectedOutput ??
          (pkg.validatorProfile === "distinct_budget_v1"
            ? runDistinctBudgetOracle(t.stdin) ?? undefined
            : undefined),
      })),
    ...proposedTests
      .filter((t) => t.validationStatus === "valid" && typeof t.expectedOutput === "string")
      .map((t) => ({
        id: t.id,
        stdin: t.stdin,
        expectedOutput: t.expectedOutput!,
      })),
  ].filter((t): t is { id: string; stdin: string; expectedOutput: string } => typeof t.expectedOutput === "string");

  let coverageSummary: CoverageSummary = {
    status: "completed",
    totalValidTests: validCandidateTests.length,
    totalInvalidTests: validatedTests.filter((t) => t.validationStatus === "invalid").length,
    candidateDetected: null,
    truncated: false,
  };

  let coverageCheckStatus: CheckResult["status"] = "completed";
  let coverageReason: string | undefined;

  if (!pkg.candidateCode || pkg.candidateCode.trim().length === 0) {
    coverageReason = "No candidateCode supplied; sample validation only.";
    coverageSummary = { ...coverageSummary, status: "completed", reason: coverageReason };
  } else if (validCandidateTests.length === 0) {
    coverageCheckStatus = "unavailable";
    coverageReason = "No valid tests with independent expected outputs or oracle available.";
    coverageSummary = { ...coverageSummary, status: "unavailable", reason: coverageReason };
  } else {
    let distinguishingCaseId: string | undefined;
    let runnerUnavailable = false;
    let serviceFailure = false;

    for (const test of validCandidateTests) {
      if (runnerCallsUsed >= PACKAGE_LIMITS.MAX_RUNNER_CALLS) {
        truncated = true;
        break;
      }
      runnerCallsUsed++;
      const candRes = await runCode(pkg.candidateCode, test.stdin);
      const evId = `ev-cand-${test.id}`;

      if (candRes.status === "unavailable") {
        runnerUnavailable = true;
        coverageReason = candRes.stderrSummary;
        evidence.push({
          id: evId,
          caseId: test.id,
          candidateId: pkg.candidateLabel ?? "candidate",
          input: test.stdin,
          expected: test.expectedOutput,
          outcome: "unavailable",
          revisionId: pkg.revisionId,
          stderrSummary: candRes.stderrSummary,
        });
        break;
      }

      if (candRes.status === "service_failure") {
        serviceFailure = true;
        coverageReason = candRes.stderrSummary;
        evidence.push({
          id: evId,
          caseId: test.id,
          candidateId: pkg.candidateLabel ?? "candidate",
          input: test.stdin,
          expected: test.expectedOutput,
          outcome: "service_failure",
          revisionId: pkg.revisionId,
          stderrSummary: candRes.stderrSummary,
        });
        continue;
      }

      const normActual = normalizeOutput(candRes.stdout);
      const normExpected = normalizeOutput(test.expectedOutput);
      const isKilled =
        candRes.status === "timeout" ||
        candRes.status === "runtime_error" ||
        candRes.status === "compile_error" ||
        normActual !== normExpected;

      evidence.push({
        id: evId,
        caseId: test.id,
        candidateId: pkg.candidateLabel ?? "candidate",
        input: test.stdin,
        expected: test.expectedOutput,
        actual: candRes.stdout,
        outcome: candRes.status === "completed" ? (isKilled ? "mismatch" : "match") : candRes.status,
        runnerStatus: candRes.runnerStatus,
        submissionId: candRes.submissionId,
        revisionId: pkg.revisionId,
        stderrSummary: candRes.stderrSummary,
        durationMs: candRes.durationMs,
      });

      if (isKilled && !distinguishingCaseId) {
        distinguishingCaseId = test.id;
      }
    }

    if (runnerUnavailable) {
      coverageCheckStatus = "unavailable";
      coverageSummary = {
        ...coverageSummary,
        status: "unavailable",
        reason: coverageReason,
        candidateDetected: null,
        truncated,
      };
    } else if (serviceFailure && !distinguishingCaseId) {
      coverageCheckStatus = "inconclusive";
      coverageSummary = {
        ...coverageSummary,
        status: "inconclusive",
        reason: coverageReason ?? "Runner service failure during candidate evaluation.",
        candidateDetected: null,
        truncated,
      };
    } else {
      coverageCheckStatus = truncated ? "partial" : "completed";
      const detected = Boolean(distinguishingCaseId);
      coverageSummary = {
        status: coverageCheckStatus,
        totalValidTests: validCandidateTests.length,
        totalInvalidTests: validatedTests.filter((t) => t.validationStatus === "invalid").length,
        candidateDetected: detected,
        distinguishingCaseId,
        truncated,
      };

      if (!detected) {
        findings.push({
          stableKey: buildDeterministicStableKey("test_coverage", "candidate-survived"),
          revisionId: pkg.revisionId,
          category: "test_coverage",
          severity: "high",
          provenance: "verified",
          artifact: "tests",
          title: `Weak test suite: "${pkg.candidateLabel ?? "candidate"}" matched expected output on all ${validCandidateTests.length} valid tests`,
          explanation:
            "Differential execution against the supplied candidate found no mismatch on the executed valid suite.",
          correction: "Add a distinguishing valid test case targeting duplicate or edge-case behavior.",
          evidenceIds: evidence.filter((e) => e.candidateId).map((e) => e.id),
        });
      }
    }
  }

  // Process model semantic findings & difficulty (models can only emit `concern`)
  const modelCheckStatus: CheckResult["status"] =
    modelRes.status === "completed"
      ? "completed"
      : modelRes.status === "unavailable"
      ? "unavailable"
      : "error";

  if (modelRes.status === "completed" && modelRes.payload) {
    for (const mf of modelRes.payload.findings) {
      findings.push({
        stableKey: buildSemanticStableKey(mf.category, mf.artifact, mf.excerpt, mf.title),
        revisionId: pkg.revisionId,
        category: mf.category,
        severity: mf.severity,
        provenance: "concern",
        artifact: mf.artifact,
        title: mf.title,
        excerpt: mf.excerpt,
        explanation: mf.explanation,
        correction: mf.correction,
        evidenceIds: [],
      });
    }

    for (const pt of proposedTests) {
      findings.push({
        stableKey: buildDeterministicStableKey("edge_cases", pt.id),
        revisionId: pkg.revisionId,
        category: "edge_cases",
        severity: "low",
        provenance: "concern",
        artifact: "tests",
        title: `Model-proposed input (${pt.validationStatus})`,
        excerpt: pt.stdin.slice(0, 120),
        explanation: `${pt.rationale}${pt.validationReason ? ` Validator: ${pt.validationReason}` : ""}`,
        correction: "Review and add to the test suite if valid for the problem domain.",
        evidenceIds: [],
      });
    }
  } else {
    limitations.push(`Semantic AI audit ${modelRes.status}: ${modelRes.reason ?? "unavailable"}`);
  }

  if (sampleStatus !== "completed") {
    limitations.push(`Sample execution ${sampleStatus}: ${sampleReason ?? "runner unavailable"}`);
  }

  const difficulty = computeDifficultyEstimate(
    modelRes.payload?.difficultyFactors,
    modelRes.reason
  );

  const checks: CheckResult[] = [
    {
      id: "statement_consistency",
      label: "Statement Consistency",
      ps3Capability: "Statement consistency",
      status: modelCheckStatus,
      reason: modelRes.reason,
    },
    {
      id: "difficulty_estimation",
      label: "Difficulty Estimation & Rationale",
      ps3Capability: "Difficulty estimation and justification",
      status: difficulty.status === "available" ? "completed" : modelCheckStatus,
      reason: difficulty.reason,
    },
    {
      id: "sample_validation",
      label: "Sample Validation",
      ps3Capability: "Sample validation",
      status: sampleStatus,
      reason: sampleReason,
    },
    {
      id: "complexity_review",
      label: "Constraints & Complexity",
      ps3Capability: "Constraint and complexity verification",
      status:
        modelCheckStatus === "completed"
          ? "completed"
          : complexityCheck.flagged
          ? "partial"
          : modelCheckStatus,
      reason: modelRes.reason,
    },
    {
      id: "editorial_audit",
      label: "Editorial Verification",
      ps3Capability: "Editorial verification",
      status: modelCheckStatus,
      reason: modelRes.reason,
    },
    {
      id: "edge_cases",
      label: "Edge-Case Identification",
      ps3Capability: "Edge-case identification",
      status:
        modelCheckStatus === "completed"
          ? "completed"
          : validatedTests.length > 0
          ? "partial"
          : modelCheckStatus,
      reason: modelRes.reason,
    },
    {
      id: "test_coverage",
      label: "Test Coverage Auditing",
      ps3Capability: "Test coverage auditing",
      status: coverageCheckStatus,
      reason: coverageReason,
    },
    {
      id: "unintended_paths",
      label: "Unintended Solution Paths",
      ps3Capability: "Unintended solution paths",
      status: modelCheckStatus,
      reason: modelRes.reason,
    },
    {
      id: "unified_report",
      label: "Unified Review Report",
      ps3Capability: "Unified review reporting",
      status: "completed",
      durationMs: Date.now() - startedAt,
    },
  ];

  const aggregated = aggregateFindings(findings, pkg);
  const readiness = deriveReadiness(aggregated, checks);

  return {
    id: `report-${pkg.revisionId}-${Date.now()}`,
    revisionId: pkg.revisionId,
    timestamp: new Date().toISOString(),
    checks,
    findings: aggregated,
    difficulty,
    evidence,
    coverageSummary,
    readiness,
    limitations,
  };
}
