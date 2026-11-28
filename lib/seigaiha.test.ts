import { describe, expect, it } from "vitest";
import { seigaihaArcs } from "@/lib/seigaiha";

describe("seigaihaArcs", () => {
  it("draws three concentric arcs per position", () => {
    const arcs = seigaihaArcs(20, 0, 10);

    expect(arcs).toHaveLength(15);
    expect(arcs[0]).toBe("M-20.00,0.00 A10.00,10.00 0 0 0 0.00,0.00");
    expect(arcs[1]).toContain("A6.67,6.67");
    expect(arcs[2]).toContain("A3.33,3.33");
  });

  it("offsets alternating rows", () => {
    const arcs = seigaihaArcs(0, 10, 10);

    expect(arcs.some((arc) => arc.startsWith("M-10.00,10.00"))).toBe(true);
  });
});
