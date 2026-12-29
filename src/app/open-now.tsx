"use client";

import { isOpenAt } from "../lib/time";
import { useNow } from "./listing";

export function OpenNow({ hours }: { hours: string }) {
  const now = useNow();
  if (!hours || !now) return null;
  return <p className="status">{isOpenAt(hours, now) ? "Open now" : "Closed now"}</p>;
}
