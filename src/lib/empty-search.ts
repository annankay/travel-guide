import { AREAS, BUDGET_LEVELS, GROUPS, MOODS } from "../config/settings";
import type { Answers } from "./answers";
import type { Results } from "./types";

/** The type of a search that found nothing. Never who, exactly where, or exact dates. */
const ALLOWED = {
  missing: ["activities", "stays", "activities and stays"],
  group: ["inAccra", "travelling"],
  area: [...Object.keys(AREAS), "help me choose", "used location"],
  when: ["today", "weekend", "chosen dates"],
  who: GROUPS,
  budget: BUDGET_LEVELS,
  distance: ["normal", "wider"],
} as const;

export type EmptySearch = Record<keyof typeof ALLOWED | "moods", string>;

const COLUMNS = ["missing", "group", "area", "when", "who", "budget", "moods", "distance"] as const;
export const EMPTY_SEARCH_HEADER = `date,${COLUMNS.join(",")}\n`;

/** Puts moods in a fixed order, so the same search always looks the same. */
const tidyMoods = (moods: readonly string[]) => MOODS.filter((m) => moods.includes(m)).join("|");

export function describeEmptySearch(a: Answers, results: Results): EmptySearch | null {
  const { where, start, when, who, budget, moods, needs, maxDistanceKm } = a as Required<Answers>;
  const missing = [
    needs !== "stay" && results.activities.length === 0 && "activities",
    needs !== "activities" && results.stays.length === 0 && "stays",
  ].filter(Boolean);
  if (missing.length === 0) return null;
  return {
    missing: missing.join(" and "),
    group: where,
    area: "area" in start ? start.area : "used location",
    when: typeof when === "string" ? when : "chosen dates",
    who,
    budget,
    moods: tidyMoods(moods),
    distance: maxDistanceKm ? "wider" : "normal",
  };
}

/** Checks what a browser sent. Anything unexpected is refused or dropped. */
export function readEmptySearch(data: unknown): EmptySearch | null {
  if (typeof data !== "object" || data === null) return null;
  const sent = data as Record<string, unknown>;
  const result: Partial<EmptySearch> = {};
  for (const [key, allowed] of Object.entries(ALLOWED) as [keyof typeof ALLOWED, readonly string[]][]) {
    const value = sent[key];
    if (typeof value !== "string" || !allowed.includes(value)) return null;
    result[key] = value;
  }
  if (typeof sent.moods !== "string") return null;
  const moods = sent.moods.split("|");
  if (!moods.every((m) => (MOODS as readonly string[]).includes(m))) return null;
  return { ...result, moods: tidyMoods(moods) } as EmptySearch;
}

export const emptySearchLine = (search: EmptySearch, date: string) =>
  `${[date, ...COLUMNS.map((c) => search[c])].join(",")}\n`;
