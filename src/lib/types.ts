import type { BUDGET_LEVELS, GROUPS, MOODS } from "../config/settings";

export type Budget = (typeof BUDGET_LEVELS)[number];
export type Mood = (typeof MOODS)[number];
export type Group = (typeof GROUPS)[number];
export type Point = { latitude: number; longitude: number };

export type Place = Point & {
  id: string;
  name: string;
  kind: "activity" | "stay";
  type: string;
  area: string;
  moods: Mood[];
  suits: Group[];
  budget: Budget;
  priceRange: string;
  /** For example "Mon-Thu 10:00-22:00; Fri-Sat 18:00-02:00". Empty if unknown. */
  openingHours: string;
  phone: string;
  whatsapp: string;
  photo: string;
  photoPermission: boolean;
  photoCredit: string;
  /** The web page the details came from. Empty if checked in person or by phone. */
  source: string;
  /** YYYY-MM-DD */
  dateChecked: string;
  isSample: boolean;
};

export type Search = {
  where:
    | { group: "inAccra"; location: Point }
    | { group: "inAccra"; area: string }
    | { group: "travelling"; area: string | "help me choose" };
  /** "today", or a list of YYYY-MM-DD dates. */
  when: "today" | string[];
  who: Group;
  budget: Budget;
  moods: Mood[];
  needs: "activities" | "stay" | "both";
  /** Only set when the visitor asked to look further away. */
  maxDistanceKm?: number;
};

export type Pick = { place: Place; distanceKm: number; why: string };

export type Offer =
  | { change: "budget"; budget: Budget }
  | { change: "distance"; maxDistanceKm: number };

export type Results = {
  area: string | null;
  activities: Pick[];
  stays: Pick[];
  showStaysFirst: boolean;
  /** Set when activities were asked for and fewer than 3 matched. */
  tooFew: { found: number; offers: Offer[] } | null;
};

/** Everything a shared link holds. There is no field for a visitor's location. */
export type SharedList = {
  group: Search["where"]["group"];
  /** Null when the sender used their location. */
  area: string | null;
  from: string;
  to: string;
  who: Group;
  budget: Budget;
  moods: Mood[];
  activityIds: string[];
  stayIds: string[];
};
