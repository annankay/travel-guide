"use client";

import type { ReactNode } from "react";
import { hoursLines, longDate, priceText, sourceName } from "../lib/card-text";
import type { Pick, Place } from "../lib/types";
import { ContactLinks } from "./contact-links";
import { capital } from "./labels";
import { Photo } from "./photo";
import { PhotoCredit } from "./photo-credit";

type CardProps = { pick: Pick; heading: "h3" | "h4"; showAnother?: (id: string) => void };

function Card({ pick: { place, why }, heading: Heading, showAnother }: CardProps) {
  return (
    <li className={`card ${place.kind}`}>
      <Photo place={place} alt={place.name} sizes="(min-width: 48rem) 24rem, (min-width: 30rem) 92vw, 240px" />
      <PhotoCredit place={place} />
      <div className="card-body">
        <Heading tabIndex={-1} data-place={place.id}>{place.name}</Heading>
        <p className="kind">{capital(place.type)} in {place.area}</p>
        <p className="why">{why}</p>
        <dl>
          <dt>Price</dt>
          <dd>{priceText(place)}</dd>
          {place.kind === "activity" && (
            <>
              <dt>Hours</dt>
              <dd>{hoursLines(place.openingHours).map((line) => <div key={line}>{line}</div>)}</dd>
            </>
          )}
        </dl>
        <ContactLinks place={place} />
        {showAnother && (
          <button type="button" className="another" aria-label={`Show me another instead of ${place.name}`} onClick={() => showAnother(place.id)}>
            Show me another
          </button>
        )}
        <p className="checked">
          {place.source ? (
            <>
              Found online on {longDate(place.dateChecked)}, so confirm before you go.{" "}
              <a href={place.source} target="_blank" rel="noopener noreferrer" aria-label={`Source for ${place.name}: ${sourceName(place.source)}`}>{sourceName(place.source)}</a>
            </>
          ) : `Last checked: ${longDate(place.dateChecked)}`}
        </p>
      </div>
    </li>
  );
}

const Cards = ({ picks, ...rest }: { picks: Pick[] } & Omit<CardProps, "pick">) => (
  <ul className="cards">{picks.map((pick) => <Card key={pick.place.id} pick={pick} {...rest} />)}</ul>
);

type ListsProps = {
  activities: Pick[];
  stays: Pick[];
  /** Travellers see stays first, and activities grouped by area. */
  travelling: boolean;
  /** Messages shown above the cards. A section with neither is left out. */
  activitiesMessage?: ReactNode;
  staysMessage?: ReactNode;
  anotherActivity?: (id: string) => void;
  anotherStay?: (id: string) => void;
  /** Set once the visitor has swapped their way through every match. */
  seenAllActivities?: boolean;
  seenAllStays?: boolean;
};

export function PlaceLists(props: ListsProps) {
  const { activities, stays, travelling, activitiesMessage, staysMessage } = props;
  const areas = [...new Set(activities.map((p) => p.place.area))];

  const activitySection = (activities.length > 0 || activitiesMessage) && (
    <section key="activities">
      <h2>Things to do</h2>
      {activitiesMessage}
      {travelling
        ? areas.map((area) => (
            <div key={area}>
              <h3 className="area">{area}</h3>
              <Cards heading="h4" picks={activities.filter((p) => p.place.area === area)} showAnother={props.anotherActivity} />
            </div>
          ))
        : <Cards heading="h3" picks={activities} showAnother={props.anotherActivity} />}
      {props.seenAllActivities && <p className="message">You&apos;ve seen every activity that matches your answers.</p>}
    </section>
  );
  const staySection = (stays.length > 0 || staysMessage) && (
    <section key="stays">
      <h2>Places to stay</h2>
      {staysMessage}
      <Cards heading="h3" picks={stays} showAnother={props.anotherStay} />
      {props.seenAllStays && <p className="message">You&apos;ve seen every stay that matches your answers.</p>}
    </section>
  );

  return (
    <>
      {travelling ? [staySection, activitySection] : [activitySection, staySection]}
      {activities.length + stays.length > 0 && (
        <p className="hint after">Distances are approximate, measured in a straight line. The trip by road is longer.</p>
      )}
    </>
  );
}
