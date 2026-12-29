"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { AREAS, BUDGET_LEVELS, BUDGET_RANGES, GROUPS, MOODS } from "../../../config/settings";
import type { Row } from "../../../lib/places-csv";
import { WHO, capital } from "../../labels";
import { savePlace } from "../actions";

type Props = { row?: Row; today: string };

export function PlaceForm({ row, today }: Props) {
  const [{ problems }, action, busy] = useActionState(savePlace, { problems: [] });
  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (problems.length > 0) summary.current?.focus();
  }, [problems]);

  // Sending it this way keeps what was typed if something needs fixing.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => action(form));
  };

  const wrong = (column: string) => problems.some((p) => p.column === column) || undefined;
  const text = (column: keyof Row, label: string, hint?: ReactNode, extra = {}) => (
    <label className="field">
      {label}
      {hint && <span>{hint}</span>}
      <input name={column} defaultValue={row?.[column]} aria-invalid={wrong(column)} autoComplete="off" {...extra} />
    </label>
  );
  const select = (column: keyof Row, label: string, options: [string, string][], hint?: ReactNode) => (
    <label className="field">
      {label}
      {hint && <span>{hint}</span>}
      <select name={column} defaultValue={row?.[column] ?? ""} aria-invalid={wrong(column)}>
        <option value="">Choose one</option>
        {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label>
  );
  const ticks = (column: "moods" | "suits", label: string, options: [string, string][], hint?: string) => (
    <fieldset className="field" aria-invalid={wrong(column)}>
      <legend>{label}{hint && <span>{hint}</span>}</legend>
      <div className="choices two">
        {options.map(([value, name]) => (
          <label key={value} className="choice check">
            <input type="checkbox" name={column} value={value} defaultChecked={row?.[column].split("|").includes(value)} />
            <strong>{name}</strong>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <form onSubmit={submit} noValidate>
      <input type="hidden" name="id" value={row?.id ?? ""} />
      {problems.length > 0 && (
        <div className="message" ref={summary} tabIndex={-1} role="alert">
          <strong>Not saved yet. Please fix:</strong>
          <ul>{problems.map((p) => <li key={p.text}>{p.text}</li>)}</ul>
        </div>
      )}

      {text("name", "Name")}
      {select("kind", "Kind", [["activity", "Activity"], ["stay", "Place to stay"]])}
      {text("type", "Type", "Such as restaurant, museum or hotel. Use the same word for similar places, so lists stay mixed.")}
      {select("area", "Area", Object.keys(AREAS).map((a) => [a, a]))}
      {text("latitude", "Latitude", "Such as 5.556. A phone's compass or GPS app shows it when you are at the place.", { inputMode: "text" })}
      {text("longitude", "Longitude", "Such as -0.182. In most of Accra it starts with a minus.", { inputMode: "text" })}
      {ticks("moods", "Moods", MOODS.map((m) => [m, capital(m)]), "Not needed for stays")}
      {ticks("suits", "Suits", GROUPS.map((g) => [g, WHO[g]]))}
      {select("budget_level", "Budget", BUDGET_LEVELS.map((b) => [b, capital(b)]), <>
        {BUDGET_LEVELS.map((b) => (
          <span key={b}>{capital(b)}: activity {BUDGET_RANGES.activity[b]}, stay {BUDGET_RANGES.stay[b]}</span>
        ))}
      </>)}
      {text("price_range", "Price range", "What visitors see, such as GHS 50-100. Per person, or per room per night for stays.")}
      {text("opening_hours", "Opening hours", <>
        Such as: Mon-Thu 10:00-22:00; Fri-Sat 18:00-02:00; Sun closed<br />
        Every day: Daily 09:00-17:00. Always open: Daily 00:00-24:00. Stays can leave it empty.
      </>)}
      {text("phone", "Phone", "Optional. Such as 020 000 0000", { type: "tel" })}
      {text("whatsapp", "WhatsApp", "Optional. Such as 020 000 0000", { type: "tel" })}
      {text("photo", "Photo link", "Optional. Starts with https://, or /photos/ for a picture kept in the site.")}
      <label className="choice check">
        <input type="checkbox" name="photo_permission" value="yes" defaultChecked={row?.photo_permission === "yes"} />
        <strong>I have permission to use this photo</strong>
      </label>
      {text("photo_credit", "Photo credit", "Who took it, and its licence if it has one. Shown under the photo.")}
      {text("source", "Source", "Optional. The web page these details came from. Starts with https://", { type: "url" })}
      <label className="field">
        Last checked
        <span>The day you last checked these details.</span>
        <input type="date" name="date_checked" max={today} defaultValue={row?.date_checked ?? today} aria-invalid={wrong("date_checked")} />
      </label>
      <button type="submit" className="main-button" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </form>
  );
}
