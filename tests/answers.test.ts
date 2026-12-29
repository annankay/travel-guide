import { describe, expect, test } from "vitest";
import { allowedStep, datesProblem, isInAccra, toSearch, type Answers } from "../src/lib/answers";
import { NOW, OSU } from "./helpers";

const full: Answers = {
  where: "travelling", start: { area: "Osu" }, when: "today", who: "couple", budget: "low", moods: ["food"], needs: "both",
};

describe("which screen to show", () => {
  test("starts at the first question", () => {
    expect(allowedStep("", {})).toBe("where");
    expect(allowedStep("nonsense", full)).toBe("where");
  });
  test("cannot skip a question that has no answer", () => {
    expect(allowedStep("results", {})).toBe("where");
    expect(allowedStep("results", { ...full, budget: undefined })).toBe("budget");
    expect(allowedStep("needs", { ...full, moods: [] })).toBe("moods");
  });
  test("can go back to an answered question, and on to the results", () => {
    expect(allowedStep("who", full)).toBe("who");
    expect(allowedStep("results", full)).toBe("results");
  });
});

describe("choosing dates", () => {
  test.each([
    ["", "", "Choose"], ["2026-12-30", "", "Choose"], ["2026-12-27", "2026-12-30", "past"],
    ["2026-12-31", "2026-12-30", "after"], ["2026-12-30", "2027-03-30", "30 days"],
  ])("from '%s' to '%s' is explained", (from, to, words) => {
    expect(datesProblem(from, to, NOW)).toContain(words);
  });
  test("one day, and 30 days, are fine", () => {
    expect(datesProblem("2026-12-28", "2026-12-28", NOW)).toBeNull();
    expect(datesProblem("2027-01-01", "2027-01-30", NOW)).toBeNull();
    expect(datesProblem("2027-01-01", "2027-01-31", NOW)).toContain("30 days");
  });
});

describe("turning answers into a search", () => {
  test("travelling to an area today", () => {
    expect(toSearch(full, NOW)).toEqual({
      where: { group: "travelling", area: "Osu" }, when: "today", who: "couple", budget: "low", moods: ["food"], needs: "both",
    });
  });
  test("in Accra, using the visitor's location", () => {
    expect(toSearch({ ...full, where: "inAccra", start: { location: OSU } }, NOW)?.where).toEqual({ group: "inAccra", location: OSU });
  });
  test("this weekend and chosen dates become lists of days", () => {
    expect(toSearch({ ...full, when: "weekend" }, NOW)?.when).toEqual(["2027-01-02", "2027-01-03"]);
    expect(toSearch({ ...full, when: { from: "2026-12-31", to: "2027-01-02" } }, NOW)?.when).toEqual(["2026-12-31", "2027-01-01", "2027-01-02"]);
  });
  test("a wider distance is passed on", () => {
    expect(toSearch({ ...full, maxDistanceKm: 30 }, NOW)?.maxDistanceKm).toBe(30);
  });
  test("unfinished answers give no search", () => {
    expect(toSearch({ ...full, needs: undefined }, NOW)).toBeNull();
  });
});

test("knows when a location is outside Accra", () => {
  expect(isInAccra(OSU)).toBe(true);
  expect(isInAccra({ latitude: 6.69, longitude: -1.62 })).toBe(false);
});
