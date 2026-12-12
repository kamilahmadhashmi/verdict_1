import { createHash } from "node:crypto";
import type {
  ArtifactType,
  AuditReport,
  CheckResult,
  Finding,
  ProblemPackage,
  ReadinessStatus,
} from "./contracts";
import { isExcerptAnchored, normalizeExcerpt } from "./validation";

const SEVERITY_ORDER: Record<Finding["severity"], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/**
 * Generates server-side stableKey for findings (v3.0 §6):
 * - Semantic: category + ":" + artifact + ":" + sha256(normalized excerpt)
 *   (falls back to normalized title if excerpt is absent; never hashes explanation prose)
 * - Deterministic: category + ":" + caseId
 */
export function buildSemanticStableKey(
  category: string,
  artifact: ArtifactType,
  excerpt: string | undefined,
  title: string
): string {
  const source = excerpt && normalizeExcerpt(excerpt).length > 0 ? excerpt : title;
  const hash = createHash("sha256").update(normalizeExcerpt(source)).digest("hex").slice(0, 16);
  return `${category}:${artifact}:${hash}`;
}

export function buildDeterministicStableKey(category: string, caseId: string): string {
  return `${category}:${caseId}`;
}

export function aggregateFindings(
  rawFindings: Finding[],
  pkg: ProblemPackage
): Finding[] {
  const seen = new Set<string>();
  const normalized: Finding[] = [];

  for (const f of rawFindings) {
    if (seen.has(f.stableKey)) continue;
    seen.add(f.stableKey);

    const excerptAnchored = f.excerpt
      ? isExcerptAnchored(f.excerpt, pkg)
      : undefined;

    normalized.push({
      ...f,
      revisionId: pkg.revisionId,
      excerptAnchored,
    });
  }

  return normalized.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

export function deriveReadiness(
  findings: Finding[],
  checks: CheckResult[]
): ReadinessStatus {
  const hasVerifiedBlocker = findings.some(
    (f) => f.provenance === "verified" && (f.severity === "critical" || f.severity === "high")
  );
  if (hasVerifiedBlocker) {
    return "blocked";
  }

  const hasIncompleteCheck = checks.some((c) => c.status !== "completed");
  const hasUnresolvedFinding = findings.length > 0;
  if (hasIncompleteCheck || hasUnresolvedFinding) {
    return "needs_review";
  }

  return "ready_for_review";
}

export interface RevisionComparison {
  prevRevisionId: string;
  currRevisionId: string;
  resolved: Finding[];
  persistent: Finding[];
  newFindings: Finding[];
  uncertain: Finding[];
}

/**
 * Compares two audit reports by stableKey (FR-08 / AT-08).
 * - Deterministic mismatch resolves only when the corresponding check succeeded.
 * - Paraphrased semantic findings with unchanged excerpts retain stableKey -> persistent.
 * - Semantic findings whose excerpt vanished after an artifact edit (and were not reproduced) -> uncertain.
 */
export function compareRevisions(
  prevReport: AuditReport,
  currReport: AuditReport,
  currPkg?: ProblemPackage
): RevisionComparison {
  const prevMap = new Map(prevReport.findings.map((f) => [f.stableKey, f]));
  const currMap = new Map(currReport.findings.map((f) => [f.stableKey, f]));
  const currChecks = new Map(currReport.checks.map((c) => [c.id, c]));

  const resolved: Finding[] = [];
  const persistent: Finding[] = [];
  const newFindings: Finding[] = [];
  const uncertain: Finding[] = [];

  for (const [key, prevFinding] of prevMap.entries()) {
    if (currMap.has(key)) {
      persistent.push(currMap.get(key)!);
      continue;
    }

    if (prevFinding.provenance === "verified") {
      const check = currChecks.get(prevFinding.category);
      if (check && check.status === "completed") {
        resolved.push(prevFinding);
      } else {
        uncertain.push(prevFinding);
      }
      continue;
    }

    // Semantic finding disappeared: if its excerpt is no longer anchored in currPkg, mark uncertain
    if (prevFinding.excerpt && currPkg && !isExcerptAnchored(prevFinding.excerpt, currPkg)) {
      uncertain.push(prevFinding);
    } else if (currChecks.get(prevFinding.category)?.status === "completed") {
      resolved.push(prevFinding);
    } else {
      uncertain.push(prevFinding);
    }
  }

  for (const [key, currFinding] of currMap.entries()) {
    if (!prevMap.has(key)) {
      newFindings.push(currFinding);
    }
  }

  return {
    prevRevisionId: prevReport.revisionId,
    currRevisionId: currReport.revisionId,
    resolved,
    persistent,
    newFindings,
    uncertain,
  };
}
