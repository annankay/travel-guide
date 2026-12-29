import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { photoPage, photoSizes, priceText, sourceName } from "../src/lib/card-text";
import { COLUMNS, readPlacesCsv } from "../src/lib/places-csv";
import { NOW } from "./helpers";

const values: Record<string, string> = {
  id: "a1", name: "Cafe", kind: "activity", type: "cafe", area: "Osu", latitude: "5.556", longitude: "-0.182", moods: "food",
  suits: "alone", budget_level: "low", price_range: "GHS 20", opening_hours: "Daily 08:00-20:00", phone: "0200000000",
  whatsapp: "0200000000", photo: "https://example.com/a.jpg", photo_permission: "yes", date_checked: "2026-12-01",
  photo_credit: "Ama, CC BY 2.0", source: "https://www.example.com/cafe",
};
const read = (changes = {}, columns: readonly string[] = COLUMNS) => {
  const row: Record<string, string> = { ...values, ...changes };
  return readPlacesCsv(`${columns.join(",")}\n${columns.map((c) => `"${row[c]}"`).join(",")}`, NOW);
};

test("a place keeps its source and photo credit", () => {
  expect(read().places[0]).toMatchObject({ source: "https://www.example.com/cafe", photoCredit: "Ama, CC BY 2.0" });
});
test("a source that isn't a secure web address is reported and not linked", () => {
  const { places, findings } = read({ source: "javascript:alert(1)" });
  expect(places[0].source).toBe("");
  expect(findings[0].message).toContain("source");
});
test("older files without the two new columns still work", () => {
  const old = COLUMNS.filter((c) => c !== "source" && c !== "photo_credit");
  expect(read({}, old).places[0]).toMatchObject({ source: "", photoCredit: "" });
});
test("the source is shown by its site name", () => {
  expect(sourceName("https://www.example.com/cafe?x=1")).toBe("example.com");
});
test("per person is only added to a plain price", () => {
  const price = (priceRange: string) => priceText({ kind: "activity", priceRange });
  expect(price("Free")).toBe("Free");
  expect(price("Meals GHS 65 to 135")).toBe("Meals GHS 65 to 135");
  expect(price("GHS 20 to 50")).toBe("GHS 20 to 50 per person");
});
test("Wikimedia photos offer a smaller copy for phones", () => {
  const big = "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/960px-X.jpg";
  expect(photoSizes(big)).toBe(`${big.replace("960px", "500px")} 500w, ${big} 960w`);
  expect(photoSizes("https://example.com/a.jpg")).toBeUndefined();
});
test("the real place list has no problems, no samples, and a source for every place", () => {
  const { places, rows, findings } = readPlacesCsv(readFileSync("data/places.csv", "utf8"), new Date("2026-12-28T12:00:00Z"));
  expect(findings.filter((f) => f.level === "problem")).toEqual([]);
  expect(places.length).toBe(rows.length);
  expect(places.filter((p) => p.isSample || !p.source || (p.photo && !p.photoCredit))).toEqual([]);
});
test("a Wikimedia photo links to its own page, which holds the licence", () => {
  expect(photoPage("https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/My_X.jpg/960px-My_X.jpg")).toBe("https://commons.wikimedia.org/wiki/File:My_X.jpg");
  expect(photoPage("https://example.com/a.jpg")).toBeUndefined();
});
