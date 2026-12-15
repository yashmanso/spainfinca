import { describe, expect, it } from "vitest";
import { buyingCosts, RATES } from "@/data/guide";

describe("buying costs", () => {
  it("charges 7% ITP on a second-hand finca", () => {
    const l = buyingCosts(200000, { newBuild: false, reducedItp: false, rural: true });
    expect(l[0].amount).toBe(14000);
    expect(l.some((x) => x.label.startsWith("Surveys"))).toBe(true);
  });
  it("uses VAT and AJD for a new build instead of ITP", () => {
    const l = buyingCosts(200000, { newBuild: true, reducedItp: false, rural: false });
    expect(l.map((x) => x.amount).slice(0, 2)).toEqual([20000, 2400]);
    expect(l.some((x) => x.label.includes("ITP"))).toBe(false);
  });
  it("applies the reduced ITP only up to €150,000", () => {
    expect(buyingCosts(140000, { newBuild: false, reducedItp: true, rural: false })[0].amount).toBe(4900);
    expect(buyingCosts(160000, { newBuild: false, reducedItp: true, rural: false })[0].amount).toBe(11200);
  });
  it("charges at least the minimum lawyer fee plus VAT", () => {
    const l = buyingCosts(100000, { newBuild: false, reducedItp: false, rural: false });
    expect(l.find((x) => x.label.startsWith("Lawyer"))!.amount).toBe(Math.round(1500 * (1 + RATES.lawyerVat.value)));
  });
});
