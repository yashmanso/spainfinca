/**
 * Splitting a visiting round into days (decision D028). Pure, tested in tests/trip.test.ts.
 * Each day starts and ends at your base. Houses are taken in the order of the shortest round trip,
 * and a new day starts when the next house would push the day past your limit.
 */
export interface DayPlan {
  stops: number[];
  driveMin: number;
  totalMin: number;
}

/**
 * @param order indexes of houses (1..n in the matrix) in visiting order
 * @param m driving minutes, m[a][b], where index 0 is the base
 * @param visitMin minutes spent at each house
 * @param maxMin longest day in minutes (driving + visits)
 */
export function splitDays(order: number[], m: number[][], visitMin: number, maxMin: number): DayPlan[] {
  const days: DayPlan[] = [];
  let cur: number[] = [];
  const cost = (stops: number[]) => {
    let drive = 0;
    let prev = 0;
    for (const s of stops) {
      drive += m[prev][s];
      prev = s;
    }
    drive += m[prev][0];
    return { drive, total: drive + visitMin * stops.length };
  };
  for (const s of order) {
    const tryStops = [...cur, s];
    if (cur.length && cost(tryStops).total > maxMin) {
      const c = cost(cur);
      days.push({ stops: cur, driveMin: Math.round(c.drive), totalMin: Math.round(c.total) });
      cur = [s];
    } else cur = tryStops;
  }
  if (cur.length) {
    const c = cost(cur);
    days.push({ stops: cur, driveMin: Math.round(c.drive), totalMin: Math.round(c.total) });
  }
  return days;
}
