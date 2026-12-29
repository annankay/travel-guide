"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { describeShared } from "../../lib/choose";
import { readShareText } from "../../lib/share";
import type { Place, SharedList } from "../../lib/types";
import { PlaceLists } from "../cards";
import { WHO, capital, whenText } from "../labels";
import { ListSkeleton } from "../skeleton";

/** Opens a shared link. The list is after the # so it is never sent to the site. */
export function SharedListPage({ places }: { places: Place[] }) {
  const [list, setList] = useState<SharedList | null | "opening">("opening");
  useEffect(() => {
    const read = () => setList(readShareText(window.location.hash.slice(1)));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  if (list === "opening") return <ListSkeleton />;

  const makeMyOwn = <Link className="main-button" href="/">Make my own list</Link>;
  if (!list) {
    return (
      <main>
        <h1>This link doesn&apos;t work</h1>
        <p>Part of it may be missing. Ask the person who sent it to share it again, or make your own list.</p>
        {makeMyOwn}
      </main>
    );
  }

  const shown = describeShared(places, list, new Date());
  const facts = [
    list.area, whenText({ from: list.from, to: list.to }), WHO[list.who], `${capital(list.budget)} budget`, capital(list.moods.join(", ")),
  ].filter(Boolean);

  return (
    <main className="list">
      <h1>A list shared with you</h1>
      <p className="intro">Made for: {facts.join(" · ")}</p>
      {shown.datesPassed && <p className="message">The dates for this list have passed. Check the opening hours before you go.</p>}
      {shown.missing > 0 && (
        <p className="message">
          {shown.missing === 1 ? "1 place on this list is" : `${shown.missing} places on this list are`} no longer available.
        </p>
      )}
      <PlaceLists {...shown} travelling={list.group === "travelling"} />
      <div className="end">{makeMyOwn}</div>
    </main>
  );
}
