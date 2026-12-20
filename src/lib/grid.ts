import { ARABIC_MONTHS, madridParts } from "./dates";

export interface GridMonth {
  key: string;
  label: string;
}

/** Base fiscal years always selectable in the الشرط dropdown. */
export const BASE_MASJID_YEARS: readonly number[] = [2026, 2027];

/** Build the 12 monthly columns (Jan–Dec) for a Masjid fiscal year. */
export function getMasjidGridMonths(year: number): GridMonth[] {
  return Array.from({ length: 12 }, (_, i) => ({
    key: `${year}-${String(i + 1).padStart(2, "0")}`,
    label: ARABIC_MONTHS[i],
  }));
}

/**
 * Available fiscal years for the الشرط dropdown: always includes the base
 * years (2026, 2027) plus any valid year present in pledgeMonths, sorted ascending.
 */
export function getAvailableMasjidYears(
  pledgeMonths: readonly { month: string }[],
  baseYears: readonly number[] = BASE_MASJID_YEARS
): number[] {
  const years = new Set<number>(baseYears);
  for (const pm of pledgeMonths) {
    const match = /^(\d{4})-\d{2}$/.exec(pm.month);
    if (match) years.add(Number(match[1]));
  }
  return Array.from(years).sort((a, b) => a - b);
}

/** Default fiscal year based on current Europe/Madrid calendar year (clamped to base years if earlier). */
export function getDefaultMasjidYear(
  now: Date = new Date(),
  baseYears: readonly number[] = BASE_MASJID_YEARS
): number {
  const currentYear = madridParts(now).year;
  const minYear = Math.min(...baseYears);
  return currentYear < minYear ? minYear : currentYear;
}

/** Masjid fiscal year (Jan–Dec 2026) — الشرط grid columns. */
export const MASJID_GRID_MONTHS: GridMonth[] = getMasjidGridMonths(2026);

/** School academic year (Oct 2025 – Jun 2026) — invoice grid columns. */
export const SCHOOL_GRID_MONTHS: GridMonth[] = [
  { key: "2025-10", label: ARABIC_MONTHS[9] },
  { key: "2025-11", label: ARABIC_MONTHS[10] },
  { key: "2025-12", label: ARABIC_MONTHS[11] },
  { key: "2026-01", label: ARABIC_MONTHS[0] },
  { key: "2026-02", label: ARABIC_MONTHS[1] },
  { key: "2026-03", label: ARABIC_MONTHS[2] },
  { key: "2026-04", label: ARABIC_MONTHS[3] },
  { key: "2026-05", label: ARABIC_MONTHS[4] },
  { key: "2026-06", label: ARABIC_MONTHS[5] },
];

/** Teacher salary academic year (Oct 2025 – Jul 2026). */
export const TEACHER_SALARY_MONTHS: GridMonth[] = [
  { key: "2025-10", label: ARABIC_MONTHS[9] },
  { key: "2025-11", label: ARABIC_MONTHS[10] },
  { key: "2025-12", label: ARABIC_MONTHS[11] },
  { key: "2026-01", label: ARABIC_MONTHS[0] },
  { key: "2026-02", label: ARABIC_MONTHS[1] },
  { key: "2026-03", label: ARABIC_MONTHS[2] },
  { key: "2026-04", label: ARABIC_MONTHS[3] },
  { key: "2026-05", label: ARABIC_MONTHS[4] },
  { key: "2026-06", label: ARABIC_MONTHS[5] },
  { key: "2026-07", label: ARABIC_MONTHS[6] },
];
