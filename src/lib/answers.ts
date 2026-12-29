import { ACCRA_BOUNDS, MAX_DAYS } from "../config/settings";
import { accraDate, isRealDate, listDates, weekendDates } from "./time";
import type { Budget, Group, Mood, Point, Search } from "./types";

/** What the visitor has answered so far. Kept in the page's memory only. */
export type Answers = {
  where?: Search["where"]["group"];
  start?: { location: Point } | { area: string };
  when?: "today" | "weekend" | { from: string; to: string };
  who?: Group;
  budget?: Budget;
  moods?: Mood[];
  needs?: Search["needs"];
  /** Set when the visitor chose to look further away. */
  maxDistanceKm?: number;
};

export const STEPS = ["where", "area", "when", "who", "budget", "moods", "needs", "results"] as const;
export type Step = (typeof STEPS)[number];

function isAnswered(step: Step, a: Answers): boolean {
  if (step === "results") return true;
  if (step === "area") return a.start !== undefined;
  if (step === "moods") return (a.moods ?? []).length > 0;
  return a[step] !== undefined;
}

/** The screen that was asked for, or the first unanswered question before it. */
export function allowedStep(wanted: string, a: Answers): Step {
  const index = Math.max(0, STEPS.indexOf(wanted as Step));
  return STEPS.slice(0, index).find((step) => !isAnswered(step, a)) ?? STEPS[index];
}

/** Explains what is wrong with the chosen dates, or null if they are fine. */
export function datesProblem(from: string, to: string, now: Date): string | null {
  if (!isRealDate(from) || !isRealDate(to)) return "Choose a first day and a last day.";
  if (from < accraDate(now)) return "The first day is in the past. Choose today or later.";
  if (to < from) return "The last day must be the same as the first day, or after it.";
  if (listDates(from, to).length > MAX_DAYS) return `Choose ${MAX_DAYS} days or fewer.`;
  return null;
}

export function toSearch(a: Answers, now: Date): Search | null {
  if (allowedStep("results", a) !== "results") return null;
  const { where, start, when, who, budget, moods, needs } = a as Required<Answers>;
  return {
    where: { group: where, ...start } as Search["where"],
    when: when === "today" ? when : when === "weekend" ? weekendDates(now) : listDates(when.from, when.to),
    who, budget, moods, needs,
    ...(a.maxDistanceKm && { maxDistanceKm: a.maxDistanceKm }),
  };
}

export function isInAccra({ latitude, longitude }: Point): boolean {
  const { latitude: lat, longitude: lon } = ACCRA_BOUNDS;
  return latitude >= lat[0] && latitude <= lat[1] && longitude >= lon[0] && longitude <= lon[1];
}
