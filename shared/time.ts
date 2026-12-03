function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/**
 * Absolute, because the row never re-renders on a timer: today shows the clock, an earlier day
 * this year adds the date, an earlier year drops the time and keeps the year.
 */
export function formatLastActivity(iso: string | null, now: Date): string | null {
  if (iso === null) return null;
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return null;
  const day = `${pad(at.getDate())}.${pad(at.getMonth() + 1)}.`;
  const clock = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
  if (at.getFullYear() !== now.getFullYear()) return `${day}${at.getFullYear()}.`;
  const sameDay = at.getMonth() === now.getMonth() && at.getDate() === now.getDate();
  return sameDay ? clock : `${day} ${clock}`;
}

/** Same calendar day as `now`, in local time. */
export function isToday(iso: string | null, now: Date): boolean {
  if (iso === null) return false;
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return false;
  return (
    at.getFullYear() === now.getFullYear() &&
    at.getMonth() === now.getMonth() &&
    at.getDate() === now.getDate()
  );
}
