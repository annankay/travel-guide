import { randomInt } from "node:crypto";
import { MAX_MONTHS_SINCE_CHECK } from "../config/settings";
import { COLUMNS, readRow, type Row, type StoredRow } from "./places-csv";
import { isRecentlyChecked } from "./time";

export type Column = (typeof COLUMNS)[number];

/** What each box is called on the private page. */
export const LABELS: Record<Column, string> = {
  id: "Id", name: "Name", kind: "Kind", type: "Type", area: "Area", latitude: "Latitude", longitude: "Longitude",
  moods: "Moods", suits: "Suits", budget_level: "Budget", price_range: "Price range", opening_hours: "Opening hours",
  phone: "Phone", whatsapp: "WhatsApp", photo: "Photo link", photo_permission: "Photo permission", date_checked: "Last checked",
  photo_credit: "Photo credit", source: "Source",
};

const DAYS_WARNING = 30;

export type Status = { group: "attention" | "showing" | "hidden"; text: string };

export function placeStatus(row: StoredRow, now: Date): Status {
  if (row.hidden) return { group: "hidden", text: "Hidden" };
  const problems: string[] = [];
  readRow(row, now, (level, message) => level === "problem" && problems.push(plain(message).text));
  if (problems.length > 0) return { group: "attention", text: `Not showing. ${problems.join(" ")}` };
  if (!isRecentlyChecked(row.date_checked, now)) {
    return { group: "attention", text: `Not showing. Last checked over ${MAX_MONTHS_SINCE_CHECK} months ago.` };
  }
  const soon = new Date(now.getTime() + DAYS_WARNING * 86_400_000);
  if (!isRecentlyChecked(row.date_checked, soon)) {
    return { group: "attention", text: `Showing. Recheck soon: it stops showing within ${DAYS_WARNING} days.` };
  }
  return { group: "showing", text: "Showing" };
}

/** Swaps the CSV column name at the start of a message for the box's label. */
function plain(message: string): { column: Column | null; text: string } {
  const column = COLUMNS.find((c) => message.startsWith(`${c} `)) ?? null;
  return { column, text: column ? LABELS[column] + message.slice(column.length) : message };
}

export function readForm(form: FormData, id: string): Row {
  const values = COLUMNS.map((c) => [c, form.getAll(c).map((v) => String(v).trim()).filter(Boolean).join("|")]);
  const row = Object.fromEntries(values) as Row;
  return { ...row, id, photo_permission: row.photo_permission === "yes" ? "yes" : "no" };
}

/** What must be fixed before saving. Optional boxes may be empty, but not wrong. */
export function formProblems(row: Row, now: Date): { column: string; text: string }[] {
  const problems: { column: string; text: string }[] = [];
  readRow(row, now, (level, message) => {
    const { column, text } = plain(message);
    const isWrong = level === "problem" || (column !== null && message.startsWith(`${column} is "`));
    if (isWrong) problems.push({ column: column ?? "", text });
  });
  return problems;
}

/** For example "cafe-ama-k3x9". The ending keeps two places with one name apart. */
export function makeId(name: string): string {
  const words = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const start = words.slice(0, 34).replace(/^-+|-+$/g, "") || "place";
  const ending = Array.from({ length: 4 }, () => randomInt(36).toString(36)).join("");
  return `${start}-${ending}`;
}

/** Writes rows in the same layout as places.csv, plus a "hidden" column. */
export function writeCsv(rows: StoredRow[]): string {
  const cell = (value: string) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
  const lines = rows.map((row) => [...COLUMNS.map((c) => cell(row[c])), row.hidden ? "yes" : "no"].join(","));
  return `${[`${COLUMNS.join(",")},hidden`, ...lines].join("\n")}\n`;
}
