import { describe, expect, it } from "vitest";
import { splitDays } from "@/lib/trip";

// Base 0 and three houses: 1 and 2 are close to each other, 3 is far away.
const m = [
  [0, 60, 70, 180],
  [60, 0, 15, 200],
  [70, 15, 0, 190],
  [180, 200, 190, 0],
];

describe("splitting visits into days", () => {
  it("keeps everything in one day when it fits", () => {
    expect(splitDays([1, 2, 3], m, 0, 1000)).toEqual([{ stops: [1, 2, 3], driveMin: 60 + 15 + 190 + 180, totalMin: 445 }]);
  });
  it("starts a new day when the next house would make the day too long", () => {
    const d = splitDays([1, 2, 3], m, 60, 8 * 60);
    expect(d.map((x) => x.stops)).toEqual([[1, 2], [3]]);
    expect(d[0].totalMin).toBe(60 + 15 + 70 + 120);
    expect(d[1].totalMin).toBe(360 + 60);
  });
});
