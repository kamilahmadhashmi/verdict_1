import type { ProblemPackage } from "./contracts";
import { checkComplexityConflict, validateTests } from "./validation";

export interface PreflightIssue {
  id: string;
  severity: "high" | "medium";
  artifact: "tests" | "referenceCode";
  message: string;
}

/**
 * Instant client-side pre-flight diagnostics (no network call, no code execution).
 */
export function runClientPreflight(pkg: ProblemPackage): PreflightIssue[] {
  const issues: PreflightIssue[] = [];

  const validated = validateTests(pkg.tests, pkg.validatorProfile);
  for (const tc of validated) {
    if (tc.validationStatus === "invalid") {
      issues.push({
        id: `pre-test-${tc.id}`,
        severity: "medium",
        artifact: "tests",
        message: `Test "${tc.id}" fails ${pkg.validatorProfile}: ${tc.validationReason ?? "out of bounds"}`,
      });
    }
  }

  const complexity = checkComplexityConflict(pkg);
  if (complexity.flagged && complexity.reason) {
    issues.push({
      id: "pre-complexity",
      severity: "high",
      artifact: "referenceCode",
      message: complexity.reason,
    });
  }

  return issues;
}
