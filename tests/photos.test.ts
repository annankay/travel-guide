import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Listings } from "../src/app/listing";
import { PlaceLists } from "../src/app/cards";
import { Photo } from "../src/app/photo";
import { photoLabel, photoPage, photoSizes, photoWebp } from "../src/lib/card-text";
import { browse } from "../src/lib/browse";
import { formProblems } from "../src/lib/manage-places";
import { PHOTO_NOTES } from "../src/lib/photo-notes";
import { readPlacesCsv } from "../src/lib/places-csv";

const now = new Date("2026-12-28T12:00:00Z");
const { places, rows } = readPlacesCsv(readFileSync("data/places.csv", "utf8"), now);

test("every place has a picture kept inside the site, in two sizes", () => {
  const missing = places.filter(({ photo }) =>
    !photo.startsWith("/photos/") || !existsSync(`public${photo}`) || !existsSync(`public${photo.replace(".jpg", "-500.jpg")}`));
  expect(missing.map((p) => p.id)).toEqual([]);
});
test("every picture kept in the site has a credit and a link to its licence", () => {
  expect(places.filter((p) => !p.photoCredit || !photoPage(p.photo)).map((p) => p.id)).toEqual([]);
  expect(photoPage("/photos/labadi-beach.jpg")).toBe("https://commons.wikimedia.org/wiki/File:Canoe_at_Labadi_Beach_Accra.jpg");
});
test("a picture that is not of the place itself says what it shows", () => {
  expect(photoLabel("/photos/republic-bar.jpg")).toBe("Osu at night");
  expect(photoLabel("/photos/labadi-beach.jpg")).toBeUndefined();
  expect(photoLabel("https://example.com/a.jpg")).toBeUndefined();
  expect(Object.values(PHOTO_NOTES).filter((note) => note.shows)).toHaveLength(17);
});
test("pictures in the site offer a smaller copy, but only where there is one", () => {
  expect(photoSizes("/photos/labadi-beach.jpg")).toBe("/photos/labadi-beach-500.jpg 500w, /photos/labadi-beach.jpg 960w");
  expect(photoSizes("/photos/my-own.jpg")).toBeUndefined();
});
test("places with their own photo are listed before stand-ins", () => {
  const labels = browse(places, "activity", now).map((p) => Boolean(photoLabel(p.photo)));
  expect(labels).toEqual([...labels].sort());
});
test("a place with a picture in the site can still be saved on the private page", () => {
  expect(formProblems(rows.find((r) => r.id === "labadi-beach")!, now)).toEqual([]);
});

const sharp = createRequire(`${process.cwd()}/package.json`)("sharp");
const entries = (set: string) => set.split(", ").map((entry) => { const [url, width] = entry.split(" "); return { url, width: parseInt(width) }; });

test("every picture kept in the site has WebP copies of the widths they claim", async () => {
  for (const photo of Object.keys(PHOTO_NOTES)) {
    const source = (await sharp(`public${photo}`).metadata()).width;
    const copies = entries(photoWebp(photo)!);
    expect(copies.at(-1)!.width, photo).toBe(source);
    for (const { url, width } of copies) expect((await sharp(`public${url}`).metadata()).width, url).toBe(width);
  }
});
test("the small copy is light enough for a slow phone", () => {
  const heavy = Object.keys(PHOTO_NOTES).filter((photo) => statSync(`public${photo.replace(".jpg", "-500.webp")}`).size > 35 * 1024);
  expect(heavy).toEqual([]);
});
test("only pictures kept in the site have WebP copies", () => {
  expect(photoWebp("/photos/labadi-beach.jpg")).toBe("/photos/labadi-beach-500.webp 500w, /photos/labadi-beach-720.webp 720w, /photos/labadi-beach.webp 960w");
  expect(photoWebp("/photos/labadi-beach-hotel.jpg")).toBe("/photos/labadi-beach-hotel-500.webp 500w");
  expect(photoWebp("/photos/my-own.jpg")).toBeUndefined();
});

/** The file an iPhone asks for: the smallest one with enough dots for the space in "sizes". */
function chosen(element: ReactElement, screen: number, dots = 3) {
  const [, set, sizes] = /<source type="image\/webp" srcSet="([^"]+)" sizes="([^"]+)"/i.exec(renderToStaticMarkup(element))!;
  const rules = sizes.split(", ").map((rule) => /^(?:\(min-width: (\d+)rem\) )?([\d.]+)(px|vw|rem)$/.exec(rule)!);
  const [, , length, unit] = rules.find(([, min]) => !min || screen >= Number(min) * 16)!;
  const needed = Number(length) * { px: 1, rem: 16, vw: screen / 100 }[unit as "px"] * dots;
  const copies = entries(set);
  return (copies.find((copy) => copy.width >= needed) ?? copies.at(-1)!).url;
}
const beach = places.find((p) => p.id === "labadi-beach")!;
const tile = createElement(Listings, { places: [beach] });
const card = createElement(PlaceLists, { activities: [{ place: beach, why: "", distanceKm: 0 }], stays: [], travelling: false });

test("phones get the small file in the two-column list", () => {
  for (const screen of [360, 390, 430, 440]) expect(chosen(tile, screen), `${screen}`).toBe("/photos/labadi-beach-500.webp");
});
test("phones get the middle file for a full-width card", () => {
  for (const screen of [360, 390, 430]) expect(chosen(card, screen), `${screen}`).toBe("/photos/labadi-beach-720.webp");
});
test("a photo waits until it is near the screen, unless it is marked eager, and keeps the jpg as a fallback", () => {
  const html = renderToStaticMarkup(createElement(Photo, { place: beach, sizes: "160px" }));
  expect(html).toContain('loading="lazy"');
  expect(html).toContain('src="/photos/labadi-beach.jpg"');
  expect(html).toContain('class="photo loading"');
  expect(renderToStaticMarkup(createElement(Photo, { place: beach, sizes: "160px", eager: true }))).toContain('loading="eager"');
});
