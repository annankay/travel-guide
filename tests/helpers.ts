import type { Place, Search } from "../src/lib/types";

/** Monday 28 December 2026, 12:00 in Accra. */
export const NOW = new Date("2026-12-28T12:00:00Z");
export const OSU = { latitude: 5.556, longitude: -0.182 };

let count = 0;
export function place(changes: Partial<Place> = {}): Place {
  count += 1;
  return {
    id: `test-${count}`,
    name: `Test Place ${count}`,
    kind: "activity",
    type: `type-${count}`,
    area: "Osu",
    ...OSU,
    moods: ["food"],
    suits: ["alone", "couple", "friends", "family"],
    budget: "low",
    priceRange: "GHS 20-50",
    openingHours: "Daily 08:00-22:00",
    phone: "",
    whatsapp: "",
    photo: "",
    photoPermission: false,
    photoCredit: "",
    source: "",
    dateChecked: "2026-12-01",
    isSample: false,
    ...changes,
  };
}

export const stay = (changes: Partial<Place> = {}) =>
  place({ kind: "stay", type: "hotel", moods: [], openingHours: "", ...changes });

export function search(changes: Partial<Search> = {}): Search {
  return {
    where: { group: "inAccra", area: "Osu" },
    when: "today",
    who: "friends",
    budget: "medium",
    moods: ["food"],
    needs: "activities",
    ...changes,
  };
}

/** A point this many km north of Osu. */
export const north = (km: number) => ({
  latitude: OSU.latitude + km / 111.195,
  longitude: OSU.longitude,
});
