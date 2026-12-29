import { accraDate, shortDate, weekendDates } from "../lib/time";
import type { Answers } from "../lib/answers";
import type { Group, Search } from "../lib/types";

export const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

export const WHERE = { inAccra: "In Accra now", travelling: "Travelling there" };
export const WHO: Record<Group, string> = {
  alone: "Just me", couple: "Couple", friends: "Friends", family: "Family with children",
};
export const NEEDS: Record<Search["needs"], string> = {
  activities: "Things to do", stay: "A place to stay", both: "Both",
};

export const todayText = () => shortDate(accraDate(new Date()));
export const weekendText = () => weekendDates(new Date()).map(shortDate).join(" and ");

export function whenText(when: NonNullable<Answers["when"]>): string {
  if (when === "today") return "Today";
  if (when === "weekend") return "This weekend";
  return when.from === when.to ? shortDate(when.from) : `${shortDate(when.from)} to ${shortDate(when.to)}`;
}
