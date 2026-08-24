// Prize-draw scheduling helpers, all in Europe/Copenhagen and DST-correct.
// mondayNoonCopenhagen() is the legacy "next free Monday 12:00" default; the
// admin date/time picker uses the input<->UTC converters below so an admin can
// schedule a draw for any date and time they like.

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
export function wallToUtcISO(y: number, m: number, d: number, h: number, min: number): string {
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

/**
 * An `<input type="datetime-local">` value ("YYYY-MM-DDTHH:mm"), read as a
 * Europe/Copenhagen wall clock, converted to the UTC ISO stored in
 * prizes.draw_time. Returns null when the value isn't a complete date+time — the
 * admin form treats that as "not ready to save yet".
 */
export function cphLocalInputToUtcISO(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local ?? '');
  if (!m) return null;
  return wallToUtcISO(+m[1], +m[2], +m[3], +m[4], +m[5]);
}

/** UTC ISO → "YYYY-MM-DDTHH:mm" for an `<input type="datetime-local">`, in Copenhagen. */
export function utcISOToCphLocalInput(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((x) => x.type === t)?.value ?? '';
  // en-CA can render midnight as "24" — normalise so the input accepts it.
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}`;
}

/** Convenience default for a brand-new draw: the next Monday 12:00, as a picker value. */
export function defaultDrawLocalInput(): string {
  return utcISOToCphLocalInput(mondayNoonCopenhagen(0));
}
