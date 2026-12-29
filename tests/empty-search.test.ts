import { describe, expect, test } from "vitest";
import { toSearch, type Answers } from "../src/lib/answers";
import { choosePlaces } from "../src/lib/choose";
import { EMPTY_SEARCH_HEADER, describeEmptySearch, emptySearchLine, readEmptySearch } from "../src/lib/empty-search";
import type { Place } from "../src/lib/types";
import { NOW, place, stay } from "./helpers";

const answers: Answers = {
  where: "inAccra", start: { location: { latitude: 5.55987, longitude: -0.18123 } }, when: { from: "2026-12-30", to: "2026-12-31" },
  who: "family", budget: "low", moods: ["food", "beach"], needs: "both",
};
const describeIt = (places: Place[], a = answers) => describeEmptySearch(a, choosePlaces(places, toSearch(a, NOW)!, NOW));

describe("what is saved when a search finds nothing", () => {
  test("only the type of search, with no location or exact dates", () => {
    const saved = describeIt([]);
    expect(saved).toEqual({
      missing: "activities and stays", group: "inAccra", area: "used location", when: "chosen dates",
      who: "family", budget: "low", moods: "beach|food", distance: "normal",
    });
    expect(JSON.stringify(saved)).not.toMatch(/5\.5|0\.18|2026/);
  });
  test("says which part was missing", () => {
    expect(describeIt([place()])?.missing).toBe("stays");
    expect(describeIt([stay()])?.missing).toBe("activities");
  });
  test("nothing is saved when places were found", () => {
    expect(describeIt([place(), stay()])).toBeNull();
    expect(describeIt([place()], { ...answers, needs: "activities" })).toBeNull();
  });
  test("notes a chosen area and a wider distance", () => {
    expect(describeIt([], { ...answers, start: { area: "Osu" }, maxDistanceKm: 10 })).toMatchObject({ area: "Osu", distance: "wider" });
  });
});

describe("the website only accepts known answers", () => {
  const good = describeIt([])!;
  test("accepts a real one and drops anything extra", () => {
    expect(readEmptySearch({ ...good, name: "Ama", latitude: 5.5 })).toEqual(good);
  });
  test.each([
    [null], ["text"], [{}], [{ ...good, area: "my house" }], [{ ...good, moods: "food|=HACK()" }], [{ ...good, moods: "" }],
    [{ ...good, who: ["family"] }], [{ ...good, area: "constructor" }],
  ])("refuses %j", (data) => {
    expect(readEmptySearch(data)).toBeNull();
  });
  test("becomes one line that matches the heading", () => {
    const line = emptySearchLine(good, "2026-12-28");
    expect(line).toBe("2026-12-28,activities and stays,inAccra,used location,chosen dates,family,low,beach|food,normal\n");
    expect(EMPTY_SEARCH_HEADER.split(",")).toHaveLength(line.split(",").length);
  });
});
