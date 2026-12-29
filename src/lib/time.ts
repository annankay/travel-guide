import { MAX_DAYS, MAX_MONTHS_SINCE_CHECK } from "../config/settings";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY = 24 * 60;
const WEEK = 7 * DAY;

/** Times are minutes after midnight. After-midnight closing goes above 1440. */
export type Span = { day: number; open: number; close: number };

const accraFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Accra",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function accraParts(now: Date) {
  const parts = Object.fromEntries(accraFormat.formatToParts(now).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** Today's date in Accra, as YYYY-MM-DD. */
export const accraDate = (now: Date) => accraParts(now).date;

const asUtc = (date: string) => new Date(`${date}T00:00:00Z`);
const weekday = (date: string) => asUtc(date).getUTCDay();
const addDays = (date: string, days: number) =>
  new Date(asUtc(date).getTime() + days * DAY * 60_000).toISOString().slice(0, 10);

/** Every date from first to last. Stops just past the limit, so a bad date can't run forever. */
export function listDates(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let date = from; date <= to && dates.length <= MAX_DAYS; date = addDays(date, 1)) dates.push(date);
  return dates;
}

export function isRealDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = asUtc(text);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** Saturday and Sunday, or just Sunday if it is already Sunday. */
export function weekendDates(now: Date): string[] {
  const today = accraDate(now);
  const day = weekday(today);
  if (day === 0) return [today];
  const saturday = addDays(today, 6 - day);
  return [saturday, addDays(saturday, 1)];
}

export function isRecentlyChecked(dateChecked: string, now: Date): boolean {
  if (!isRealDate(dateChecked)) return false;
  const today = accraDate(now);
  const [year, month, day] = today.split("-").map(Number);
  // Day 0 of the following month is the last day of the month we want.
  const lastDay = new Date(Date.UTC(year, month - MAX_MONTHS_SINCE_CHECK, 0)).getUTCDate();
  const oldest = new Date(Date.UTC(year, month - 1 - MAX_MONTHS_SINCE_CHECK, Math.min(day, lastDay)));
  return dateChecked >= oldest.toISOString().slice(0, 10) && dateChecked <= today;
}

function readTime(text: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(text);
  if (!match) return null;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return Number(match[2]) < 60 && minutes <= DAY ? minutes : null;
}

/** Reads text such as "Mon-Thu 10:00-22:00; Fri-Sat 18:00-02:00; Sun closed". */
export function parseHours(text: string): { spans: Span[]; problem: string | null } {
  const fail = (problem: string) => ({ spans: [], problem });
  if (!text.trim()) return fail("is missing");

  const spans: Span[] = [];
  const closedDays = new Set<number>();
  for (const part of text.split(";").map((p) => p.trim()).filter(Boolean)) {
    const match = /^(Daily|[A-Z][a-z]{2})(?:-([A-Z][a-z]{2}))? (?:(closed)|([\d:]+)-([\d:]+))$/.exec(part);
    if (!match) return fail(`has a part I can't read: "${part}"`);
    const [, first, last, closed, openText, closeText] = match;

    const from = first === "Daily" ? 0 : DAYS.indexOf(first);
    const to = first === "Daily" ? 6 : DAYS.indexOf(last ?? first);
    if (from < 0 || to < 0 || (first === "Daily" && last)) return fail(`has a day I don't know in "${part}"`);
    const days = Array.from({ length: ((to - from + 7) % 7) + 1 }, (_, i) => (from + i) % 7);
    if (closed) {
      days.forEach((day) => closedDays.add(day));
      continue;
    }

    const open = readTime(openText);
    let close = readTime(closeText);
    if (open === null || close === null || open === DAY) return fail(`has a time I can't read in "${part}"`);
    if (open === close) return fail(`opens and closes at the same time in "${part}"`);
    if (close < open) close += DAY;

    for (const day of days) spans.push({ day, open, close });
  }
  // "Closed" always wins, so "Daily 09:00-17:00; Sun closed" is closed on Sunday.
  return { spans: spans.filter((s) => !closedDays.has(s.day)), problem: null };
}

export function isOpenAt(hours: string, now: Date): boolean {
  const { date, minute } = accraParts(now);
  const time = weekday(date) * DAY + minute;
  return parseHours(hours).spans.some((s) => {
    const start = s.day * DAY + s.open;
    const end = s.day * DAY + s.close;
    // The second check covers Saturday night running into Sunday.
    return (time >= start && time < end) || (time + WEEK >= start && time + WEEK < end);
  });
}

/** The first of these dates the place opens on, ignoring any time already gone. */
export function firstOpenDate(hours: string, dates: string[], now: Date): string | null {
  const { spans } = parseHours(hours);
  const { date: today, minute } = accraParts(now);
  const opens = (date: string) => {
    if (date < today) return false;
    const onDay = spans.filter((s) => s.day === weekday(date));
    if (date > today) return onDay.length > 0;
    return isOpenAt(hours, now) || onDay.some((s) => s.open > minute);
  };
  return [...dates].sort().find(opens) ?? null;
}

/** For example "Wed 30 Dec". */
export function shortDate(date: string): string {
  const month = asUtc(date).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  return `${DAYS[weekday(date)]} ${Number(date.slice(8))} ${month}`;
}
