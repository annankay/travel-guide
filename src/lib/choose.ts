import {
  AREAS, BUDGET_LEVELS, MAX_ACTIVITIES, MAX_DISTANCE_KM, MAX_SAME_TYPE, MAX_STAYS, MIN_ACTIVITIES,
  WIDER_DISTANCE_TIMES,
} from "../config/settings";
import { distanceKm } from "./distance";
import { accraDate, firstOpenDate, isOpenAt, isRecentlyChecked, listDates, shortDate } from "./time";
import type { Budget, Offer, Pick, Place, Point, Results, Search, SharedList } from "./types";

type Candidate = { place: Place; distanceKm: number };
type Start = { point: Point; area: string | null };
/** The parts of a search that a "why picked" line may mention. */
type Wishes = Omit<Search, "where" | "needs"> & { where: { group: Search["where"]["group"] } };

const budgetNumber = (budget: Budget) => BUDGET_LEVELS.indexOf(budget);
const distanceLimit = (s: Search) => s.maxDistanceKm ?? MAX_DISTANCE_KM[s.where.group];
const matchedMoods = (place: Place, s: Wishes) => place.moods.filter((m) => s.moods.includes(m));

/** Says when the place is open for this search, or null if it is closed. */
function whenOpen(place: Place, s: Wishes, now: Date): string | null {
  if (s.when === "today") {
    if (isOpenAt(place.openingHours, now)) return "open now";
    if (s.where.group === "inAccra") return null;
    return firstOpenDate(place.openingHours, [accraDate(now)], now) && "open later today";
  }
  const date = firstOpenDate(place.openingHours, s.when, now);
  return date && `open on ${shortDate(date)}`;
}

/** Rules shared by activities and stays. */
function candidates(places: Place[], kind: Place["kind"], s: Search, start: Start, now: Date): Candidate[] {
  return places
    .filter(
      (p) =>
        p.kind === kind &&
        budgetNumber(p.budget) <= budgetNumber(s.budget) &&
        p.suits.includes(s.who) &&
        isRecentlyChecked(p.dateChecked, now),
    )
    .map((place) => ({ place, distanceKm: distanceKm(start.point, place) }))
    .filter((c) => c.distanceKm <= distanceLimit(s));
}

/** Every activity that fits, best first. */
function rankActivities(places: Place[], s: Search, start: Start, now: Date): Candidate[] {
  return candidates(places, "activity", s, start, now)
    .filter((c) => matchedMoods(c.place, s).length > 0 && whenOpen(c.place, s, now))
    .sort(
      (a, b) =>
        matchedMoods(b.place, s).length - matchedMoods(a.place, s).length || a.distanceKm - b.distanceKm,
    );
}

/** Takes the best few, limiting repeats of a type unless nothing else fits. */
function takeMixed(ranked: Candidate[]): Candidate[] {
  const picked: Candidate[] = [];
  for (const c of ranked) {
    if (picked.length === MAX_ACTIVITIES) break;
    if (picked.filter((p) => p.place.type === c.place.type).length < MAX_SAME_TYPE) picked.push(c);
  }
  const spare = ranked.filter((c) => !picked.includes(c));
  return [...picked, ...spare.slice(0, MAX_ACTIVITIES - picked.length)];
}

function* orders<T>(items: T[]): Generator<T[]> {
  if (items.length === 0) yield [];
  for (let i = 0; i < items.length; i++) {
    for (const rest of orders(items.toSpliced(i, 1))) yield [items[i], ...rest];
  }
}

/**
 * Finds the order with the fewest same-type neighbours. For travellers, keeping
 * each area together matters more. Ties keep the better-ranked places first.
 * The list has at most 5 places, so trying every order is quick.
 */
function arrange(picked: Candidate[], groupByArea: boolean): Candidate[] {
  const cost = (list: Candidate[]) =>
    list.slice(1).reduce((total, { place }, i) => {
      const before = list[i].place;
      return total + (groupByArea && place.area !== before.area ? 100 : 0) + (place.type === before.type ? 1 : 0);
    }, 0);
  let best = picked;
  for (const order of orders(picked)) if (cost(order) < cost(best)) best = order;
  return best;
}

function averageDistance(place: Place, activities: Candidate[]): number {
  return activities.reduce((sum, a) => sum + distanceKm(place, a.place), 0) / activities.length;
}

/** Best stays first. Distances are from the activities, if there are any. */
function rankStays(places: Place[], s: Search, start: Start, activities: Candidate[], now: Date): Candidate[] {
  return candidates(places, "stay", s, start, now)
    .map((c) => (activities.length > 0 ? { ...c, distanceKm: averageDistance(c.place, activities) } : c))
    .sort(
      (a, b) => budgetNumber(b.place.budget) - budgetNumber(a.place.budget) || a.distanceKm - b.distanceKm,
    );
}

/** Where to measure from. "Help me choose" tries each area and keeps the best. */
function findStart(places: Place[], s: Search, now: Date): Start {
  if ("location" in s.where) return { point: s.where.location, area: null };
  const { area } = s.where;
  if (area !== "help me choose") {
    if (!Object.hasOwn(AREAS, area)) throw new Error(`Unknown area: ${area}`);
    return { point: AREAS[area], area };
  }

  const scored = Object.entries(AREAS).map(([name, point]) => {
    const start = { point, area: name };
    const activities = takeMixed(rankActivities(places, s, start, now));
    const stays = s.needs === "activities" ? [] : rankStays(places, s, start, activities, now);
    return {
      start,
      // Compared in this order. Higher is better.
      score: [
        stays.some((c) => c.place.area === name) ? 1 : 0,
        stays.length > 0 ? 1 : 0,
        activities.length,
        activities.reduce((sum, a) => sum + matchedMoods(a.place, s).length, 0),
        -activities.reduce((sum, a) => sum + a.distanceKm, 0),
        Math.min(stays.length, MAX_STAYS),
      ],
    };
  });
  scored.sort((a, b) => {
    const i = a.score.findIndex((value, index) => value !== b.score[index]);
    return i < 0 ? 0 : b.score[i] - a.score[i];
  });
  return scored[0].start;
}

const countActivities = (places: Place[], s: Search, now: Date) =>
  rankActivities(places, s, findStart(places, s, now), now).length;

/** Only offers changes that really find more places. */
function findOffers(places: Place[], s: Search, found: number, now: Date): Offer[] {
  const offers: Offer[] = [];
  const budget = BUDGET_LEVELS.slice(budgetNumber(s.budget) + 1).find(
    (level) => countActivities(places, { ...s, budget: level }, now) > found,
  );
  if (budget) offers.push({ change: "budget", budget });

  const maxDistanceKm = distanceLimit(s) * WIDER_DISTANCE_TIMES;
  if (countActivities(places, { ...s, maxDistanceKm }, now) > found) {
    offers.push({ change: "distance", maxDistanceKm });
  }
  return offers;
}

const GROUP_WORDS = { alone: "people on their own", couple: "couples", friends: "friends", family: "families" };

const distanceWords = (km: number, start: Start) =>
  `about ${km.toFixed(1)} km from ${start.area ? `the middle of ${start.area}` : "you"}`;

/** Joins only the facts that are true, so the line never says more than it should. */
function sentence(facts: (string | false | null)[]): string {
  const text = facts.filter(Boolean).join(", ");
  return text && `${text[0].toUpperCase()}${text.slice(1)}.`;
}

/** "start" is null when we don't know where to measure from. */
function whyActivity(c: Candidate, s: Wishes, start: Start | null, now: Date): string {
  const moods = matchedMoods(c.place, s);
  return sentence([
    moods.length > 0 && `matches ${moods.join(" & ")}`,
    c.place.suits.includes(s.who) && `suits ${GROUP_WORDS[s.who]}`,
    whenOpen(c.place, s, now),
    start && distanceWords(c.distanceKm, start),
  ]);
}

function whyStay(c: Candidate, s: Wishes, start: Start | null, hasActivities: boolean, whose = "your"): string {
  const difference = budgetNumber(c.place.budget) - budgetNumber(s.budget);
  return sentence([
    difference === 0 && `matches ${whose} ${s.budget} budget`,
    difference < 0 && `below ${whose} budget`,
    c.place.suits.includes(s.who) && `suits ${GROUP_WORDS[s.who]}`,
    hasActivities
      ? `about ${c.distanceKm.toFixed(1)} km on average from the activities picked`
      : start && distanceWords(c.distanceKm, start),
  ]);
}

export function choosePlaces(places: Place[], s: Search, now: Date): Results {
  const travelling = s.where.group === "travelling";
  const start = findStart(places, s, now);

  const ranked = s.needs === "stay" ? [] : rankActivities(places, s, start, now);
  const activities = arrange(takeMixed(ranked), travelling);
  const stays = s.needs === "activities" ? [] : rankStays(places, s, start, activities, now).slice(0, MAX_STAYS);

  return {
    area: start.area,
    ...explain(activities, stays, s, start, now),
    showStaysFirst: travelling && s.needs !== "activities",
    tooFew:
      s.needs !== "stay" && ranked.length < MIN_ACTIVITIES
        ? { found: ranked.length, offers: findOffers(places, s, ranked.length, now) }
        : null,
  };
}

function explain(activities: Candidate[], stays: Candidate[], s: Search, start: Start, now: Date) {
  return {
    activities: activities.map((c): Pick => ({ ...c, why: whyActivity(c, s, start, now) })),
    stays: stays.map((c): Pick => ({ ...c, why: whyStay(c, s, start, activities.length > 0) })),
  };
}

/** Good matches of this kind that the visitor has not seen yet, best first. */
function unseen(places: Place[], s: Search, now: Date, current: Results, kind: Place["kind"], seen: string[]) {
  // Keep the area that "help me choose" already settled on.
  const settled: Search = current.area ? { ...s, where: { ...s.where, area: current.area } } : s;
  const start = findStart(places, settled, now);
  const ranked =
    kind === "activity"
      ? rankActivities(places, s, start, now)
      : rankStays(places, s, start, current.activities, now);
  return { start, ranked: ranked.filter((c) => !seen.includes(c.place.id)) };
}

export function hasAnother(
  places: Place[], s: Search, now: Date, current: Results, kind: Place["kind"], seen: string[],
): boolean {
  return unseen(places, s, now, current, kind, seen).ranked.length > 0;
}

/** Swaps one place for the next best one, or returns null if there are no more. */
export function showAnother(
  places: Place[], s: Search, now: Date, current: Results, id: string, seen: string[],
): Results | null {
  const isActivity = current.activities.some((p) => p.place.id === id);
  const { start, ranked } = unseen(places, s, now, current, isActivity ? "activity" : "stay", seen);
  const list: Candidate[] = isActivity ? current.activities : current.stays;
  const position = list.findIndex((c) => c.place.id === id);
  if (ranked.length === 0 || position < 0) return null;
  if (!isActivity) {
    return { ...current, ...explain(current.activities, list.with(position, ranked[0]), s, start, now) };
  }

  const others = list.toSpliced(position, 1);
  const sameType = (c: Candidate) => others.filter((o) => o.place.type === c.place.type).length;
  const next = ranked.find((c) => sameType(c) < MAX_SAME_TYPE) ?? ranked[0];

  let place = position;
  if (s.where.group === "travelling" && next.place.area !== list[position].place.area) {
    // Put it with its own area, or at the end if that area is new.
    const last = others.findLastIndex((o) => o.place.area === next.place.area);
    place = last < 0 ? others.length : last + 1;
  }
  const activities = others.toSpliced(place, 0, next);
  const stays = current.stays.map((c) => ({ ...c, distanceKm: averageDistance(c.place, activities) }));
  return { ...current, ...explain(activities, stays, s, start, now) };
}

/** Rebuilds a shared list, using only facts that are still true today. */
export function describeShared(places: Place[], list: SharedList, now: Date) {
  const wishes: Wishes = { ...list, where: { group: list.group }, when: listDates(list.from, list.to) };
  const start = list.area ? { point: AREAS[list.area], area: list.area } : null;

  const find = (ids: string[], kind: Place["kind"]): Candidate[] =>
    ids
      .map((id) => places.find((p) => p.id === id && p.kind === kind && isRecentlyChecked(p.dateChecked, now)))
      .filter((p) => p !== undefined)
      .map((place) => ({ place, distanceKm: start ? distanceKm(start.point, place) : 0 }));

  const activities = find(list.activityIds, "activity");
  const stays = find(list.stayIds, "stay").map((c) =>
    activities.length > 0 ? { ...c, distanceKm: averageDistance(c.place, activities) } : c,
  );
  return {
    activities: activities.map((c): Pick => ({ ...c, why: whyActivity(c, wishes, start, now) })),
    stays: stays.map((c): Pick => ({ ...c, why: whyStay(c, wishes, start, activities.length > 0, "the") })),
    missing: list.activityIds.length + list.stayIds.length - activities.length - stays.length,
    datesPassed: list.to < accraDate(now),
  };
}
