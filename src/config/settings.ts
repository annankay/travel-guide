// ALL THE NUMBERS YOU MAY WANT TO CHANGE LIVE IN THIS FILE.
// Everything marked PLACEHOLDER is a guess, waiting for you to confirm it.

/** Change false to true once you have checked every PLACEHOLDER below. */
export const SETTINGS_CONFIRMED: boolean = false;

/** Shown on the privacy page, so visitors can report mistakes. Everyone can see it. */
export const CONTACT_EMAIL: string = "";

export const BUDGET_LEVELS = ["low", "medium", "high"] as const;

/** PLACEHOLDER: cedi ranges shown beside each budget choice. */
export const BUDGET_RANGES = {
  // Per person, per activity
  activity: {
    low: "Up to GHS 100",
    medium: "GHS 100 to 300",
    high: "Over GHS 300",
  },
  // Per room, per night
  stay: {
    low: "Up to GHS 800",
    medium: "GHS 800 to 2,500",
    high: "Over GHS 2,500",
  },
};

/** PLACEHOLDER: how far to look, in straight-line kilometres. */
export const MAX_DISTANCE_KM = {
  inAccra: 5,
  travelling: 15,
};

/** "Look further away" multiplies the distance limit by this. */
export const WIDER_DISTANCE_TIMES = 2;

/** Places not checked within this many months are not shown. */
export const MAX_MONTHS_SINCE_CHECK = 6;

export const MIN_ACTIVITIES = 3;
export const MAX_ACTIVITIES = 5;
export const MAX_STAYS = 3;

/** Try not to show more than this many activities of one type. */
export const MAX_SAME_TYPE = 2;

/** PLACEHOLDER: areas and the rough middle point of each one. */
export const AREAS: Record<string, { latitude: number; longitude: number }> = {
  "Accra Central": { latitude: 5.548, longitude: -0.205 },
  Adabraka: { latitude: 5.561, longitude: -0.208 },
  Achimota: { latitude: 5.615, longitude: -0.23 },
  "Airport Residential": { latitude: 5.605, longitude: -0.18 },
  Cantonments: { latitude: 5.58, longitude: -0.172 },
  "East Legon": { latitude: 5.636, longitude: -0.161 },
  Jamestown: { latitude: 5.534, longitude: -0.212 },
  Kokomlemle: { latitude: 5.578, longitude: -0.208 },
  Labadi: { latitude: 5.56, longitude: -0.15 },
  Labone: { latitude: 5.568, longitude: -0.172 },
  Legon: { latitude: 5.65, longitude: -0.187 },
  Osu: { latitude: 5.556, longitude: -0.182 },
  Ridge: { latitude: 5.563, longitude: -0.197 },
  "Roman Ridge": { latitude: 5.604, longitude: -0.193 },
  Teshie: { latitude: 5.583, longitude: -0.105 },
};

export const MOODS = [
  "beach",
  "culture and history",
  "art",
  "food",
  "nightlife",
  "nature",
  "shopping",
  "family fun",
] as const;

export const GROUPS = ["alone", "couple", "friends", "family"] as const;

/** The most days someone can choose for one search. */
export const MAX_DAYS = 30;

/** A generous box around Accra. Catches typing mistakes and far-away visitors. */
export const ACCRA_BOUNDS = { latitude: [5.4, 5.9], longitude: [-0.5, 0.2] } as const;
