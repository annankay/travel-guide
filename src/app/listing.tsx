"use client";

import Link, { useLinkStatus } from "next/link";
import { useEffect, useState } from "react";
import { priceText } from "../lib/card-text";
import { isOpenAt } from "../lib/time";
import type { Place } from "../lib/types";
import { capital } from "./labels";
import { Photo } from "./photo";

/** The time on the visitor's phone. Null until the page has loaded there. */
export function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  return now;
}

/** Shows that a tap worked while the place's page is on its way. */
function Opening() {
  const { pending } = useLinkStatus();
  return pending && <span className="opening" role="status"><span className="unseen">Opening</span></span>;
}

/** A small tile that leads to the place's own page. */
function Listing({ place, now }: { place: Place; now: Date | null }) {
  return (
    <li>
      <Link className="listing" href={`/place/${place.id}`} prefetch={false}>
        <Photo place={place} sizes="(min-width: 64rem) 17rem, (min-width: 40rem) 30vw, 160px" />
        {now && isOpenAt(place.openingHours, now) && <span className="open-now">Open now</span>}
        <Opening />
        <strong>{place.name}</strong>
        <span>{capital(place.type)} in {place.area}</span>
        <span className="listing-price">{priceText(place)}</span>
      </Link>
    </li>
  );
}

export function Listings({ places }: { places: Place[] }) {
  const now = useNow();
  return <ul className="listings">{places.map((place) => <Listing key={place.id} place={place} now={now} />)}</ul>;
}
