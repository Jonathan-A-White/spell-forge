// A day with no time, such as a test date: written "YYYY-MM-DD" and kept as a Date at LOCAL midnight. new Date("2026-12-26")
// is midnight UTC, which west of Greenwich is the evening of the 25th. A day is counted and named on the phone's own calendar,
// never by UTC or by spans of 24 hours. No import from the app, so it can move out later.

const DAY_TEXT = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** The day's local midnight; null for text that is no day, such as "2026-02-31". */
export function dayToDate(day: string): Date | null {
  const match = DAY_TEXT.exec(day);
  if (!match) return null;
  const [year, month, date] = match.slice(1).map(Number);
  const at = new Date(0);
  at.setFullYear(year, month - 1, date); // not new Date(year, …), which takes a year below 100 as 1900 and on
  at.setHours(0, 0, 0, 0);
  return at.getFullYear() === year && at.getMonth() === month - 1 && at.getDate() === date ? at : null;
}

/** The local day of a Date as "YYYY-MM-DD"; '' for a Date that is none. */
export function dateToDay(at: Date): string {
  if (Number.isNaN(at.getTime())) return '';
  const two = (n: number) => String(n).padStart(2, '0');
  return `${String(at.getFullYear()).padStart(4, '0')}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
}

/** A day once kept as midnight UTC, moved to local midnight of that same day. Any other moment is given back as it is. */
export function localMidnightOfUtcDay(at: Date): Date {
  if (at.getTime() % MS_PER_DAY !== 0) return at;
  // eslint-disable-next-line pwa-kit-day/no-utc-day -- a day once kept as midnight UTC: its UTC day is the day that was meant
  return dayToDate(at.toISOString().slice(0, 10)) ?? at;
}

/** The calendar days from a's local day to b's: 0 on the same day, below 0 when b's is earlier. The hours and the changes of the clocks do not count. */
export function daysBetween(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.floor((utcB - utcA) / MS_PER_DAY);
}

/** The local day of a moment as it is read on screen: 'November 3, 2026'. */
export function dayOf(ms: number): string {
  return new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}
