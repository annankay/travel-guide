import { describe, expect, test } from "vitest";
import { distanceKm } from "../src/lib/distance";
import { choosePlaces } from "../src/lib/choose";
import { NOW, OSU, north, place, search, stay } from "./helpers";

const names = (picks: { place: { name: string } }[]) => picks.map((p) => p.place.name);
const three = () => [place(), place(), place()];

describe("removing places", () => {
  const removed = (bad: Parameters<typeof place>[0], s = search()) => {
    const good = three();
    const found = names(choosePlaces([place({ name: "BAD", ...bad }), ...good], s, NOW).activities);
    expect(found).toHaveLength(3);
    expect(found).not.toContain("BAD");
  };
  test("closed now", () => removed({ openingHours: "Daily 18:00-22:00" }));
  test("closed on the chosen date", () =>
    removed({ openingHours: "Mon 08:00-22:00" }, search({ when: ["2026-12-30"] })));
  test("no opening hours", () => removed({ openingHours: "" }));
  test("over budget", () => removed({ budget: "high" }));
  test("unsuitable for the group", () => removed({ suits: ["couple"] }));
  test("not checked in the last 6 months", () => removed({ dateChecked: "2026-06-27" }));
  test("no mood in common", () => removed({ moods: ["beach"] }));
  test("too far away", () => removed(north(5.1)));

  test("keeps a place that is open past midnight", () => {
    const late = new Date("2027-01-02T01:00:00Z");
    const bar = place({ openingHours: "Fri 20:00-03:00" });
    expect(names(choosePlaces([bar], search(), late).activities)).toEqual([bar.name]);
  });
  test("a medium budget includes low-priced places", () => {
    expect(choosePlaces([place({ budget: "low" }), place({ budget: "medium" })], search(), NOW).activities).toHaveLength(2);
  });
  test("travellers see places that open later today, people in Accra do not", () => {
    const evening = place({ openingHours: "Daily 18:00-22:00" });
    const travelling = search({ where: { group: "travelling", area: "Osu" } });
    expect(choosePlaces([evening], travelling, NOW).activities).toHaveLength(1);
    expect(choosePlaces([evening], search(), NOW).activities).toHaveLength(0);
  });
  test("travellers can go further than people in Accra", () => {
    const far = place(north(12));
    expect(choosePlaces([far], search({ where: { group: "travelling", area: "Osu" } }), NOW).activities).toHaveLength(1);
  });
});

describe("ranking activities", () => {
  test("more matching moods first, then nearest", () => {
    const near = place({ name: "near", ...north(1) });
    const far = place({ name: "far", ...north(3) });
    const both = place({ name: "both", moods: ["food", "art"], ...north(4) });
    const result = choosePlaces([far, near, both], search({ moods: ["food", "art"] }), NOW);
    expect(names(result.activities)).toEqual(["both", "near", "far"]);
  });
  test("measures from the visitor's own location", () => {
    const a = place({ name: "a", ...north(4) });
    const b = place({ name: "b", ...north(1) });
    const s = search({ where: { group: "inAccra", location: north(4) } });
    expect(names(choosePlaces([b, a], s, NOW).activities)).toEqual(["a", "b"]);
  });
  test("shows at most 5", () => {
    expect(choosePlaces(Array.from({ length: 9 }, () => place()), search(), NOW).activities).toHaveLength(5);
  });
  test("mixes types even when restaurants are nearest", () => {
    const restaurants = [1, 2, 3, 4, 5].map((i) => place({ type: "restaurant", ...north(i / 10) }));
    const others = ["market", "cafe", "beach"].map((type) => place({ type, ...north(3) }));
    const types = choosePlaces([...restaurants, ...others], search(), NOW).activities.map((p) => p.place.type);
    expect(types.filter((t) => t === "restaurant")).toHaveLength(2);
    types.slice(1).forEach((t, i) => expect(t).not.toBe(types[i]));
  });
  test("still fills the list with one type when nothing else matches", () => {
    const restaurants = Array.from({ length: 5 }, () => place({ type: "restaurant" }));
    expect(choosePlaces(restaurants, search(), NOW).activities).toHaveLength(5);
  });
  test("groups a traveller's activities by area", () => {
    const list = [
      place({ area: "Osu", ...north(0.1) }), place({ area: "Labadi", ...north(0.2) }),
      place({ area: "Osu", ...north(0.3) }), place({ area: "Labadi", ...north(0.4) }),
    ];
    const s = search({ where: { group: "travelling", area: "Osu" } });
    expect(choosePlaces(list, s, NOW).activities.map((p) => p.place.area)).toEqual(["Osu", "Osu", "Labadi", "Labadi"]);
  });
});

describe("stays", () => {
  test("are only included when asked for", () => {
    const places = [...three(), stay()];
    expect(choosePlaces(places, search(), NOW).stays).toHaveLength(0);
    expect(choosePlaces(places, search({ needs: "both" }), NOW).stays).toHaveLength(1);
    expect(choosePlaces(places, search({ where: { group: "travelling", area: "Osu" } }), NOW).stays).toHaveLength(0);
  });
  test("only a stay gives no activities and no too-few message", () => {
    const result = choosePlaces([...three(), stay()], search({ needs: "stay" }), NOW);
    expect(result.activities).toHaveLength(0);
    expect(result.stays).toHaveLength(1);
    expect(result.tooFew).toBeNull();
  });
  test("rank by budget match, then distance to the chosen activities", () => {
    const activities = [1, 2, 3].map(() => place(north(4)));
    const cheap = stay({ name: "cheap", budget: "low", ...north(4) });
    const far = stay({ name: "far", budget: "medium", ...north(0) });
    const near = stay({ name: "near", budget: "medium", ...north(3) });
    const result = choosePlaces([...activities, cheap, far, near], search({ needs: "both" }), NOW);
    expect(names(result.stays)).toEqual(["near", "far", "cheap"]);
  });
  test("are removed when over budget, unsuitable, out of date or too far", () => {
    const bad = [
      stay({ budget: "high" }), stay({ suits: ["alone"] }), stay({ dateChecked: "2026-01-01" }), stay(north(9)),
    ];
    expect(choosePlaces(bad, search({ needs: "stay" }), NOW).stays).toHaveLength(0);
  });
  test("shows at most 3", () => {
    expect(choosePlaces([1, 2, 3, 4, 5].map(() => stay()), search({ needs: "stay" }), NOW).stays).toHaveLength(3);
  });
  test("come first for travellers only", () => {
    const places = [...three(), stay()];
    const travelling = search({ needs: "both", where: { group: "travelling", area: "Osu" } });
    expect(choosePlaces(places, travelling, NOW).showStaysFirst).toBe(true);
    expect(choosePlaces(places, search({ needs: "both" }), NOW).showStaysFirst).toBe(false);
  });
});

describe("help me choose", () => {
  const help = search({ where: { group: "travelling", area: "help me choose" }, maxDistanceKm: 2 });
  const teshie = { area: "Teshie", latitude: 5.583, longitude: -0.105 };
  test("prefers an area with a stay inside it over one with a stay nearby", () => {
    const osuStay = stay();
    const labadi = { area: "Labadi", latitude: 5.56, longitude: -0.15 };
    const places = [osuStay, place(), ...[1, 2, 3].map(() => place(labadi))];
    const s = { ...help, needs: "both" as const, maxDistanceKm: 15 };
    const nearLabadi = choosePlaces(places, { ...s, needs: "activities" }, NOW).area;
    expect(nearLabadi).toBe("Labadi");
    expect(choosePlaces(places, s, NOW).area).toBe("Osu");
  });
  test("picks the area with the most good matches", () => {
    const places = [place(), place(teshie), place(teshie), place(teshie)];
    expect(choosePlaces(places, help, NOW).area).toBe("Teshie");
  });
  test("prefers an area that also has a stay when one is wanted", () => {
    const places = [...three(), ...[1, 2, 3].map(() => place(teshie)), stay(teshie)];
    expect(choosePlaces(places, { ...help, needs: "both" }, NOW).area).toBe("Teshie");
  });
  test("a stay-only search uses the moods to choose the area", () => {
    const places = [stay(), stay(teshie), place(teshie)];
    expect(choosePlaces(places, { ...help, needs: "stay" }, NOW).area).toBe("Teshie");
  });
});

describe("too few matches", () => {
  test("says how many were found and never adds poor matches", () => {
    const good = place();
    const result = choosePlaces([good, place({ moods: ["beach"] })], search(), NOW);
    expect(names(result.activities)).toEqual([good.name]);
    expect(result.tooFew).toEqual({ found: 1, offers: [] });
  });
  test("offers a wider budget only when that finds more", () => {
    const result = choosePlaces([place(), place({ budget: "high" })], search(), NOW);
    expect(result.tooFew?.offers).toEqual([{ change: "budget", budget: "high" }]);
  });
  test("skips to a budget level that really helps", () => {
    const result = choosePlaces([place({ budget: "high" })], search({ budget: "low" }), NOW);
    expect(result.tooFew?.offers).toEqual([{ change: "budget", budget: "high" }]);
  });
  test("offers a wider distance only when that finds more", () => {
    const result = choosePlaces([place(north(8))], search(), NOW);
    expect(result.tooFew?.offers).toEqual([{ change: "distance", maxDistanceKm: 10 }]);
  });
  test("three matches is enough", () => {
    expect(choosePlaces(three(), search(), NOW).tooFew).toBeNull();
  });
});

describe("why picked", () => {
  test("joins several moods readably", () => {
    const p = place({ moods: ["culture and history", "food"] });
    const [pick] = choosePlaces([p], search({ moods: ["culture and history", "food"] }), NOW).activities;
    expect(pick.why).toContain("Matches culture and history & food, suits");
  });
  test("lists only what matched", () => {
    const p = place({ moods: ["food", "nightlife"], ...north(2) });
    const [pick] = choosePlaces([p], search({ moods: ["food", "art"] }), NOW).activities;
    expect(pick.why).toBe("Matches food, suits friends, open now, about 2.0 km from the middle of Osu.");
  });
  test("names the day it opens for chosen dates", () => {
    const p = place({ openingHours: "Wed 10:00-16:00" });
    const s = search({ when: ["2026-12-29", "2026-12-30"], who: "family" });
    expect(choosePlaces([p], s, NOW).activities[0].why).toContain("suits families, open on Wed 30 Dec");
  });
  test("does not say 'open now' when it opens later", () => {
    const p = place({ openingHours: "Daily 18:00-22:00" });
    const s = search({ where: { group: "travelling", area: "Osu" } });
    expect(choosePlaces([p], s, NOW).activities[0].why).toContain("open later today");
  });
  test("says 'from you' when using the visitor's location", () => {
    const s = search({ where: { group: "inAccra", location: OSU } });
    expect(choosePlaces([place()], s, NOW).activities[0].why).toContain("km from you");
  });
  test("is truthful about a stay cheaper than asked", () => {
    const s = search({ needs: "both", who: "couple" });
    const result = choosePlaces([...three(), stay({ budget: "low" })], s, NOW);
    expect(result.stays[0].why).toBe("Below your budget, suits couples, about 0.0 km on average from the activities picked.");
  });
  test("a stay matching the budget, with no activities asked for", () => {
    const result = choosePlaces([stay({ budget: "medium" })], search({ needs: "stay", who: "alone" }), NOW);
    expect(result.stays[0].why).toBe("Matches your medium budget, suits people on their own, about 0.0 km from the middle of Osu.");
  });
});

test("straight-line distance", () => {
  expect(distanceKm(OSU, OSU)).toBe(0);
  expect(distanceKm(OSU, north(10))).toBeCloseTo(10, 2);
});
