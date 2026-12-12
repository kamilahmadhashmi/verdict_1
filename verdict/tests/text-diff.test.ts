import { describe, expect, it } from "vitest";
import { compareText } from "../lib/text-diff";

describe("evidence text comparison", () => {
  it("highlights changed numeric tokens without losing whitespace", () => {
    const result = compareText("answer 3\n", "answer 2\n");
    expect(result.changes).toEqual([
      { kind: "same", text: "answer " },
      { kind: "removed", text: "3" },
      { kind: "added", text: "2" },
      { kind: "same", text: "\n" },
    ]);
  });

  it.each([
    ["", "hello"], ["hello", ""], ["a a b", "a b a"],
    ["café ≤ 3", "café ≤ 4"], ["x\r\ny", "x\ny"], ["same", "same"],
  ])("preserves both complete inputs for %j and %j", (previous, current) => {
    const { changes } = compareText(previous, current);
    expect(changes.filter(part => part.kind !== "added").map(part => part.text).join("")).toBe(previous);
    expect(changes.filter(part => part.kind !== "removed").map(part => part.text).join("")).toBe(current);
  });

  it("bounds detailed comparison for many tokens and large unbroken text", () => {
    for (const previous of ["word ".repeat(300), "x".repeat(9000)]) {
      const result = compareText(previous, "replacement");
      expect(result.coarse).toBe(true);
      expect(result.changes).toEqual([
        { kind: "removed", text: previous },
        { kind: "added", text: "replacement" },
      ]);
    }
  });
});
