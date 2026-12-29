import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { readPlacesCsv } from "../src/lib/places-csv";
import { NOW } from "./helpers";

const HEADER =
  "id,name,kind,type,area,latitude,longitude,moods,suits,budget_level,price_range,opening_hours,phone,whatsapp,photo,photo_permission,date_checked";
const good: Record<string, string> = {
  id: "a1", name: "Test Cafe", kind: "activity", type: "cafe", area: "Osu", latitude: "5.556", longitude: "-0.182",
  moods: "food|art", suits: "alone|family", budget_level: "low", price_range: "GHS 20-50",
  opening_hours: "Fri-Sat 18:00-02:00", phone: "+233200000000", whatsapp: "0200000000",
  photo: "/photos/a.jpg", photo_permission: "yes", date_checked: "2026-12-01",
};
const row = (changes: Record<string, string> = {}) =>
  HEADER.split(",").map((h) => `"${{ ...good, ...changes }[h]}"`).join(",");
const read = (...rows: string[]) => readPlacesCsv([HEADER, ...rows].join("\n"), NOW);

test("reads a good row", () => {
  const { places, findings } = read(row());
  expect(findings).toEqual([]);
  expect(places[0]).toMatchObject({
    id: "a1", latitude: 5.556, longitude: -0.182, moods: ["food", "art"], suits: ["alone", "family"],
    budget: "low", photoPermission: true, isSample: false,
  });
});

describe("problems leave the place out and say why", () => {
  test.each([
    ["name", "", "name is missing"],
    ["id", "my cafe, 1", "id"],
    ["kind", "shop", "kind"],
    ["area", "Kumasi", "area"],
    ["latitude", "", "latitude is missing"],
    ["latitude", "-0.182", "latitude"],
    ["longitude", "abc", "longitude"],
    ["moods", "food|swimming", "swimming"],
    ["moods", "", "moods is missing"],
    ["suits", "dogs", "dogs"],
    ["budget_level", "cheap", "budget_level"],
    ["price_range", "", "price_range is missing"],
    ["opening_hours", "", "opening_hours is missing"],
    ["opening_hours", "9 to 5", "opening_hours"],
    ["date_checked", "28/12/2026", "2026-12-28"],
    ["date_checked", "2027-01-05", "future"],
  ])("%s = '%s'", (field, value, words) => {
    const { places, findings } = read(row({ [field]: value }));
    expect(places).toHaveLength(0);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ row: 2, level: "problem" });
    expect(findings[0].message).toContain(words);
  });
  test("the same id twice", () => {
    const { places, findings } = read(row(), row());
    expect(places).toHaveLength(1);
    expect(findings[0]).toMatchObject({ row: 3, level: "problem" });
  });
  test("a missing column is reported once, not for every row", () => {
    const { findings } = readPlacesCsv("id,name\na1,Cafe\na2,Bar", NOW);
    expect(findings).toHaveLength(1);
    expect(findings[0].message).toContain("kind");
  });
  test("an unclosed quote is explained instead of crashing", () => {
    expect(readPlacesCsv(`${HEADER}\n"a1,Cafe`, NOW).findings[0].level).toBe("problem");
  });
  test("a row with too many values", () => {
    expect(read(`${row()},extra`).findings[0].message).toContain("comma");
  });
});

describe("notes keep the place", () => {
  test.each([
    ["phone", ""], ["phone", "12"], ["whatsapp", ""], ["photo", ""], ["photo_permission", "no"], ["date_checked", "2026-01-01"],
  ])("%s = '%s'", (field, value) => {
    const { places, findings } = read(row({ [field]: value }));
    expect(places).toHaveLength(1);
    expect(findings).toHaveLength(1);
    expect(findings[0].level).toBe("note");
  });
  test("an invalid phone number is not kept", () => {
    expect(read(row({ phone: "12" })).places[0].phone).toBe("");
  });
  test("a photo without permission is not kept", () => {
    expect(read(row({ photo_permission: "no" })).places[0].photo).toBe("");
  });
  test("a stay without opening hours or moods", () => {
    const { places, findings } = read(row({ kind: "stay", opening_hours: "", moods: "" }));
    expect(places).toHaveLength(1);
    expect(findings.every((f) => f.level === "note")).toBe(true);
  });
});

test("samples are recognised, and their blank phone and photo are not reported", () => {
  const { places, findings } = read(row({ id: "sample-1", name: "Sample Cafe 1", phone: "", whatsapp: "", photo: "", photo_permission: "no" }));
  expect(places[0].isSample).toBe(true);
  expect(findings).toEqual([]);
});
test("blank rows are ignored but row numbers still match the spreadsheet", () => {
  const { findings } = read(row(), "", ",".repeat(16), row({ id: "a2", name: "" }));
  expect(findings).toHaveLength(1);
  expect(findings[0].row).toBe(5);
});
test("copes with files saved by Excel", () => {
  expect(readPlacesCsv(`\uFEFF${HEADER}\r\n${row()}\r\n`, NOW).places).toHaveLength(1);
});

test("the sample file has 20 activities and 9 stays, all clearly fake", () => {
  const { places, findings } = readPlacesCsv(readFileSync("data/sample-places.csv", "utf8"), NOW);
  expect(findings).toEqual([]);
  expect(places.filter((p) => p.kind === "activity")).toHaveLength(20);
  expect(places.filter((p) => p.kind === "stay")).toHaveLength(9);
  expect(places.every((p) => p.isSample && p.name.startsWith("Sample ") && !p.phone)).toBe(true);
});
