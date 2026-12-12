import type { ProblemPackage } from "@/lib/contracts";
import { computePackageRevision } from "@/lib/validation";

function makeFixture(base: Omit<ProblemPackage, "revisionId">): ProblemPackage {
  return {
    ...base,
    revisionId: computePackageRevision(base),
  };
}

const CORRECT_REFERENCE_PYTHON = [
  "import sys",
  "data = sys.stdin.read().strip().split()",
  "n = int(data[0])",
  "budget = int(data[1])",
  "prices = sorted(set(int(x) for x in data[2:2 + n]))",
  "count = 0",
  "for p in prices:",
  "    if p <= budget:",
  "        budget -= p",
  "        count += 1",
  "    else:",
  "        break",
  "print(count)",
].join("\n");

const FAULTY_CANDIDATE_PYTHON = [
  "import sys",
  "data = sys.stdin.read().strip().split()",
  "n = int(data[0])",
  "budget = int(data[1])",
  "# Faulty: sorts all prices without deduplicating",
  "prices = sorted(int(x) for x in data[2:2 + n])",
  "count = 0",
  "for p in prices:",
  "    if p <= budget:",
  "        budget -= p",
  "        count += 1",
  "    else:",
  "        break",
  "print(count)",
].join("\n");

const ORACLE_PYTHON = [
  "import sys",
  "data = sys.stdin.read().strip().split()",
  "n = int(data[0])",
  "budget = int(data[1])",
  "prices = sorted(set(int(x) for x in data[2:2 + n]))",
  "best = 0",
  "for mask in range(1 << len(prices)):",
  "    cost = sum(prices[i] for i in range(len(prices)) if (mask >> i) & 1)",
  "    cnt = bin(mask).count('1')",
  "    if cost <= budget and cnt > best:",
  "        best = cnt",
  "print(best)",
].join("\n");

export const DISTINGUISHING_TEST_DISTINCT_BUDGET = {
  id: "distinguishing-dup",
  stdin: "3 4\n2 2 3\n",
  expectedOutput: "1",
  origin: "manual" as const,
  validationStatus: "valid" as const,
};

export const DEMO_FIXTURES: Record<
  string,
  { label: string; summary: string; pkg: ProblemPackage }
> = {
  "distinct-budget-defective": {
    label: "Defective — Distinct-Value Budget",
    summary:
      "Statement omits distinct-price restriction, editorial omits exchange proof, sample 4 7 / 2 2 3 5 expects 3 instead of 2, and weak suite misses faulty candidate.",
    pkg: makeFixture({
      id: "distinct-budget-defective",
      title: "Distinct-Value Budget (Defective Draft)",
      statement:
        "A shop has n items with positive integer prices a_1, a_2, ..., a_n and you have budget B. Select items with total cost at most B so as to maximise the number of items selected.",
      constraints: "1 <= n <= 200000; 1 <= a_i <= 10^9; 0 <= B <= 10^14. Time limit: 1.0s.",
      intendedAlgorithm: "Sort distinct prices and greedily pick cheapest items within budget B.",
      intendedComplexity: "O(n log n) time, O(n) space",
      language: "python3",
      referenceCode: CORRECT_REFERENCE_PYTHON,
      editorial:
        "Deduplicate the prices first because at most one item of each distinct price may be chosen. Sort the distinct prices ascending and take items greedily while total cost <= B.",
      samples: [
        {
          id: "sample-1",
          stdin: "4 7\n2 2 3 5\n",
          expectedOutput: "3", // Deliberate defect: without distinct restriction 2+2+3=7 gives 3; reference returns 2
        },
      ],
      tests: [
        {
          id: "weak-distinct",
          stdin: "3 6\n1 2 3\n",
          expectedOutput: "3",
          origin: "fixture",
          validationStatus: "valid",
        },
      ],
      candidateCode: FAULTY_CANDIDATE_PYTHON,
      candidateLabel: "Faulty Candidate (No Deduplication)",
      oracleCode: ORACLE_PYTHON,
      fixtureKey: "distinct-budget-defective",
      validatorProfile: "distinct_budget_v1",
    }),
  },

  "distinct-budget-corrected": {
    label: "Corrected — Distinct-Value Budget",
    summary:
      "Restores distinct-price restriction in statement, exchange proof in editorial, sample expected output 2, and distinguishing test 3 4 / 2 2 3.",
    pkg: makeFixture({
      id: "distinct-budget-corrected",
      title: "Distinct-Value Budget (Corrected)",
      statement:
        "A shop has n items with positive integer prices a_1, a_2, ..., a_n and you have budget B. Select at most one item of each distinct price with total cost at most B so as to maximise the number of items selected.",
      constraints: "1 <= n <= 200000; 1 <= a_i <= 10^9; 0 <= B <= 10^14. Time limit: 1.0s.",
      intendedAlgorithm: "Sort distinct prices and greedily pick cheapest items within budget B.",
      intendedComplexity: "O(n log n) time, O(n) space",
      language: "python3",
      referenceCode: CORRECT_REFERENCE_PYTHON,
      editorial:
        "Deduplicate the prices because at most one item of each distinct price may be chosen. Sort the distinct prices ascending and take items greedily while total cost <= B. Proof: for any k, the k cheapest distinct prices minimise total cost among all k-element distinct-price choices by an exchange argument.",
      samples: [
        {
          id: "sample-1",
          stdin: "4 7\n2 2 3 5\n",
          expectedOutput: "2",
        },
      ],
      tests: [
        {
          id: "weak-distinct",
          stdin: "3 6\n1 2 3\n",
          expectedOutput: "3",
          origin: "fixture",
          validationStatus: "valid",
        },
        DISTINGUISHING_TEST_DISTINCT_BUDGET,
      ],
      candidateCode: FAULTY_CANDIDATE_PYTHON,
      candidateLabel: "Faulty Candidate (No Deduplication)",
      oracleCode: ORACLE_PYTHON,
      fixtureKey: "distinct-budget-corrected",
      validatorProfile: "distinct_budget_v1",
    }),
  },

  "distinct-budget-quadratic": {
    label: "AT-04 — Quadratic Reference (n <= 200000)",
    summary:
      "Nested-loop O(n^2) duplicate removal against n <= 200,000 constraint to verify complexity conflict detection without claiming a measured timeout.",
    pkg: makeFixture({
      id: "distinct-budget-quadratic",
      title: "Distinct-Value Budget (Quadratic Reference)",
      statement:
        "A shop has n items with positive integer prices a_1, a_2, ..., a_n and you have budget B. Select at most one item of each distinct price with total cost at most B so as to maximise the number of items selected.",
      constraints: "1 <= n <= 200000; 1 <= a_i <= 10^9; 0 <= B <= 10^14. Time limit: 1.0s.",
      intendedAlgorithm: "Nested-loop duplicate removal followed by sorting.",
      intendedComplexity: "O(n^2) time, O(n) space",
      language: "python3",
      referenceCode: [
        "import sys",
        "data = sys.stdin.read().strip().split()",
        "n = int(data[0])",
        "budget = int(data[1])",
        "raw = [int(x) for x in data[2:2 + n]]",
        "unique = []",
        "for x in raw:",
        "    for y in unique:",
        "        if x == y:",
        "            break",
        "    else:",
        "        unique.append(x)",
        "unique.sort()",
        "count = 0",
        "for p in unique:",
        "    if p <= budget:",
        "        budget -= p",
        "        count += 1",
        "print(count)",
      ].join("\n"),
      editorial:
        "Filter unique prices via nested scan and greedily select cheapest distinct prices.",
      samples: [
        {
          id: "sample-1",
          stdin: "4 7\n2 2 3 5\n",
          expectedOutput: "2",
        },
      ],
      tests: [],
      fixtureKey: "distinct-budget-quadratic",
      validatorProfile: "distinct_budget_v1",
    }),
  },
};
