import type { Answers } from "./answers";
import { photoLabel } from "./card-text";
import { distanceKm } from "./distance";
import { isRecentlyChecked } from "./time";
import type { Budget, Group, Mood, Place } from "./types";

export type Filter = Place["kind"] | Mood;

const photoRank = ({ photo }: Place) => (!photo ? 2 : photoLabel(photo) ? 1 : 0);

/** Places of one kind or mood, with photos of the place itself first. Leaves out places nobody has checked lately. */
export const browse = (places: Place[], filter: Filter, now: Date) =>
  places
    .filter((p) => isRecentlyChecked(p.dateChecked, now) && (p.kind === filter || p.moods.some((m) => m === filter)))
    .sort((a, b) => photoRank(a) - photoRank(b));

export const nearby = (place: Place, places: Place[], count: number, now: Date) =>
  places
    .filter((p) => p.id !== place.id && isRecentlyChecked(p.dateChecked, now))
    .sort((a, b) => distanceKm(place, a) - distanceKm(place, b))
    .slice(0, count);

/** What the search bar holds. Empty means "ask me". */
export type SearchBar = {
  where: NonNullable<Answers["where"]>;
  area: string;
  when: "" | "today" | "weekend" | "dates";
  who: "" | Group;
  budget: "" | Budget;
};
export const MY_LOCATION = "my location";

/** Turns the search bar into answers. The questions then ask for anything left empty. */
export function searchAnswers({ where, area, when, who, budget }: SearchBar, before: Answers): Answers {
  const start = area === MY_LOCATION ? before.start : area ? { area } : undefined;
  const days = when === "dates" ? before.when : when || undefined;
  return { where, ...(start && { start }), ...(days && { when: days }), ...(who && { who }), ...(budget && { budget }) };
}
