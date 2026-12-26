/**
 * Pure TypeScript calendar month math helpers (zero React Native imports)
 * so unit tests can execute directly under Node.js.
 */

export function addMonths(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  return `${yy}-${mm}`;
}

export function buildMonthRange(startMonth: string, endMonth: string): string[] {
  if (startMonth > endMonth) {
    return [endMonth];
  }
  const result: string[] = [];
  let cursor = startMonth;
  let guard = 0;
  while (cursor <= endMonth && guard < 240) {
    result.push(cursor);
    cursor = addMonths(cursor, 1);
    guard += 1;
  }
  return result.length > 0 ? result : [endMonth];
}

/**
 * Returns an exact 42-slot (6 rows × 7 columns) Monday-first month grid
 * so calendar cards never change height between 5-week and 6-week months.
 */
export function buildMonthSlots42(yearMonth: string): (number | null)[] {
  const [y, m] = yearMonth.split('-').map(Number);
  const firstDayIndex = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(y, m, 0).getDate();

  const slots: (number | null)[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    slots.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    slots.push(d);
  }
  while (slots.length < 42) {
    slots.push(null);
  }
  return slots;
}

export function chunkIntoWeeks<T>(cells: readonly T[]): T[][] {
  const weeks: T[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

/**
 * Generates an inclusive list of Monday ISO dates stepping by 7 local calendar days
 * (DST-safe) so horizontal week pagers can use stable, fixed indices without teleports.
 */
export function buildWeekRange(startMonday: string, endMonday: string): string[] {
  if (startMonday > endMonday) {
    return [endMonday];
  }
  const result: string[] = [];
  let cursor = startMonday;
  let guard = 0;
  while (cursor <= endMonday && guard < 520) {
    result.push(cursor);
    const [y, m, d] = cursor.split('-').map(Number);
    const dt = new Date(y, m - 1, d + 7);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    cursor = `${yy}-${mm}-${dd}`;
    guard += 1;
  }
  return result.length > 0 ? result : [endMonday];
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses a registration timestamp (ISO date, ISO 8601, or SQLite "YYYY-MM-DD HH:MM:SS")
 * into a local calendar "YYYY-MM-DD" string, or null if invalid.
 */
export function parseRegistrationDateIso(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  if (ISO_DATE_PATTERN.test(trimmed)) {
    return trimmed;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const yy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const dd = String(parsed.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }
  const prefix = trimmed.slice(0, 10);
  if (ISO_DATE_PATTERN.test(prefix)) {
    return prefix;
  }
  return null;
}

/**
 * Resolves the earliest selectable nutrition date: the earliest of user registration date
 * and any existing nutrition log date, clamped to never exceed todayIso.
 */
export function resolveNutritionMinDateIso(
  userCreatedAt: string | null | undefined,
  logDates: Iterable<string>,
  todayIso: string
): string {
  let earliest = parseRegistrationDateIso(userCreatedAt);
  for (const raw of logDates) {
    const dateIso = typeof raw === 'string' ? raw.trim() : '';
    if (!ISO_DATE_PATTERN.test(dateIso)) continue;
    if (earliest === null || dateIso < earliest) {
      earliest = dateIso;
    }
  }
  if (earliest === null || earliest > todayIso) {
    return todayIso;
  }
  return earliest;
}

/**
 * Resolves DST-safe lower navigation bounds for the nutrition statistics chart
 * (weekly offset, monthly "YYYY-MM", and yearly number) from minDateIso through todayIso.
 */
export function resolveStatsMinBounds(
  minDateIso: string | null | undefined,
  todayIso: string
): { minWeekOffset: number; minMonth: string; minYear: number } {
  const effectiveMin =
    minDateIso && ISO_DATE_PATTERN.test(minDateIso) && minDateIso <= todayIso
      ? minDateIso
      : todayIso;

  const [my, mm, md] = effectiveMin.split('-').map(Number);
  const [ty, tm, td] = todayIso.split('-').map(Number);
  const diffDays = Math.max(
    0,
    Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(my, mm - 1, md)) / 86_400_000)
  );

  return {
    minWeekOffset: diffDays < 7 ? 0 : -Math.floor(diffDays / 7),
    minMonth: effectiveMin.slice(0, 7),
    minYear: Number(effectiveMin.slice(0, 4)),
  };
}
