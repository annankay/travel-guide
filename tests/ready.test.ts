import { describe, expect, test } from "vitest";
import type { StoredRow } from "../src/lib/places-csv";
import { readyReport } from "../src/lib/ready";
import { NOW } from "./helpers";

const MOODS = "beach|culture and history|art|food|nightlife|nature|shopping|family fun";
let n = 0;
const row = (change: Partial<StoredRow> = {}): StoredRow => ({
  id: `real-${++n}`, name: `Real Place ${n}`, kind: "activity", type: "cafe", area: "Osu", latitude: "5.556", longitude: "-0.182",
  moods: MOODS, suits: "alone|couple|friends|family", budget_level: "low", price_range: "GHS 1-2", opening_hours: "Daily 08:00-22:00",
  phone: "", whatsapp: "", photo: "", photo_permission: "no", photo_credit: "", source: "", date_checked: "2026-12-20", hidden: false, ...change,
});
const ready = () => [row(), row(), row(), row({ kind: "stay", moods: "" })];
const report = (rows: StoredRow[], change = {}) =>
  readyReport({ rows, now: NOW, settingsConfirmed: true, contactEmail: "a@example.com", ...change });

test("a finished site has nothing left to do", () => {
  expect(report(ready())).toEqual({ must: [], should: [] });
});

describe("must be fixed before publishing", () => {
  test("samples that visitors would see", () => {
    expect(report([...ready(), row({ id: "sample-a01", name: "Sample Beach 1" })]).must[0]).toContain("1 sample place");
  });
  test("hidden samples are fine", () => {
    expect(report([...ready(), row({ id: "sample-a01", name: "Sample Beach 1", hidden: true })]).must).toEqual([]);
  });
  test("too few places", () => {
    expect(report(ready().slice(1)).must[0]).toContain("3 activities");
    expect(report(ready().slice(0, 3)).must[0]).toContain("place to stay");
  });
  test("out-of-date and hidden places don't count towards the total", () => {
    const [a, b, c, s] = ready();
    expect(report([a, b, { ...c, date_checked: "2026-01-01" }, s]).must[0]).toContain("3 activities");
    expect(report([a, b, { ...c, hidden: true }, s]).must[0]).toContain("3 activities");
  });
  test("placeholder settings", () => {
    expect(report(ready(), { settingsConfirmed: false }).must[0]).toContain("settings.ts");
  });
});

describe("worth doing, but not essential", () => {
  test("moods with too few activities are named", () => {
    const rows = ready().map((r) => ({ ...r, moods: r.moods.replace("beach|", "") }));
    expect(report(rows).should).toEqual([expect.stringMatching(/beach/)]);
  });
  test("places that need attention", () => {
    expect(report([...ready(), row({ date_checked: "2026-01-01" })]).should[0]).toContain("1 place needs attention");
  });
  test("no contact email", () => {
    expect(report(ready(), { contactEmail: "" }).should[0]).toContain("CONTACT_EMAIL");
  });
});
