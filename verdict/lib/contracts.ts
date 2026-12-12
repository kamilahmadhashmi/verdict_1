import { z } from "zod";

export const PACKAGE_LIMITS = {
  MAX_TITLE_LEN: 200,
  MAX_STATEMENT_LEN: 20_000,
  MAX_CONSTRAINTS_LEN: 5_000,
  MAX_ALGORITHM_LEN: 2_000,
  MAX_COMPLEXITY_LEN: 500,
  MAX_EDITORIAL_LEN: 20_000,
  MAX_SOURCE_BYTES: 16_384, // 16 KiB per source
  MAX_SAMPLES: 10,
  MAX_TESTS: 20,
  MAX_IO_BYTES: 4096,
  MAX_PAYLOAD_BYTES: 65_536, // 64 KiB total package
  MAX_RUNNER_CALLS: 12,
  RUNNER_CONCURRENCY: 2,
} as const;

export const SeveritySchema = z.enum(["critical", "high", "medium", "low"]);
export type Severity = z.infer<typeof SeveritySchema>;

export const FindingProvenanceSchema = z.enum(["verified", "concern", "unavailable"]);
export type FindingProvenance = z.infer<typeof FindingProvenanceSchema>;

export const CheckStatusSchema = z.enum([
  "completed",
  "partial",
  "unavailable",
  "inconclusive",
  "error",
]);
export type CheckStatus = z.infer<typeof CheckStatusSchema>;

export const ReadinessStatusSchema = z.enum([
  "blocked",
  "needs_review",
  "ready_for_review",
]);
export type ReadinessStatus = z.infer<typeof ReadinessStatusSchema>;

export const ArtifactTypeSchema = z.enum([
  "statement",
  "constraints",
  "samples",
  "referenceCode",
  "editorial",
  "tests",
  "candidateCode",
  "oracleCode",
  "system",
]);
export type ArtifactType = z.infer<typeof ArtifactTypeSchema>;

export const ExecutionOutcomeSchema = z.enum([
  "match",
  "mismatch",
  "runtime_error",
  "timeout",
  "compile_error",
  "service_failure",
  "unavailable",
]);
export type ExecutionOutcome = z.infer<typeof ExecutionOutcomeSchema>;

function boundedString(max: number, label: string, min = 0) {
  return z
    .string()
    .min(min, `${label} is required`)
    .max(max, `${label} exceeds ${max} characters`);
}

function boundedUtf8(maxBytes: number, label: string, min = 0) {
  return z
    .string()
    .min(min, `${label} is required`)
    .refine(
      (val) => new TextEncoder().encode(val).length <= maxBytes,
      `${label} exceeds ${maxBytes} bytes`
    );
}

export const SampleCaseSchema = z.object({
  id: boundedString(64, "Sample ID", 1),
  stdin: boundedUtf8(PACKAGE_LIMITS.MAX_IO_BYTES, "Sample stdin"),
  expectedOutput: boundedUtf8(PACKAGE_LIMITS.MAX_IO_BYTES, "Sample expectedOutput"),
});
export type SampleCase = z.infer<typeof SampleCaseSchema>;

export const TestCaseSchema = z.object({
  id: boundedString(64, "Test ID", 1),
  stdin: boundedUtf8(PACKAGE_LIMITS.MAX_IO_BYTES, "Test stdin"),
  expectedOutput: boundedUtf8(PACKAGE_LIMITS.MAX_IO_BYTES, "Test expectedOutput").optional(),
  origin: z.enum(["manual", "fixture", "model_proposed"]).default("manual"),
  validationStatus: z.enum(["valid", "invalid", "unvalidated"]).default("unvalidated"),
  validationReason: z.string().max(500).optional(),
});
export type TestCase = z.infer<typeof TestCaseSchema>;

export const ProblemPackageSchema = z.object({
  id: boundedString(64, "Package ID", 1),
  revisionId: boundedString(128, "Revision ID", 1),
  title: boundedString(PACKAGE_LIMITS.MAX_TITLE_LEN, "Title", 1),
  statement: boundedString(PACKAGE_LIMITS.MAX_STATEMENT_LEN, "Statement", 1),
  constraints: boundedString(PACKAGE_LIMITS.MAX_CONSTRAINTS_LEN, "Constraints", 1),
  intendedAlgorithm: boundedString(PACKAGE_LIMITS.MAX_ALGORITHM_LEN, "Intended algorithm").default(""),
  intendedComplexity: boundedString(PACKAGE_LIMITS.MAX_COMPLEXITY_LEN, "Intended complexity").default(""),
  language: z.literal("python3").default("python3"),
  referenceCode: boundedUtf8(PACKAGE_LIMITS.MAX_SOURCE_BYTES, "Reference code", 1),
  editorial: boundedString(PACKAGE_LIMITS.MAX_EDITORIAL_LEN, "Editorial", 1),
  samples: z
    .array(SampleCaseSchema)
    .min(1, "At least 1 sample case is required")
    .max(PACKAGE_LIMITS.MAX_SAMPLES, `At most ${PACKAGE_LIMITS.MAX_SAMPLES} samples allowed`),
  tests: z
    .array(TestCaseSchema)
    .max(PACKAGE_LIMITS.MAX_TESTS, `At most ${PACKAGE_LIMITS.MAX_TESTS} tests allowed`)
    .default([]),
  candidateCode: boundedUtf8(PACKAGE_LIMITS.MAX_SOURCE_BYTES, "Candidate code").optional(),
  candidateLabel: boundedString(120, "Candidate label").optional(),
  oracleCode: boundedUtf8(PACKAGE_LIMITS.MAX_SOURCE_BYTES, "Oracle code").optional(),
  fixtureKey: z.string().max(64).optional(),
  validatorProfile: z.enum(["none", "distinct_budget_v1"]).default("none"),
});
export type ProblemPackage = z.infer<typeof ProblemPackageSchema>;

// Drafts may be incomplete or exceed submission limits while the author edits.
// Keep structural validation separate from the stricter audit contract.
export const ProblemDraftSchema = ProblemPackageSchema.extend({
  title: z.string(),
  statement: z.string(),
  constraints: z.string(),
  intendedAlgorithm: z.string(),
  intendedComplexity: z.string(),
  referenceCode: z.string(),
  editorial: z.string(),
  candidateCode: z.string().optional(),
  candidateLabel: z.string().optional(),
  oracleCode: z.string().optional(),
  samples: z.array(SampleCaseSchema.extend({ stdin: z.string(), expectedOutput: z.string() })),
  tests: z.array(TestCaseSchema.extend({ stdin: z.string(), expectedOutput: z.string().optional() })),
});

export const DifficultyFactorKeySchema = z.enum([
  "reasoning",
  "concepts",
  "implementation",
  "mathematics",
  "edgeCases",
]);
export type DifficultyFactorKey = z.infer<typeof DifficultyFactorKeySchema>;

export const DifficultyFactorSchema = z.object({
  key: DifficultyFactorKeySchema,
  label: z.string(),
  weight: z.number(),
  score: z.number().int().min(0).max(100),
  justification: z.string().min(1).max(600),
});
export type DifficultyFactor = z.infer<typeof DifficultyFactorSchema>;

export const DifficultyEstimateSchema = z.object({
  status: z.enum(["available", "unavailable"]),
  reason: z.string().optional(),
  factors: z.array(DifficultyFactorSchema).optional(),
  weightedScore: z.number().optional(),
  centre: z.number().int().optional(),
  range: z.tuple([z.number().int(), z.number().int()]).optional(),
  uncertainty: z.string().optional(),
  limitations: z.string().optional(),
});
export type DifficultyEstimate = z.infer<typeof DifficultyEstimateSchema>;

export const ExecutionEvidenceSchema = z.object({
  id: z.string(),
  caseId: z.string(),
  candidateId: z.string().optional(),
  input: z.string(),
  expected: z.string().optional(),
  actual: z.string().optional(),
  outcome: ExecutionOutcomeSchema,
  runnerStatus: z.string().optional(),
  submissionId: z.string().optional(),
  revisionId: z.string(),
  stderrSummary: z.string().optional(),
  durationMs: z.number().optional(),
});
export type ExecutionEvidence = z.infer<typeof ExecutionEvidenceSchema>;

export const FindingSchema = z.object({
  stableKey: z.string(),
  revisionId: z.string(),
  category: z.string(),
  severity: SeveritySchema,
  provenance: FindingProvenanceSchema,
  artifact: ArtifactTypeSchema,
  title: z.string(),
  excerpt: z.string().optional(),
  excerptAnchored: z.boolean().optional(),
  explanation: z.string(),
  correction: z.string(),
  evidenceIds: z.array(z.string()),
});
export type Finding = z.infer<typeof FindingSchema>;

export const CheckResultSchema = z.object({
  id: z.string(),
  label: z.string(),
  ps3Capability: z.string(),
  status: CheckStatusSchema,
  reason: z.string().optional(),
  durationMs: z.number().optional(),
});
export type CheckResult = z.infer<typeof CheckResultSchema>;

export const CoverageSummarySchema = z.object({
  status: CheckStatusSchema,
  reason: z.string().optional(),
  totalValidTests: z.number().int().min(0),
  totalInvalidTests: z.number().int().min(0),
  candidateDetected: z.boolean().nullable(),
  distinguishingCaseId: z.string().optional(),
  truncated: z.boolean().default(false),
});
export type CoverageSummary = z.infer<typeof CoverageSummarySchema>;

export const AuditReportSchema = z.object({
  id: z.string(),
  revisionId: z.string(),
  timestamp: z.string(),
  checks: z.array(CheckResultSchema),
  findings: z.array(FindingSchema),
  difficulty: DifficultyEstimateSchema,
  evidence: z.array(ExecutionEvidenceSchema),
  coverageSummary: CoverageSummarySchema,
  readiness: ReadinessStatusSchema,
  limitations: z.array(z.string()),
});
export type AuditReport = z.infer<typeof AuditReportSchema>;

export const ModelFindingItemSchema = z.object({
  category: z.enum([
    "statement_consistency",
    "complexity_review",
    "editorial_audit",
    "edge_cases",
    "unintended_paths",
  ]),
  severity: SeveritySchema,
  artifact: ArtifactTypeSchema,
  title: z.string().min(1).max(200),
  excerpt: z.string().max(400).optional(),
  explanation: z.string().min(1).max(2000),
  correction: z.string().min(1).max(1000),
});

export const ModelAuditPayloadSchema = z.object({
  findings: z.array(ModelFindingItemSchema).max(25),
  proposedInputs: z
    .array(
      z.object({
        stdin: z.string().max(PACKAGE_LIMITS.MAX_IO_BYTES),
        rationale: z.string().min(1).max(500),
      })
    )
    .max(4)
    .default([]),
  difficultyFactors: z
    .object({
      reasoning: z.object({
        score: z.number().int().min(0).max(100),
        justification: z.string().min(1).max(400),
      }),
      concepts: z.object({
        score: z.number().int().min(0).max(100),
        justification: z.string().min(1).max(400),
      }),
      implementation: z.object({
        score: z.number().int().min(0).max(100),
        justification: z.string().min(1).max(400),
      }),
      mathematics: z.object({
        score: z.number().int().min(0).max(100),
        justification: z.string().min(1).max(400),
      }),
      edgeCases: z.object({
        score: z.number().int().min(0).max(100),
        justification: z.string().min(1).max(400),
      }),
    })
    .optional(),
});
export type ModelAuditPayload = z.infer<typeof ModelAuditPayloadSchema>;
