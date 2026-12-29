"use client";

import { useEffect, useRef } from "react";
import { MAX_DISTANCE_KM } from "../config/settings";
import type { Answers, Step } from "../lib/answers";
import { hasAnother, showAnother } from "../lib/choose";
import type { Offer, Place, Results, Search } from "../lib/types";
import { PlaceLists } from "./cards";
import { NEEDS, WHERE, WHO, capital, whenText } from "./labels";
import { ShareButton } from "./share-button";

/** The list on screen, and every place shown so far. */
export type Shown = { search: Search; results: Results; seen: string[]; now: Date };

type Props = {
  places: Place[];
  answers: Answers;
  shown: Shown;
  setShown: (shown: Shown) => void;
  change: (step: Step) => void;
  searchAgain: (change: Answers) => void;
  startAgain: () => void;
};

export function ResultsPage({ places, answers, shown, setShown, change, searchAgain, startAgain }: Props) {
  const { search, results, seen, now } = shown;
  const { where, start, when, who, budget, moods, needs, maxDistanceKm } = answers as Required<Answers>;
  const helped = "area" in start && start.area === "help me choose";
  const found = results.activities.length;
  const nothing = found + results.stays.length === 0;
  const page = useRef<HTMLDivElement>(null);
  const newPlace = useRef<string | null>(null);

  // After "Show me another", move to the new card so it isn't missed.
  useEffect(() => {
    if (!newPlace.current) return;
    page.current?.querySelector<HTMLElement>(`[data-place="${newPlace.current}"]`)?.focus();
    newPlace.current = null;
  }, [results]);

  const swap = (id: string) => {
    const time = new Date();
    const next = showAnother(places, search, time, results, id, seen);
    if (!next) return setShown({ ...shown, now: time });
    const added = [...next.activities, ...next.stays].map((p) => p.place.id).filter((i) => !seen.includes(i));
    newPlace.current = added[0];
    setShown({ search, results: next, seen: [...seen, ...added], now: time });
  };
  const canSwap = (kind: Place["kind"]) => hasAnother(places, search, now, results, kind, seen);
  const moreActivities = canSwap("activity");
  const moreStays = canSwap("stay");
  const seenCount = (kind: Place["kind"]) => places.filter((p) => p.kind === kind && seen.includes(p.id)).length;

  const answered: [Step, string, string][] = [
    ["where", "You are", WHERE[where]],
    ["area", "Where", "location" in start ? "Near me" : capital(start.area)],
    ["when", "When", whenText(when)],
    ["who", "Who", WHO[who]],
    ["budget", "Budget", capital(budget)],
    ["moods", "Mood", capital(moods.join(", "))],
    ["needs", "Looking for", needs === "both" ? "Things to do and a stay" : NEEDS[needs]],
  ];

  const offerButton = (offer: Offer) =>
    offer.change === "budget" ? (
      <button type="button" key="budget" onClick={() => searchAgain({ budget: offer.budget })}>Try a {offer.budget} budget</button>
    ) : (
      <button type="button" key="distance" onClick={() => searchAgain({ maxDistanceKm: offer.maxDistanceKm })}>
        Look up to {offer.maxDistanceKm} km away
      </button>
    );

  const tooFew = results.tooFew && (
    <div className="message">
      <p>
        {found === 0 ? "No activities matched your answers." : `Only ${found} ${found === 1 ? "activity" : "activities"} matched your answers.`}{" "}
        {results.tooFew.offers.length > 0 ? "You could find more this way:" : "Spending more or looking further away didn't help either. Try another mood or day."}
      </p>
      {results.tooFew.offers.length > 0 && <div className="offers">{results.tooFew.offers.map(offerButton)}</div>}
    </div>
  );
  const noStays = needs !== "activities" && results.stays.length === 0 && (
    <p className="message">No stays matched your answers. Try changing an answer above.</p>
  );

  return (
    <div ref={page}>
      <h1 tabIndex={-1}>{nothing ? "No matches this time" : "Your Accra list"}</h1>
      {helped && !nothing && <p className="intro">We chose <strong>{results.area}</strong>, the area with the best matches for your answers.</p>}
      <p className="hint">Tap an answer to change it.</p>
      <div className="answers">
        {answered.map(([step, label, text]) => (
          <button type="button" key={step} onClick={() => change(step)}>
            <i className="unseen">Change </i><span>{label} </span>{text}
          </button>
        ))}
        {maxDistanceKm && (
          <button type="button" onClick={() => searchAgain({ maxDistanceKm: undefined })}>
            Up to {maxDistanceKm} km away. Go back to {MAX_DISTANCE_KM[where]} km
          </button>
        )}
      </div>
      <PlaceLists
        activities={results.activities}
        stays={results.stays}
        travelling={where === "travelling"}
        activitiesMessage={tooFew}
        staysMessage={noStays}
        anotherActivity={moreActivities ? swap : undefined}
        anotherStay={moreStays ? swap : undefined}
        seenAllActivities={!moreActivities && seenCount("activity") > found}
        seenAllStays={!moreStays && seenCount("stay") > results.stays.length}
      />
      {(noStays || (needs !== "stay" && found === 0)) && (
        <p className="hint after">To help us add places, we save the type of search that found nothing, such as &quot;Osu, family, beach, low budget&quot;. We don&apos;t save your name, your phone&apos;s location or exact dates.</p>
      )}
      <div className="end">
      {!nothing && <ShareButton search={search} results={results} />}
      <button type="button" className="second-button" onClick={startAgain}>Start again</button>
      </div>
    </div>
  );
}
