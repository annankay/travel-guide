import { expect, test } from "vitest";
import { callLink, directionsLink, hoursLines, longDate, priceText, whatsappLink } from "../src/lib/card-text";
import { OSU } from "./helpers";

test("directions link has only the destination, never where the visitor is", () => {
  expect(directionsLink(OSU)).toBe("https://www.google.com/maps/dir/?api=1&destination=5.556%2C-0.182");
});
test("phone links work for both ways of writing a number", () => {
  for (const number of ["0200000000", "+233200000000"]) {
    expect(callLink(number)).toBe("tel:+233200000000");
    expect(whatsappLink(number)).toBe("https://wa.me/233200000000");
  }
});
test("opening hours are easy to read", () => {
  expect(hoursLines("Mon-Fri 07:30-20:00; Sat 09:00-02:00; Sun closed")).toEqual(["Mon to Fri: 07:30 to 20:00", "Sat: 09:00 to 02:00", "Sun: closed"]);
  expect(hoursLines("Mon-Sat 12:00-21:00; ")).toEqual(["Mon to Sat: 12:00 to 21:00"]); // A stray ";" at the end.
  expect(hoursLines("Daily 00:00-24:00")).toEqual(["Open 24 hours"]);
  expect(hoursLines("Daily 06:00-24:00")).toEqual(["Daily: 06:00 to midnight"]);
  expect(hoursLines("")).toEqual(["Not known"]);
});
test("price says what it covers", () => {
  expect(priceText({ kind: "activity", priceRange: "GHS 20-50" })).toBe("GHS 20-50 per person");
  expect(priceText({ kind: "stay", priceRange: "GHS 250-380" })).toBe("GHS 250-380 per room, per night");
});
test("dates are written in words", () => {
  expect(longDate("2026-12-28")).toBe("28 Dec 2026");
});
