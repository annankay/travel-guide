import { describe, expect, test } from "vitest";
import { choosePlaces, hasAnother, showAnother } from "../src/lib/choose";
import type { Place, Search } from "../src/lib/types";
import { NOW, north, place, search, stay } from "./helpers";

const ids = (picks: { place: { id: string } }[]) => picks.map((p) => p.place.id);
const start = (places: Place[], s: Search) => {
  const results = choosePlaces(places, s, NOW);
  return { results, seen: ids([...results.activities, ...results.stays]) };
};

describe("show me another", () => {
  test("swaps in the next best match, in the same position", () => {
    const places = [1, 2, 3, 4, 5, 6, 7].map((i) => place(north(i / 10)));
    const { results, seen } = start(places, search());
    const second = results.activities[1].place.id;
    const next = showAnother(places, search(), NOW, results, second, seen)!;
    const expected = ids(results.activities);
    expected[1] = places[5].id;
    expect(ids(next.activities)).toEqual(expected);
  });
  test("never brings back a place already seen", () => {
    const places = Array.from({ length: 6 }, () => place());
    const s = search();
    const { results, seen } = start(places, s);
    const next = showAnother(places, s, NOW, results, seen[0], seen)!;
    const nowSeen = [...seen, ...ids(next.activities)];
    expect(hasAnother(places, s, NOW, next, "activity", nowSeen)).toBe(false);
    expect(showAnother(places, s, NOW, next, seen[1], nowSeen)).toBeNull();
  });
  test("never offers a poor match", () => {
    const places = [...Array.from({ length: 5 }, () => place()), place({ moods: ["beach"] }), place({ budget: "high" }), place({ openingHours: "" })];
    const { results, seen } = start(places, search());
    expect(hasAnother(places, search(), NOW, results, "activity", seen)).toBe(false);
  });
  test("keeps the types mixed when it can", () => {
    const bars = [1, 2, 3].map((i) => place({ type: "bar", ...north(i / 10) }));
    const others = [1, 2, 3, 4].map((i) => place(north(1 + i / 10)));
    const places = [...bars, ...others];
    const { results, seen } = start(places, search());
    const other = results.activities.find((p) => p.place.type !== "bar")!.place.id;
    const next = showAnother(places, search(), NOW, results, other, seen)!;
    expect(ids(next.activities)).toContain(others[3].id);
    expect(ids(next.activities)).not.toContain(bars[2].id);
  });
  test("keeps a traveller's areas together", () => {
    const s = search({ where: { group: "travelling", area: "Osu" } });
    const places = [
      ...[1, 2, 3].map((i) => place({ area: "Osu", ...north(i / 10) })),
      ...[4, 5].map((i) => place({ area: "Labadi", ...north(i / 10) })),
      place({ area: "Osu", ...north(2) }),
    ];
    const { results, seen } = start(places, s);
    const labadi = results.activities.find((p) => p.place.area === "Labadi")!.place.id;
    const areas = showAnother(places, s, NOW, results, labadi, seen)!.activities.map((p) => p.place.area);
    expect(areas).toEqual(["Osu", "Osu", "Osu", "Osu", "Labadi"]);
  });
  test("keeps the area picked by 'help me choose'", () => {
    const s = search({ where: { group: "travelling", area: "help me choose" }, maxDistanceKm: 2 });
    const teshie = { area: "Teshie", latitude: 5.583, longitude: -0.105 };
    const places = [...Array.from({ length: 6 }, () => place(teshie)), ...Array.from({ length: 4 }, () => place())];
    const { results, seen } = start(places, s);
    const next = showAnother(places, s, NOW, results, seen[0], seen)!;
    expect(next.area).toBe("Teshie");
    expect(next.activities.every((p) => p.place.area === "Teshie")).toBe(true);
  });
  test("works for stays", () => {
    const s = search({ needs: "stay" });
    const places = [1, 2, 3, 4].map((i) => stay({ budget: "medium", ...north(i) }));
    const { results, seen } = start(places, s);
    const next = showAnother(places, s, NOW, results, places[0].id, seen)!;
    expect(ids(next.stays)).toEqual([places[3].id, places[1].id, places[2].id]);
  });
  test("updates a stay's distance when an activity changes", () => {
    const s = search({ needs: "both" });
    const hotel = stay({ budget: "medium" });
    const places = [...[1, 2, 3, 4, 5].map(() => place()), place(north(5)), hotel];
    const { results, seen } = start(places, s);
    expect(results.stays[0].why).toContain("about 0.0 km on average");
    expect(showAnother(places, s, NOW, results, seen[0], seen)!.stays[0].why).toContain("about 1.0 km on average");
  });
});
