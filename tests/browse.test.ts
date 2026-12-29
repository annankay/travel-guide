import { expect, test } from "vitest";
import { browse, nearby, searchAnswers } from "../src/lib/browse";
import { place } from "./helpers";

const NOW = new Date("2026-12-28T12:00:00Z");
const fresh = { dateChecked: "2026-12-28" };
const photo = "https://example.com/a.jpg";
const beach = place({ ...fresh, id: "beach", moods: ["beach"] });
const museum = place({ ...fresh, id: "museum", moods: ["art"], photo });
const hotel = place({ ...fresh, id: "hotel", kind: "stay", moods: [] });
const old = place({ id: "old", moods: ["beach"], dateChecked: "2026-01-01" });
const all = [beach, museum, hotel, old];
const ids = (list: { id: string }[]) => list.map((p) => p.id);

test("browsing shows one kind of place, with photos first", () => {
  expect(ids(browse(all, "activity", NOW))).toEqual(["museum", "beach"]);
  expect(ids(browse(all, "stay", NOW))).toEqual(["hotel"]);
});
test("browsing by mood shows only places with that mood", () => {
  expect(ids(browse(all, "beach", NOW))).toEqual(["beach"]);
});
test("places not checked for 6 months are left out", () => {
  expect(ids(browse(all, "beach", NOW))).not.toContain("old");
  expect(ids(nearby(museum, all, 9, NOW))).not.toContain("old");
});
test("nearby places are the closest ones, without the place itself", () => {
  const at = (id: string, latitude: number) => place({ ...fresh, id, latitude, longitude: -0.2 });
  const here = at("here", 5.55);
  expect(ids(nearby(here, [at("far", 5.65), here, at("close", 5.56), at("middle", 5.6)], 2, NOW))).toEqual(["close", "middle"]);
});

const blank = { where: "inAccra", area: "", when: "", who: "", budget: "" } as const;
test("the search bar only answers what was filled in, so the rest is still asked", () => {
  expect(searchAnswers(blank, {})).toEqual({ where: "inAccra" });
  expect(searchAnswers({ where: "travelling", area: "Osu", when: "weekend", who: "family", budget: "low" }, {})).toEqual({
    where: "travelling", start: { area: "Osu" }, when: "weekend", who: "family", budget: "low",
  });
});
test("the search bar keeps a location and dates chosen earlier", () => {
  const before = { where: "inAccra" as const, start: { location: { latitude: 5.55, longitude: -0.2 } }, when: { from: "2026-12-30", to: "2026-12-31" } };
  const kept = { ...blank, area: "my location", when: "dates" as const };
  expect(searchAnswers(kept, before)).toEqual(before);
});
test("changing between being in Accra and travelling forgets the old place and distance", () => {
  const before = { where: "travelling" as const, start: { area: "help me choose" }, maxDistanceKm: 20 };
  expect(searchAnswers(blank, before)).toEqual({ where: "inAccra" });
});
