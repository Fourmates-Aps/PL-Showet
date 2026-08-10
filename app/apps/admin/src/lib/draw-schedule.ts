// Weekly prize-draw scheduling — always Monday 12:00 Europe/Copenhagen, DST-correct.
// Multiple scheduled prizes form a queue: position 0 draws the upcoming Monday,
// position 1 the Monday after, and so on.

const TZ = 'Europe/Copenhagen';

/** Calendar date + weekday + hour, as seen in Europe/Copenhagen. */
function cphParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    hour12: false
  }).formatToParts(date);
  const get = (t: string) => parts.find((x) => x.type === t)?.value ?? '';
  const wd: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { y: +get('year'), m: +get('month'), d: +get('day'), wd: wd[get('weekday')] ?? 0, hour: +get('hour') };
}

/** UTC instant for a wall-clock time in Europe/Copenhagen (DST-correct). */
function wallToUtcISO(y: number, m: number, d: number, h: number, min: number): string {
  const guess = Date.UTC(y, m - 1, d, h, min, 0);
  const inv = new Date(new Date(guess).toLocaleString('en-US', { timeZone: TZ }));
  const diff = inv.getTime() - guess; // Copenhagen's offset from UTC at that instant
  return new Date(guess - diff).toISOString();
}

/** Monday 12:00 Europe/Copenhagen, `weeksAhead` weeks after the upcoming one. */
export function mondayNoonCopenhagen(weeksAhead = 0): string {
  const t = cphParts(new Date());
  let add = (1 - t.wd + 7) % 7; // days until Monday
  if (add === 0 && t.hour >= 12) add = 7; // already past noon on a Monday
  add += weeksAhead * 7;
  const date = new Date(Date.UTC(t.y, t.m - 1, t.d));
  date.setUTCDate(date.getUTCDate() + add);
  return wallToUtcISO(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), 12, 0);
}
