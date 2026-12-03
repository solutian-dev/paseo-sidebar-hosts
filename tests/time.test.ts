import { describe, expect, it } from "vitest";
import { formatLastActivity, isToday } from "../shared/time";

const now = new Date("2026-12-03T10:46:00");

describe("formatLastActivity", () => {
  it("has nothing to show for a workspace that was never prompted", () => {
    expect(formatLastActivity(null, now)).toBe(null);
  });

  it("shows only the time for today", () => {
    expect(formatLastActivity("2026-12-03T09:05:00", now)).toBe("09:05");
  });

  it("shows day and month for an earlier day this year", () => {
    expect(formatLastActivity("2026-12-02T23:59:00", now)).toBe("02.12. 23:59");
  });

  it("shows the year instead of the time for an earlier year", () => {
    expect(formatLastActivity("2025-03-07T08:00:00", now)).toBe("07.03.2025.");
  });

  it("pads single digit hours and minutes", () => {
    expect(formatLastActivity("2026-12-03T07:03:00", now)).toBe("07:03");
  });

  it("ignores a value that is not a date", () => {
    expect(formatLastActivity("not a date", now)).toBe(null);
  });
});

describe("isToday", () => {
  it("is false when the workspace was never prompted", () => {
    expect(isToday(null, now)).toBe(false);
  });

  it("is true earlier the same day", () => {
    expect(isToday("2026-12-03T00:01:00", now)).toBe(true);
  });

  it("is false just before midnight yesterday", () => {
    expect(isToday("2026-12-02T23:59:00", now)).toBe(false);
  });

  it("is false on the same day of another year", () => {
    expect(isToday("2025-12-03T10:46:00", now)).toBe(false);
  });

  it("is false for a value that is not a date", () => {
    expect(isToday("not a date", now)).toBe(false);
  });
});
