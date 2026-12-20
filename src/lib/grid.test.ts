import { describe, expect, it } from "vitest";
import {
  BASE_MASJID_YEARS,
  MASJID_GRID_MONTHS,
  getAvailableMasjidYears,
  getDefaultMasjidYear,
  getMasjidGridMonths,
} from "./grid";

describe("grid year helpers", () => {
  it("builds 12 month keys for any fiscal year", () => {
    const months2026 = getMasjidGridMonths(2026);
    const months2027 = getMasjidGridMonths(2027);

    expect(months2026).toHaveLength(12);
    expect(months2026[0]).toEqual({ key: "2026-01", label: "يناير" });
    expect(months2026[11]).toEqual({ key: "2026-12", label: "ديسمبر" });
    expect(months2026).toEqual(MASJID_GRID_MONTHS);

    expect(months2027).toHaveLength(12);
    expect(months2027[0]).toEqual({ key: "2027-01", label: "يناير" });
    expect(months2027[11]).toEqual({ key: "2027-12", label: "ديسمبر" });
  });

  it("returns base years plus valid years from pledgeMonths, sorted and unique", () => {
    expect(getAvailableMasjidYears([])).toEqual([...BASE_MASJID_YEARS]);

    const years = getAvailableMasjidYears([
      { month: "2028-03" },
      { month: "2026-01" },
      { month: "2025-12" },
      { month: "2028-11" },
      { month: "bad-value" },
      { month: "2029-1" },
    ]);

    expect(years).toEqual([2025, 2026, 2027, 2028]);
  });

  it("resolves default year using Europe/Madrid time and floors at base minimum", () => {
    expect(getDefaultMasjidYear(new Date("2025-06-15T12:00:00Z"))).toBe(2026);
    expect(getDefaultMasjidYear(new Date("2026-12-19T14:00:00Z"))).toBe(2026);
    expect(getDefaultMasjidYear(new Date("2026-12-31T23:30:00Z"))).toBe(2027);
    expect(getDefaultMasjidYear(new Date("2027-01-10T10:00:00Z"))).toBe(2027);
  });
});
