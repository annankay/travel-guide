"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AREAS, BUDGET_LEVELS, BUDGET_RANGES, GROUPS, MOODS } from "../config/settings";
import { datesProblem, isInAccra, type Answers } from "../lib/answers";
import { accraDate } from "../lib/time";
import type { Mood } from "../lib/types";
import { Icon, moodIcon } from "./icons";
import { NEEDS, WHO, capital, todayText, weekendText } from "./labels";

type Props = { answers: Answers; answer: (change: Answers) => void };

const Title = ({ children }: { children: ReactNode }) => <h1 tabIndex={-1}>{children}</h1>;

function Choice(props: { label: string; detail?: ReactNode; chosen: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="choice" aria-pressed={props.chosen} disabled={props.disabled} onClick={props.onClick}>
      <strong>{props.label}</strong>
      {props.detail && <span>{props.detail}</span>}
    </button>
  );
}

const keysOf = <T extends object>(object: T) => Object.keys(object) as (keyof T)[];

export function AreaQuestion({ answers, answer }: Props) {
  const [status, setStatus] = useState<"idle" | "finding" | string>("idle");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false; // Ignore a late location after leaving this screen.
    };
  }, []);

  const travelling = answers.where === "travelling";
  const chosenArea = answers.start && "area" in answers.start ? answers.start.area : null;

  const findMe = () => {
    const pickInstead = "Please pick an area below instead.";
    if (!navigator.geolocation) return setStatus(`Your browser can't share your location. ${pickInstead}`);
    setStatus("finding");
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        if (!active.current) return;
        const location = { latitude, longitude };
        if (isInAccra(location)) answer({ start: { location } });
        else setStatus(`You seem to be outside Accra. ${pickInstead}`);
      },
      () => active.current && setStatus(`We couldn't get your location. ${pickInstead}`),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  };

  return (
    <>
      <Title>{travelling ? "Which area will you stay in?" : "Where should we look?"}</Title>
      <div className="choices">
        {travelling ? (
          <Choice label="Help me choose" detail="We'll pick the area with the best matches for you"
            chosen={chosenArea === "help me choose"} onClick={() => answer({ start: { area: "help me choose" } })} />
        ) : (
          <Choice label={status === "finding" ? "Finding you…" : "Use my location"} disabled={status === "finding"}
            detail="Used for this search only. It stays on your phone."
            chosen={Boolean(answers.start && "location" in answers.start)} onClick={findMe} />
        )}
      </div>
      <p role="alert" className="error">{status !== "idle" && status !== "finding" && status}</p>
      <h2 className="or">Or pick an area</h2>
      <div className="choices two">
        {Object.keys(AREAS).map((area) => (
          <Choice key={area} label={area} chosen={chosenArea === area} onClick={() => answer({ start: { area } })} />
        ))}
      </div>
    </>
  );
}

export function WhenQuestion({ answers, answer }: Props) {
  const saved = typeof answers.when === "object" ? answers.when : null;
  const [picking, setPicking] = useState(saved !== null);
  const [from, setFrom] = useState(saved?.from ?? "");
  const [to, setTo] = useState(saved?.to ?? "");
  const [error, setError] = useState<string | null>(null);
  const today = accraDate(new Date());

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = datesProblem(from, to, new Date());
    setError(problem);
    if (!problem) answer({ when: { from, to } });
  };

  return (
    <>
      <Title>When?</Title>
      <div className="choices">
        <Choice label="Today" detail={todayText()} chosen={answers.when === "today"} onClick={() => answer({ when: "today" })} />
        <Choice label="This weekend" detail={weekendText()} chosen={answers.when === "weekend"} onClick={() => answer({ when: "weekend" })} />
        {!picking && <Choice label="Choose dates" chosen={false} onClick={() => setPicking(true)} />}
      </div>
      {picking && (
        <form onSubmit={submit} noValidate>
          <h2 className="or">Choose dates</h2>
          <div className="dates">
            <label>
              First day
              <input type="date" min={today} value={from} autoFocus={!saved}
                onChange={(e) => {
                  setFrom(e.target.value);
                  if (!to || to < e.target.value) setTo(e.target.value);
                }} />
            </label>
            <label>
              Last day
              <input type="date" min={from || today} value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          <p role="alert" className="error">{error}</p>
          <button type="submit" className="main-button">Continue</button>
        </form>
      )}
    </>
  );
}

export function WhoQuestion({ answers, answer }: Props) {
  return (
    <>
      <Title>Who is going?</Title>
      <div className="choices">
        {GROUPS.map((who) => (
          <Choice key={who} label={WHO[who]} chosen={answers.who === who} onClick={() => answer({ who })} />
        ))}
      </div>
    </>
  );
}

export function BudgetQuestion({ answers, answer }: Props) {
  return (
    <>
      <Title>What is your budget?</Title>
      <div className="choices">
        {BUDGET_LEVELS.map((budget) => (
          <Choice key={budget} label={capital(budget)} chosen={answers.budget === budget} onClick={() => answer({ budget })}
            detail={<>
              Activity: {BUDGET_RANGES.activity[budget]} per person<br />
              Stay: {BUDGET_RANGES.stay[budget]} per room, per night
            </>} />
        ))}
      </div>
    </>
  );
}

export function MoodsQuestion({ answers, answer }: Props) {
  const [moods, setMoods] = useState<Mood[]>(answers.moods ?? []);
  const [error, setError] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (moods.length === 0) setError(true);
    else answer({ moods });
  };

  return (
    <form onSubmit={submit}>
      <Title>What are you in the mood for?</Title>
      <fieldset>
        <legend>Pick one or more</legend>
        <div className="choices two moods">
          {MOODS.map((mood) => (
            <label key={mood} className="choice check">
              <Icon name={moodIcon(mood)} />
              <input type="checkbox" checked={moods.includes(mood)}
                onChange={(e) => {
                  setError(false);
                  setMoods(e.target.checked ? [...moods, mood] : moods.filter((m) => m !== mood));
                }} />
              <strong>{capital(mood)}</strong>
            </label>
          ))}
        </div>
      </fieldset>
      <p role="alert" className="error">{error && "Pick at least one to continue."}</p>
      <button type="submit" className="main-button">Continue</button>
    </form>
  );
}

export function NeedsQuestion({ answers, answer }: Props) {
  return (
    <>
      <Title>What do you need?</Title>
      <div className="choices">
        {keysOf(NEEDS).map((needs) => (
          <Choice key={needs} label={NEEDS[needs]} chosen={answers.needs === needs} onClick={() => answer({ needs })} />
        ))}
      </div>
    </>
  );
}
