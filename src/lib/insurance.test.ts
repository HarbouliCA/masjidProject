import { describe, it, expect } from "vitest";
import { Timestamp } from "firebase/firestore";
import {
  buildInsurance,
  derivedStatus,
  daysUntilEnd,
  isExpiringSoon,
  fromDateInputValue,
  toDateInputValue,
  type Insurance,
} from "./insurance";

function ts(d: string): Timestamp {
  return fromDateInputValue(d);
}

function make(overrides: Partial<Insurance> = {}): Insurance {
  return {
    id: "x",
    fullName: "محمد أحمد",
    identificationNumber: "X1234567Z",
    registrationDate: ts("2026-01-15"),
    endDate: ts("2026-12-31"),
    mobileNumber: "600000000",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    createdBy: "admin",
    ...overrides,
  };
}

describe("buildInsurance", () => {
  const valid = {
    fullName: "  محمد أحمد  ",
    identificationNumber: " X1234567Z ",
    registrationDate: ts("2026-01-15"),
    endDate: ts("2026-12-31"),
    mobileNumber: " 600000000 ",
    createdBy: "admin",
  };

  it("trims strings and keeps Timestamps", () => {
    const r = buildInsurance(valid);
    expect(r.fullName).toBe("محمد أحمد");
    expect(r.identificationNumber).toBe("X1234567Z");
    expect(r.mobileNumber).toBe("600000000");
    expect(r.isActive).toBe(true);
    expect(r.createdBy).toBe("admin");
  });

  it("rejects empty fullName", () => {
    expect(() => buildInsurance({ ...valid, fullName: "   " })).toThrow(/fullName/);
  });

  it("rejects empty identificationNumber", () => {
    expect(() => buildInsurance({ ...valid, identificationNumber: "  " })).toThrow(
      /identificationNumber/
    );
  });

  it("rejects endDate before registrationDate", () => {
    expect(() =>
      buildInsurance({ ...valid, registrationDate: ts("2026-06-01"), endDate: ts("2026-01-01") })
    ).toThrow(/endDate/);
  });

  it("allows optional mobileNumber to be empty", () => {
    const r = buildInsurance({ ...valid, mobileNumber: undefined });
    expect(r.mobileNumber).toBe("");
  });
});

describe("derivedStatus / expiring", () => {
  const now = new Date("2026-03-15T12:00:00Z");

  it("active when endDate is in the future", () => {
    expect(derivedStatus(make({ endDate: ts("2026-04-01") }), now)).toBe("active");
  });

  it("expired when endDate is in the past", () => {
    expect(derivedStatus(make({ endDate: ts("2026-03-01") }), now)).toBe("expired");
  });

  it("expiring soon at 30 days and below, not beyond", () => {
    expect(isExpiringSoon(make({ endDate: ts("2026-04-14") }), now)).toBe(true); // 30 days
    expect(isExpiringSoon(make({ endDate: ts("2026-03-15") }), now)).toBe(true); // 0 days
    expect(isExpiringSoon(make({ endDate: ts("2026-04-15") }), now)).toBe(false); // 31 days
  });

  it("not expiring soon when already expired", () => {
    expect(isExpiringSoon(make({ endDate: ts("2026-03-01") }), now)).toBe(false);
  });

  it("daysUntilEnd is whole days", () => {
    expect(daysUntilEnd(make({ endDate: ts("2026-03-17") }), now)).toBe(2);
  });
});

describe("date round-trip", () => {
  it("toDateInputValue(fromDateInputValue(x)) === x", () => {
    expect(toDateInputValue(fromDateInputValue("2026-03-20"))).toBe("2026-03-20");
  });
});
