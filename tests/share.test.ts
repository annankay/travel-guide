import { describe, expect, test } from "vitest";
import { choosePlaces, describeShared } from "../src/lib/choose";
import { readShareText, toSharedList, writeShareText } from "../src/lib/share";
import type { SharedList } from "../src/lib/types";
import { NOW, place, search, stay } from "./helpers";

const cafe = place({ id: "cafe-1", moods: ["food", "culture and history"], openingHours: "Mon 08:00-22:00" });
const hotel = stay({ id: "hotel-1", budget: "medium" });
const list: SharedList = {
  group: "travelling", area: "Osu", from: "2026-12-28", to: "2026-12-29", who: "couple", budget: "medium",
  moods: ["food", "culture and history"], activityIds: ["cafe-1"], stayIds: ["hotel-1"],
};

describe("making a link", () => {
  test("reading a link gives back the same list", () => {
    expect(readShareText(writeShareText(list))).toEqual(list);
    const near = { ...list, group: "inAccra" as const, area: null, stayIds: [] };
    expect(readShareText(writeShareText(near))).toEqual(near);
  });
  test("never contains the visitor's location", () => {
    const s = search({ where: { group: "inAccra", location: { latitude: 5.55987, longitude: -0.18123 } } });
    const shared = toSharedList(s, choosePlaces([cafe], s, NOW), NOW);
    expect(shared.area).toBeNull();
    const text = writeShareText(shared);
    expect(text).toContain("cafe-1");
    expect(text).not.toMatch(/55987|18123|5\.5|0\.18/);
  });
  test("'today' becomes the date, so it stays true tomorrow", () => {
    const shared = toSharedList(search(), choosePlaces([cafe], search(), NOW), NOW);
    expect([shared.from, shared.to]).toEqual(["2026-12-28", "2026-12-28"]);
  });
  test("'help me choose' becomes the area we chose", () => {
    const s = search({ where: { group: "travelling", area: "help me choose" } });
    const results = choosePlaces([cafe], s, NOW);
    expect(toSharedList(s, results, NOW).area).toBe(results.area);
  });
});

describe("a damaged link is refused", () => {
  const good = writeShareText(list);
  test.each([
    ["empty", ""],
    ["nonsense", "hello"],
    ["unknown area", good.replace("Osu", "Kumasi")],
    ["built-in word as area", good.replace("Osu", "constructor")],
    ["unknown group", good.replace("couple", "robots")],
    ["impossible date", good.replace("2026-12-28", "2026-02-30")],
    ["dates the wrong way round", good.replace("2026-12-28", "2026-12-30")],
    ["no places", good.replace("cafe-1", "").replace("hotel-1", "")],
    ["too many places", good.replace("cafe-1", "a.b.c.d.e.f")],
  ])("%s", (_, text) => {
    expect(readShareText(text)).toBeNull();
  });
});

describe("opening a shared list", () => {
  test("shows the same places with reasons", () => {
    const shown = describeShared([hotel, cafe], list, NOW);
    expect(shown.activities[0].why).toBe("Matches food & culture and history, suits couples, open on Mon 28 Dec, about 0.0 km from the middle of Osu.");
    expect(shown.stays[0].why).toContain("Matches the medium budget");
    expect(shown).toMatchObject({ missing: 0, datesPassed: false });
  });
  test("leaves out distance when the sender used their location", () => {
    expect(describeShared([cafe, hotel], { ...list, area: null }, NOW).activities[0].why).toBe("Matches food & culture and history, suits couples, open on Mon 28 Dec.");
  });
  test("does not claim it is open once the dates have passed", () => {
    const shown = describeShared([cafe, hotel], list, new Date("2027-01-05T12:00:00Z"));
    expect(shown.datesPassed).toBe(true);
    expect(shown.activities[0].why).not.toContain("open");
  });
  test("only gives reasons that are still true", () => {
    const changed = { ...cafe, moods: ["food" as const], suits: ["alone" as const] };
    expect(describeShared([changed, hotel], list, NOW).activities[0].why).toBe("Matches food, open on Mon 28 Dec, about 0.0 km from the middle of Osu.");
  });
  test("counts places that are gone or out of date", () => {
    const shown = describeShared([{ ...cafe, dateChecked: "2026-01-01" }], list, NOW);
    expect(shown.activities).toHaveLength(0);
    expect(shown.missing).toBe(2);
  });
});

test("a link with no interests is refused, not shown half empty", () => {
  expect(readShareText("group=inAccra&from=2026-12-29&to=2026-12-29&who=alone&budget=low&do=buka-osu")).toBeNull();
  expect(readShareText("group=inAccra&from=2026-12-29&to=2026-12-29&who=alone&budget=low&moods=food&do=buka-osu")).not.toBeNull();
});
