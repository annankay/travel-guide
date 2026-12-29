"use client";

import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { AREAS, BUDGET_LEVELS, BUDGET_RANGES, GROUPS, MOODS } from "../config/settings";
import type { Answers } from "../lib/answers";
import { MY_LOCATION, browse, searchAnswers, type Filter, type SearchBar } from "../lib/browse";
import type { Place } from "../lib/types";
import { Icon, moodIcon } from "./icons";
import { WHERE, WHO, capital } from "./labels";
import { Listings } from "./listing";

function readAnswers({ where = "inAccra", start, when, who, budget }: Answers): SearchBar {
  return {
    where, who: who ?? "", budget: budget ?? "",
    area: !start ? "" : "area" in start ? start.area : MY_LOCATION,
    when: typeof when === "object" ? "dates" : when ?? "",
  };
}

type SearchProps = { places: Place[]; answers: Answers; answer: (change: Answers) => void };

function Search({ places, answers, answer }: SearchProps) {
  const [bar, setBar] = useState(() => readAnswers(answers));
  const set = (change: Partial<SearchBar>) => setBar({ ...bar, ...change });
  const travelling = bar.where === "travelling";
  /** The grey note beside an area, such as "4 places". */
  const placesIn = (area: string) => {
    const count = places.filter((p) => p.area === area).length;
    return count === 1 ? "1 place" : count > 1 ? `${count} places` : undefined;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const empty = { start: undefined, when: undefined, who: undefined, budget: undefined, maxDistanceKm: undefined };
    answer({ ...empty, ...searchAnswers(bar, answers) });
  };

  return (
    <form className="search" onSubmit={submit}>
      <fieldset className="tabs">
        <legend className="unseen">Where are you now?</legend>
        {(["inAccra", "travelling"] as const).map((where) => (
          <label key={where}>
            <input type="radio" name="where" checked={bar.where === where} onChange={() => set({ where, area: "" })} />
            {WHERE[where]}
          </label>
        ))}
      </fieldset>
      <div className="search-bar">
        <label>
          <span>{travelling ? "Staying in" : "Look around"}</span>
          <select value={bar.area} onChange={(e) => set({ area: e.target.value })}>
            <option value="">Any area</option>
            {bar.area === MY_LOCATION && <option value={MY_LOCATION}>Near me</option>}
            {travelling && <option value="help me choose">Help me choose</option>}
            {Object.keys(AREAS).map((area) => <option key={area} data-note={placesIn(area)}>{area}</option>)}
          </select>
        </label>
        <label>
          <span>When</span>
          <select value={bar.when} onChange={(e) => set({ when: e.target.value as SearchBar["when"] })}>
            <option value="">Any day</option>
            <option value="today">Today</option>
            <option value="weekend">This weekend</option>
            {typeof answers.when === "object" && <option value="dates">Chosen dates</option>}
          </select>
        </label>
        <label>
          <span>Who</span>
          <select value={bar.who} onChange={(e) => set({ who: e.target.value as SearchBar["who"] })}>
            <option value="">Add who</option>
            {GROUPS.map((who) => <option key={who} value={who}>{WHO[who]}</option>)}
          </select>
        </label>
        <label>
          <span>Budget</span>
          <select value={bar.budget} onChange={(e) => set({ budget: e.target.value as SearchBar["budget"] })}>
            <option value="">Add budget</option>
            {BUDGET_LEVELS.map((budget) => (
              <option key={budget} value={budget} data-note={BUDGET_RANGES[travelling ? "stay" : "activity"][budget]}>{capital(budget)}</option>
            ))}
          </select>
        </label>
        <button type="submit">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500 21 21" /></svg>
          Search
        </button>
      </div>
    </form>
  );
}

const FIRST = 8;
const TITLES = { activity: "Things to do", stay: "Places to stay" };

function Section({ title, places }: { title: string; places: Place[] }) {
  const [all, setAll] = useState(false);
  return (
    <section>
      <h2>{title}</h2>
      <Listings places={all ? places : places.slice(0, FIRST)} />
      {!all && places.length > FIRST && (
        <button type="button" className="second-button show-all" onClick={() => setAll(true)}>Show all {places.length}</button>
      )}
    </section>
  );
}

/** The first screen: a search bar, then every place in the guide to look through. */
export function HomeScreen(props: SearchProps) {
  const { places } = props;
  const [filter, setFilter] = useState<Filter | "all">("all");
  const list = useRef<HTMLDivElement>(null);
  const now = new Date();
  const tabs: [Filter | "all", string, Parameters<typeof Icon>[0]["name"]][] = [
    ["all", "All", "all"], ["stay", "Stays", "stay"],
    ...MOODS.map((mood) => [mood, capital(mood), moodIcon(mood)] as [Filter, string, ReturnType<typeof moodIcon>]),
  ];
  const choose = (value: Filter | "all", event: MouseEvent<HTMLButtonElement>) => {
    setFilter(value);
    event.currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
    // Someone far down the page starts at the top of the new list.
    if (list.current && list.current.getBoundingClientRect().top < 0) list.current.scrollIntoView();
  };
  const kinds = filter === "all" ? (["activity", "stay"] as const) : [filter];

  return (
    <>
      <div className="intro-band">
        <h1 tabIndex={-1}>Find things to do in Accra, and somewhere to stay</h1>
        <Search {...props} />
      </div>
      <div className="categories">
        <div role="group" aria-label="Type of place">
          {tabs.map(([value, label, icon]) => (
            <button type="button" key={value} aria-pressed={filter === value} onClick={(event) => choose(value, event)}>
              <Icon name={icon} />{label}
            </button>
          ))}
        </div>
      </div>
      <div className="sections" ref={list}>
        {kinds.map((kind) => (
          <Section key={`${filter} ${kind}`} title={kind === "activity" || kind === "stay" ? TITLES[kind] : capital(kind)} places={browse(places, kind, now)} />
        ))}
      </div>
    </>
  );
}
