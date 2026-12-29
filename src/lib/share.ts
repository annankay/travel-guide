import { AREAS, BUDGET_LEVELS, GROUPS, MAX_ACTIVITIES, MAX_STAYS, MOODS } from "../config/settings";
import { accraDate, isRealDate } from "./time";
import type { Budget, Group, Mood, Results, Search, SharedList } from "./types";

/** Place ids go into links, so they must be simple. */
export const ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;

/** Keeps what the link needs. A visitor's own location is left behind here. */
export function toSharedList(s: Search, results: Results, now: Date): SharedList {
  const dates = s.when === "today" ? [accraDate(now)] : [...s.when].sort();
  return {
    group: s.where.group,
    area: results.area,
    from: dates[0],
    to: dates[dates.length - 1],
    who: s.who,
    budget: s.budget,
    moods: s.moods,
    activityIds: results.activities.map((p) => p.place.id),
    stayIds: results.stays.map((p) => p.place.id),
  };
}

export function writeShareText(list: SharedList): string {
  const parts = new URLSearchParams({ group: list.group });
  if (list.area) parts.set("area", list.area);
  parts.set("from", list.from);
  parts.set("to", list.to);
  parts.set("who", list.who);
  parts.set("budget", list.budget);
  parts.set("moods", list.moods.join("."));
  if (list.activityIds.length > 0) parts.set("do", list.activityIds.join("."));
  if (list.stayIds.length > 0) parts.set("stay", list.stayIds.join("."));
  return parts.toString();
}

/** Anyone can edit a link, so everything in it is checked. */
export function readShareText(text: string): SharedList | null {
  if (text.length > 2000) return null;
  const parts = new URLSearchParams(text);
  const get = (key: string) => parts.get(key) ?? "";
  const list = (key: string) => get(key).split(".").filter(Boolean);
  const allIn = (values: string[], allowed: readonly string[]) => values.every((v) => allowed.includes(v));

  const area = parts.get("area");
  const [group, from, to, who, budget] = ["group", "from", "to", "who", "budget"].map(get);
  const [moods, activityIds, stayIds] = ["moods", "do", "stay"].map(list);

  const good =
    allIn([group], ["inAccra", "travelling"]) &&
    (area === null || Object.hasOwn(AREAS, area)) &&
    isRealDate(from) && isRealDate(to) && from <= to &&
    allIn([who], GROUPS) &&
    allIn([budget], BUDGET_LEVELS) &&
    moods.length > 0 && allIn(moods, MOODS) &&
    activityIds.length + stayIds.length > 0 &&
    activityIds.length <= MAX_ACTIVITIES && stayIds.length <= MAX_STAYS &&
    [...activityIds, ...stayIds].every((id) => ID_PATTERN.test(id));
  if (!good) return null;

  return {
    group: group as SharedList["group"], area, from, to, who: who as Group, budget: budget as Budget,
    moods: moods as Mood[], activityIds, stayIds,
  };
}
