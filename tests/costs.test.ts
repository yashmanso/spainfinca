import { describe, expect, it } from "vitest";
import { trueCost } from "@/lib/costs";
import { ALL_CHECKS, CHECKLIST, summarise } from "@/data/checklist";
import { emptyFacts } from "@/lib/types";

describe("true cost", () => {
  const base = { facts: { ...emptyFacts(), price: 300000, plotArea: 5000 } };
  it("adds buying costs, typical yearly costs and 10 years", () => {
    const c = trueCost(base)!;
    expect(c.buying).toBeGreaterThan(21000); // 7% ITP alone is 21,000
    expect(c.yearly).toMatchObject({ ibi: 400, basura: 120, insurance: 350, maintenance: 3000 });
    expect(c.tenYears).toBe(c.upfront + c.yearly.total * 10);
    expect(c.estimated).toEqual(["ibi", "insurance", "maintenance", "renovation"]);
  });
  it("uses your own figures when given", () => {
    const c = trueCost({ ...base, costs: { renovation: 40000, ibi: 250, insurance: null, maintenance: 1500 } })!;
    expect(c.renovation).toBe(40000);
    expect(c.yearly.ibi).toBe(250);
    expect(c.yearly.maintenance).toBe(1500);
    expect(c.estimated).toEqual(["insurance"]);
  });
  it("needs a price", () => expect(trueCost({ facts: emptyFacts() })).toBeNull());
});

describe("checklist", () => {
  it("has unique ids and Farsi everywhere", () => {
    const ids = ALL_CHECKS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    const fa = [...CHECKLIST.map((g) => g.title.fa), ...ALL_CHECKS.flatMap((i) => [i.title.fa, i.how.fa])];
    expect(fa.every((t) => /[\u0600-\u06FF]/.test(t))).toBe(true);
  });
  it("counts done, problems and deal-breakers", () => {
    const s = summarise({ checklist: { "nota-simple": { status: "problem", note: "", date: null }, survey: { status: "ok", note: "", date: null }, septic: { status: "na", note: "", date: null } } });
    expect(s).toMatchObject({ done: 3, ok: 1, problems: 1, dealBreakers: 1, total: ALL_CHECKS.length });
  });
});
