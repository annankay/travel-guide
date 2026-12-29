import { parse } from "csv-parse/sync";
import { ACCRA_BOUNDS, AREAS, BUDGET_LEVELS, GROUPS, MAX_MONTHS_SINCE_CHECK, MOODS } from "../config/settings";
import { ID_PATTERN } from "./share";
import { accraDate, isRealDate, isRecentlyChecked, parseHours } from "./time";
import type { Budget, Group, Mood, Place } from "./types";

export const COLUMNS = [
  "id", "name", "kind", "type", "area", "latitude", "longitude", "moods", "suits", "budget_level", "price_range",
  "opening_hours", "phone", "whatsapp", "photo", "photo_permission", "date_checked", "photo_credit", "source",
] as const;
/** Added later, so older files may not have them. */
const OPTIONAL: readonly string[] = ["photo_credit", "source"];
export type Row = Record<(typeof COLUMNS)[number], string>;
export type StoredRow = Row & { hidden: boolean };

/** "problem" means the place is left out. "note" means it is kept. */
export type Finding = { row: number; name: string; level: "problem" | "note"; message: string };

export const splitList = (text: string) => text.split("|").map((t) => t.trim()).filter(Boolean);

/** Checks one row and returns the place, or null if it has a problem. */
export function readRow(row: Row, now: Date, report: (level: Finding["level"], message: string) => void): Place | null {
  let ok = true;
  const problem = (message: string) => {
    ok = false;
    report("problem", message);
  };
  const isStay = row.kind === "stay";
  const isSample = row.id.startsWith("sample-") || row.name.startsWith("Sample ");

  const required = (column: keyof Row) => {
    if (!row[column]) problem(`${column} is missing.`);
    return row[column] !== "";
  };
  const oneOf = (column: keyof Row, allowed: readonly string[]) => {
    if (required(column) && !allowed.includes(row[column])) {
      problem(`${column} is "${row[column]}". It must be one of: ${allowed.join(", ")}.`);
    }
  };
  const listOf = (column: keyof Row, allowed: readonly string[], canBeEmpty = false) => {
    const values = splitList(row[column]);
    const wrong = values.filter((v) => !allowed.includes(v));
    if (values.length === 0 && !canBeEmpty) problem(`${column} is missing.`);
    if (wrong.length > 0) {
      problem(`${column} has "${wrong.join(", ")}". Use only: ${allowed.join(", ")}, with | between them.`);
    }
    return values;
  };
  const coordinate = (column: "latitude" | "longitude") => {
    const value = Number(row[column]);
    const [min, max] = ACCRA_BOUNDS[column];
    if (required(column) && !(value >= min && value <= max)) {
      problem(`${column} is "${row[column]}". For Accra it must be a number between ${min} and ${max}.`);
    }
    return value;
  };
  const phone = (column: "phone" | "whatsapp") => {
    const value = row[column].replace(/[\s-]/g, "");
    if (/^(\+233|0)\d{9}$/.test(value)) return value;
    if (value) report("note", `${column} is "${row[column]}". Write +233 and 9 digits, or 0 and 9 digits. Its button won't be shown.`);
    else if (!isSample) report("note", `${column} is missing, so its button won't be shown.`);
    return "";
  };

  if (required("id") && !ID_PATTERN.test(row.id)) {
    problem(`id is "${row.id}". Use only letters, numbers and hyphens, such as a21.`);
  }
  required("name");
  oneOf("kind", ["activity", "stay"]);
  required("type");
  oneOf("area", Object.keys(AREAS));
  const latitude = coordinate("latitude");
  const longitude = coordinate("longitude");
  const moods = listOf("moods", MOODS, isStay) as Mood[];
  const suits = listOf("suits", GROUPS) as Group[];
  oneOf("budget_level", BUDGET_LEVELS);
  required("price_range");

  if (!row.opening_hours && isStay) {
    report("note", "opening_hours is missing. The stay is still shown.");
  } else {
    const { problem: wrong } = parseHours(row.opening_hours);
    if (wrong) problem(`opening_hours ${wrong}.${row.opening_hours ? " Write it like: Mon-Thu 10:00-22:00; Fri-Sat 18:00-02:00." : ""}`);
  }

  const phoneNumber = phone("phone");
  const whatsapp = phone("whatsapp");

  const photoPermission = row.photo_permission.toLowerCase() === "yes";
  let photo = row.photo;
  if (!photo) {
    if (!isSample) report("note", "photo is missing, so a plain picture will be shown.");
  } else if (!/^(https:\/\/|\/photos\/)\S+$/.test(photo)) {
    report("note", `photo is "${photo}". It must start with https:// or /photos/. It won't be shown.`);
    photo = "";
  } else if (!photoPermission) {
    report("note", "photo_permission is not yes, so the photo won't be shown.");
    photo = "";
  }

  let source = row.source;
  if (source && !/^https:\/\/\S+$/.test(source)) {
    report("note", `source is "${source}". It must start with https://. It won't be shown.`);
    source = "";
  }

  if (required("date_checked")) {
    if (!isRealDate(row.date_checked)) {
      problem(`date_checked is "${row.date_checked}". Write it as year-month-day, like 2026-12-28.`);
    } else if (row.date_checked > accraDate(now)) {
      problem(`date_checked is "${row.date_checked}", which is in the future.`);
    } else if (!isRecentlyChecked(row.date_checked, now)) {
      report("note", `last checked on ${row.date_checked}, over ${MAX_MONTHS_SINCE_CHECK} months ago. It won't be shown until you recheck it.`);
    }
  }

  if (!ok) return null;
  return {
    id: row.id, name: row.name, kind: isStay ? "stay" : "activity", type: row.type, area: row.area,
    latitude, longitude, moods, suits, budget: row.budget_level as Budget, priceRange: row.price_range,
    openingHours: row.opening_hours, phone: phoneNumber, whatsapp, photo, photoPermission,
    photoCredit: row.photo_credit, source, dateChecked: row.date_checked, isSample,
  };
}

/**
 * Reads the CSV text. Rows with problems are left out and explained.
 * "rows" also has the hidden places. "places" is only what visitors may see.
 */
export function readPlacesCsv(text: string, now: Date): { places: Place[]; rows: StoredRow[]; findings: Finding[] } {
  const places: Place[] = [];
  const good: StoredRow[] = [];
  const findings: Finding[] = [];
  const wholeFile = (row: number, message: string) => ({ places, rows: good, findings: [{ row, name: "", level: "problem" as const, message }] });

  let rows: string[][];
  try {
    rows = parse(text, { bom: true, relax_column_count: true, trim: true });
  } catch {
    return wholeFile(1, 'The file could not be read. Look for a " mark without a matching one.');
  }

  const header = rows[0] ?? [];
  const missing = COLUMNS.filter((c) => !header.includes(c) && !OPTIONAL.includes(c));
  if (missing.length > 0) {
    return wholeFile(1, `These columns are missing from the first row: ${missing.join(", ")}. Columns must have commas between them.`);
  }

  const ids = new Set<string>();
  rows.forEach((values, index) => {
    if (index === 0 || values.every((v) => v === "")) return;
    const row = Object.fromEntries(COLUMNS.map((c) => [c, values[header.indexOf(c)] ?? ""])) as Row;
    const report = (level: Finding["level"], message: string) =>
      findings.push({ row: index + 1, name: row.name, level, message });

    if (values.length !== header.length) {
      report("problem", `has ${values.length} values but there are ${header.length} columns. Look for a missing or extra comma. Text that contains a comma needs " marks around it.`);
      return;
    }
    if (row.id && ids.has(row.id)) {
      report("problem", `id "${row.id}" is already used by another row. Each id must be different.`);
      return;
    }
    ids.add(row.id);
    const place = readRow(row, now, report);
    if (!place) return;
    // Backups have an extra "hidden" column. places.csv doesn't need one.
    const hidden = values[header.indexOf("hidden")] === "yes";
    good.push({ ...row, hidden });
    if (!hidden) places.push(place);
  });
  return { places, rows: good, findings };
}
