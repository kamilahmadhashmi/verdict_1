import { describe, expect, it } from "vitest";
import { ProblemDraftSchema, ProblemPackageSchema } from "@/lib/contracts";
import { DEMO_FIXTURES } from "@/fixtures";

const fixture = DEMO_FIXTURES["distinct-budget-defective"].pkg;

describe("draft restoration", () => {
  it("preserves incomplete work without weakening audit validation", () => {
    const draft = { ...fixture, statement: "", referenceCode: "", samples: [] };
    expect(ProblemDraftSchema.parse(draft)).toEqual(draft);
    expect(ProblemPackageSchema.safeParse(draft).success).toBe(false);
  });
  it("rejects broken collection shapes before the editor renders", () => {
    expect(ProblemDraftSchema.safeParse({ title: "Damaged" }).success).toBe(false);
    expect(ProblemDraftSchema.safeParse({ ...fixture, tests: [null] }).success).toBe(false);
    expect(ProblemDraftSchema.safeParse({ ...fixture, samples: "bad" }).success).toBe(false);
  });
  it("preserves over-limit edits so users can correct them", () => {
    const draft = { ...fixture, title: "x".repeat(201) };
    expect(ProblemDraftSchema.parse(draft).title.length).toBe(201);
    expect(ProblemPackageSchema.safeParse(draft).success).toBe(false);
  });
});
