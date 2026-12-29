"use client";

import Link from "next/link";
import { useState } from "react";
import { longDate } from "../../lib/card-text";
import type { Status } from "../../lib/manage-places";
import { markChecked, setHidden } from "./actions";

type Item = { id: string; name: string; kind: string; area: string; checked: string; hidden: boolean; status: Status };

const GROUPS: [Status["group"], string][] = [
  ["attention", "Needs attention"], ["showing", "Showing"], ["hidden", "Hidden"],
];

export function PlacesList({ places }: { places: Item[] }) {
  const [search, setSearch] = useState("");
  const words = search.trim().toLowerCase();
  const matching = places
    .filter((p) => `${p.name} ${p.area} ${p.kind}`.toLowerCase().includes(words))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <label className="field">
        Find a place
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, area or kind" />
      </label>
      {matching.length === 0 && <p>{places.length === 0 ? "There are no places yet." : "No places match."}</p>}
      {GROUPS.map(([group, title]) => {
        const items = matching.filter((p) => p.status.group === group);
        return items.length > 0 && (
          <section key={group}>
            <h2>{title} ({items.length})</h2>
            <ul className="cards">{items.map((place) => <PlaceItem key={place.id} place={place} />)}</ul>
          </section>
        );
      })}
    </>
  );
}

function PlaceItem({ place }: { place: Item }) {
  return (
    <li className="card card-body">
      <h3>{place.name}</h3>
      <p className="kind">{place.kind === "stay" ? "Stay" : "Activity"} in {place.area}. Last checked {longDate(place.checked)}</p>
      {place.status.group === "attention" && <p className="warning">{place.status.text}</p>}
      <div className="admin-buttons">
        <Link className="small-button" href={`/admin/place?id=${encodeURIComponent(place.id)}`} prefetch={false} aria-label={`Edit ${place.name}`}>Edit</Link>
        <form action={markChecked}>
          <input type="hidden" name="id" value={place.id} />
          <button type="submit" className="small-button" aria-label={`Mark ${place.name} as checked today`}>Checked today</button>
        </form>
        <form action={setHidden}>
          <input type="hidden" name="id" value={place.id} />
          <input type="hidden" name="hidden" value={place.hidden ? "no" : "yes"} />
          <button type="submit" className="small-button" aria-label={`${place.hidden ? "Show" : "Hide"} ${place.name}`}>
            {place.hidden ? "Show" : "Hide"}
          </button>
        </form>
      </div>
    </li>
  );
}
