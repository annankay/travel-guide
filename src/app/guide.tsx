"use client";

import { useEffect, useRef, useState } from "react";
import { allowedStep, toSearch, type Answers, type Step } from "../lib/answers";
import { choosePlaces } from "../lib/choose";
import { describeEmptySearch } from "../lib/empty-search";
import type { Place } from "../lib/types";
import { HomeScreen } from "./home";
import { AreaQuestion, BudgetQuestion, MoodsQuestion, NeedsQuestion, WhenQuestion, WhoQuestion } from "./questions";
import { ResultsPage, type Shown } from "./results";

// "Where" and "area" are two halves of question 1.
const QUESTION_NUMBER: Record<Step, number> = { where: 1, area: 1, when: 2, who: 3, budget: 4, moods: 5, needs: 6, results: 6 };

/** Tells the site which type of search found nothing. No personal details. */
function reportEmptySearch(answers: Answers, shown: Shown) {
  const search = describeEmptySearch(answers, shown.results);
  if (!search) return;
  fetch("/api/empty-search", { method: "POST", body: JSON.stringify(search), keepalive: true }).catch(() => {
    // The visitor's list matters more than this record, so carry on.
  });
}

export function Guide({ places }: { places: Place[] }) {
  // Answers live in this page's memory only.
  const [answers, setAnswers] = useState<Answers>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [wanted, setWanted] = useState("");
  const [goingBack, setGoingBack] = useState(false); // Which way the questions slide.
  const step = allowedStep(wanted, answers);
  const top = useRef<HTMLDivElement>(null);
  const firstView = useRef(true);

  // Makes the phone's own Back button go to the previous question.
  useEffect(() => {
    const onBack = () => {
      setGoingBack(true);
      setWanted(window.location.hash.slice(1));
    };
    window.history.replaceState(null, "", window.location.pathname);
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  // Moves screen readers and keyboard users to the new heading.
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    window.scrollTo(0, 0);
    top.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  }, [step, answers]);

  const goTo = (next: Step) => {
    window.history.pushState(null, "", `#${next}`);
    setGoingBack(false);
    setWanted(next);
  };
  /** Saves an answer, then goes to the next unanswered question or the results. */
  const answer = (change: Answers) => {
    const next = { ...answers, ...change };
    setAnswers(next);

    // All the choosing happens here, on the visitor's own phone.
    const now = new Date();
    const search = toSearch(next, now);
    if (search) {
      const results = choosePlaces(places, search, now);
      const list = { search, results, seen: [...results.activities, ...results.stays].map((p) => p.place.id), now };
      setShown(list);
      reportEmptySearch(next, list);
    }
    goTo(allowedStep("results", next));
  };
  const props = { answers, answer };

  if (step === "results" && shown) {
    const startAgain = () => {
      setAnswers({});
      goTo("where");
    };
    return (
      <main ref={top} className="list">
        <ResultsPage {...{ places, answers, shown, setShown, startAgain }} change={goTo} searchAgain={answer} />
      </main>
    );
  }

  if (step === "where") {
    return <main ref={top} className="home"><HomeScreen {...props} places={places} /></main>;
  }

  return (
    <main ref={top}>
      <div className="progress">
        <button type="button" className="back" onClick={() => window.history.back()}>Back</button>
        <span>Question {QUESTION_NUMBER[step]} of 6</span>
        <progress max={6} value={QUESTION_NUMBER[step]} aria-hidden="true" />
      </div>
      <div key={step} className={goingBack ? "step from-left" : "step"}>
      {step === "area" && <AreaQuestion {...props} />}
      {step === "when" && <WhenQuestion {...props} />}
      {step === "who" && <WhoQuestion {...props} />}
      {step === "budget" && <BudgetQuestion {...props} />}
      {step === "moods" && <MoodsQuestion {...props} />}
      {step === "needs" && <NeedsQuestion {...props} />}
      </div>
    </main>
  );
}
