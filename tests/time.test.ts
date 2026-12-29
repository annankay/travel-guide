import { describe, expect, test } from "vitest";
import {
  accraDate, firstOpenDate, isOpenAt, isRealDate, isRecentlyChecked, parseHours, weekendDates,
} from "../src/lib/time";

const at = (text: string) => new Date(`${text}:00Z`); // Accra is on UTC all year

describe("open now", () => {
  const bar = "Fri-Sat 18:00-02:00";
  test.each([
    ["2027-01-01T17:59", false], // Friday, just before opening
    ["2027-01-01T18:00", true],
    ["2027-01-02T01:59", true], // early Saturday, still Friday night
    ["2027-01-03T01:30", true], // early Sunday, still Saturday night
    ["2027-01-03T02:00", false], // closing time
    ["2027-01-01T01:00", false], // early Friday: Thursday was closed
  ])("bar open past midnight at %s: %s", (time, open) => {
    expect(isOpenAt(bar, at(time))).toBe(open);
  });
  test("Sunday night runs into Monday morning", () => {
    expect(isOpenAt("Sun 20:00-03:00", at("2026-12-28T02:00"))).toBe(true);
  });
  test("a day marked closed, or not listed, is closed", () => {
    expect(isOpenAt("Mon closed; Tue-Sun 09:00-17:00", at("2026-12-28T12:00"))).toBe(false);
    // "Closed" wins over "Daily", whichever comes first.
    for (const hours of ["Daily 09:00-17:00; Mon closed", "Mon closed; Daily 09:00-17:00"]) {
      expect(isOpenAt(hours, at("2026-12-28T12:00"))).toBe(false);
      expect(isOpenAt(hours, at("2026-12-29T12:00"))).toBe(true);
    }
    expect(isOpenAt("Tue-Sun 09:00-17:00", at("2026-12-28T12:00"))).toBe(false);
  });
  test("a day range can wrap around the week", () => {
    expect(isOpenAt("Sat-Mon 09:00-17:00", at("2026-12-28T12:00"))).toBe(true);
  });
  test("a lunch break is respected", () => {
    const hours = "Mon 09:00-12:00; Mon 14:00-18:00";
    expect(isOpenAt(hours, at("2026-12-28T13:00"))).toBe(false);
    expect(isOpenAt(hours, at("2026-12-28T15:00"))).toBe(true);
  });
  test("open all day", () => {
    expect(isOpenAt("Daily 00:00-24:00", at("2026-12-28T23:59"))).toBe(true);
  });
  test("missing hours are never treated as open", () => {
    expect(isOpenAt("", at("2026-12-28T12:00"))).toBe(false);
  });
});

describe("open on chosen dates", () => {
  const now = at("2026-12-28T12:00"); // Monday
  test("gives the first chosen date the place opens", () => {
    expect(firstOpenDate("Wed-Thu 10:00-16:00", ["2026-12-29", "2026-12-30", "2026-12-31"], now)).toBe("2026-12-30");
  });
  test("closed on every chosen date", () => {
    expect(firstOpenDate("Sun 10:00-16:00", ["2026-12-29"], now)).toBeNull();
  });
  test("today counts if it opens later, but not if it has already closed", () => {
    expect(firstOpenDate("Mon 18:00-23:00", ["2026-12-28"], now)).toBe("2026-12-28");
    expect(firstOpenDate("Mon 08:00-11:00", ["2026-12-28"], now)).toBeNull();
  });
  test("today counts while last night's opening is still running", () => {
    expect(firstOpenDate("Sun 20:00-03:00", ["2026-12-28"], at("2026-12-28T01:00"))).toBe("2026-12-28");
  });
  test("past dates do not count", () => {
    expect(firstOpenDate("Daily 08:00-22:00", ["2026-12-27"], now)).toBeNull();
  });
});

describe("reading opening hours", () => {
  test.each(["Mon 9-5", "Funday 09:00-17:00", "Mon 25:00-26:00", "Mon 09:00-09:00", "always", ""])(
    "explains what is wrong with '%s'", (text) => {
      expect(parseHours(text).problem).toBeTruthy();
    });
  test("accepts good hours", () => {
    expect(parseHours("Mon-Thu 10:00-22:00; Fri 18:00-02:00; Sun closed").problem).toBeNull();
  });
});

describe("dates", () => {
  test("uses the date in Accra, whatever time zone was given", () => {
    expect(accraDate(new Date("2026-12-28T23:30:00-05:00"))).toBe("2026-12-29");
  });
  test("this weekend", () => {
    expect(weekendDates(at("2026-12-28T12:00"))).toEqual(["2027-01-02", "2027-01-03"]);
    expect(weekendDates(at("2027-01-02T12:00"))).toEqual(["2027-01-02", "2027-01-03"]);
    expect(weekendDates(at("2027-01-03T12:00"))).toEqual(["2027-01-03"]);
  });
  test("checked exactly 6 months ago is fine, one day more is not", () => {
    expect(isRecentlyChecked("2026-06-28", at("2026-12-28T12:00"))).toBe(true);
    expect(isRecentlyChecked("2026-06-27", at("2026-12-28T12:00"))).toBe(false);
  });
  test("6 months before 31 August is the end of February", () => {
    expect(isRecentlyChecked("2027-02-28", at("2027-08-31T12:00"))).toBe(true);
    expect(isRecentlyChecked("2027-02-27", at("2027-08-31T12:00"))).toBe(false);
  });
  test("missing or future check dates do not count as checked", () => {
    expect(isRecentlyChecked("", at("2026-12-28T12:00"))).toBe(false);
    expect(isRecentlyChecked("2026-12-29", at("2026-12-28T12:00"))).toBe(false);
  });
  test("spots dates that do not exist", () => {
    expect(isRealDate("2026-02-28")).toBe(true);
    expect(isRealDate("2026-02-30")).toBe(false);
    expect(isRealDate("28/12/2026")).toBe(false);
  });
});
