import type { ProblemPackage, TestCase } from "./contracts";

/**
 * Whitespace token normalization for supported integer/text outputs.
 */
export function normalizeOutput(text: string): string {
  return text.replace(/\r\n/g, "\n").trim().split(/\s+/).filter(Boolean).join(" ");
}

export interface ValidationOutcome {
  valid: boolean;
  reason?: string;
}

/**
 * Validates input against `distinct_budget_v1`:
 * Line 1: n B (1 <= n <= 200000, 0 <= B <= 10^14)
 * Line 2: n integers a_i (1 <= a_i <= 10^9)
 */
export function validateTestInput(
  stdin: string,
  profile: ProblemPackage["validatorProfile"]
): ValidationOutcome {
  if (profile === "none") {
    return {
      valid: false,
      reason: "No deterministic input validator configured; treated as unvalidated suggestion.",
    };
  }

  const normalized = stdin.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return { valid: false, reason: "Input is empty." };
  }

  const lines = normalized.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length !== 2) {
    return {
      valid: false,
      reason: `Expected 2 non-empty lines (n B on line 1, prices on line 2), got ${lines.length}.`,
    };
  }

  const header = lines[0].split(/\s+/);
  if (header.length !== 2 || !/^\d+$/.test(header[0]) || !/^\d+$/.test(header[1])) {
    return { valid: false, reason: `Line 1 must be two non-negative integers (n B), got "${lines[0]}".` };
  }

  const n = Number(header[0]);
  const budget = Number(header[1]);
  if (!Number.isSafeInteger(n) || n < 1 || n > 200_000) {
    return { valid: false, reason: `n=${n} is out of bounds [1, 200000].` };
  }
  if (!Number.isSafeInteger(budget) || budget < 0 || budget > 1e14) {
    return { valid: false, reason: `B=${budget} is out of bounds [0, 10^14].` };
  }

  const tokens = lines[1].split(/\s+/);
  if (tokens.length !== n) {
    return { valid: false, reason: `Expected ${n} prices on line 2, got ${tokens.length}.` };
  }

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!/^\d+$/.test(tok)) {
      return { valid: false, reason: `Price "${tok}" at index ${i} is not a positive integer.` };
    }
    const val = Number(tok);
    if (!Number.isSafeInteger(val) || val < 1 || val > 1_000_000_000) {
      return { valid: false, reason: `Price ${val} at index ${i} is out of bounds [1, 10^9].` };
    }
  }

  return { valid: true };
}

/**
 * Independent small-domain oracle for `distinct_budget_v1` (n <= 12).
 * Enumerates subsets of distinct prices within budget B (SRS Part III §4).
 */
export function runDistinctBudgetOracle(stdin: string): string | null {
  const check = validateTestInput(stdin, "distinct_budget_v1");
  if (!check.valid) return null;

  const lines = stdin.replace(/\r\n/g, "\n").trim().split("\n").map((l) => l.trim()).filter(Boolean);
  const [, rawB] = lines[0].split(/\s+/);
  const budget = Number(rawB);
  const prices = Array.from(new Set(lines[1].split(/\s+/).map(Number)));
  if (prices.length > 12) {
    return null;
  }

  let best = 0;
  const totalMasks = 1 << prices.length;
  for (let mask = 1; mask < totalMasks; mask++) {
    let cost = 0;
    let count = 0;
    for (let i = 0; i < prices.length; i++) {
      if (mask & (1 << i)) {
        cost += prices[i];
        count++;
      }
    }
    if (cost <= budget && count > best) {
      best = count;
    }
  }
  return String(best);
}

export function validateTests(
  tests: TestCase[],
  profile: ProblemPackage["validatorProfile"]
): TestCase[] {
  return tests.map((tc) => {
    const res = validateTestInput(tc.stdin, profile);
    if (profile === "none") {
      return { ...tc, validationStatus: "unvalidated", validationReason: res.reason };
    }
    return {
      ...tc,
      validationStatus: res.valid ? "valid" : "invalid",
      validationReason: res.reason,
    };
  });
}

export function normalizeExcerpt(text: string): string {
  return text.normalize("NFC").trim().replace(/\s+/g, " ");
}

export function isExcerptAnchored(
  excerpt: string | undefined,
  pkg: Pick<ProblemPackage, "title" | "statement" | "constraints" | "editorial" | "referenceCode">
): boolean {
  if (!excerpt) return false;
  const needle = normalizeExcerpt(excerpt);
  if (needle.length < 4) return false;
  const haystack = [pkg.title, pkg.statement, pkg.constraints, pkg.editorial, pkg.referenceCode]
    .map(normalizeExcerpt)
    .join("\n");
  return haystack.includes(needle);
}

/**
 * Deterministic complexity sanity check (FR-04 / AT-04):
 * Flags nested-loop / O(n^2) signals when n up to 200,000 is stated.
 */
export function checkComplexityConflict(pkg: ProblemPackage): {
  flagged: boolean;
  reason?: string;
} {
  const highN = /200\s*000|2e5|10\^5/i.test(pkg.constraints);
  const quadraticSignal =
    /O\(\s*n\s*(\^2|\*\*2|\*\s*n)\s*\)/i.test(pkg.intendedComplexity) ||
    /(for\s+\w+\s+in\s+.*\n\s+for\s+\w+\s+in\s+)/m.test(pkg.referenceCode);

  if (highN && quadraticSignal) {
    return {
      flagged: true,
      reason:
        "Constraints allow n up to 200,000 while reference code or intended complexity indicates quadratic O(n^2) growth (~4e10 operations), posing a likely time-limit risk (not a measured timeout).",
    };
  }
  return { flagged: false };
}

export function computePackageRevision(
  pkg: Omit<ProblemPackage, "revisionId">
): string {
  const canonical = JSON.stringify({
    id: pkg.id,
    title: pkg.title,
    statement: pkg.statement,
    constraints: pkg.constraints,
    intendedAlgorithm: pkg.intendedAlgorithm,
    intendedComplexity: pkg.intendedComplexity,
    language: pkg.language,
    referenceCode: pkg.referenceCode,
    editorial: pkg.editorial,
    samples: pkg.samples,
    tests: pkg.tests.map((t) => ({ id: t.id, stdin: t.stdin, expectedOutput: t.expectedOutput })),
    candidateCode: pkg.candidateCode ?? "",
    oracleCode: pkg.oracleCode ?? "",
    validatorProfile: pkg.validatorProfile,
  });

  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < canonical.length; i++) {
    const ch = canonical.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `rev-${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}
