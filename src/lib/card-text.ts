import { PHOTO_NOTES } from "./photo-notes";
import type { Place, Point } from "./types";

/** Google Maps asks the visitor where they are. We never send it ourselves. */
export const directionsLink = ({ latitude, longitude }: Point) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${latitude},${longitude}`)}`;

const internationalDigits = (phone: string) => phone.replace(/^0/, "233").replace(/^\+/, "");
export const callLink = (phone: string) => `tel:+${internationalDigits(phone)}`;
export const whatsappLink = (phone: string) => `https://wa.me/${internationalDigits(phone)}`;

export function hoursLines(hours: string): string[] {
  if (!hours) return ["Not known"];
  if (hours === "Daily 00:00-24:00") return ["Open 24 hours"];
  return hours.split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
    const [days, times] = part.split(" ");
    return `${days.replace("-", " to ")}: ${times.replace("-", " to ").replace("24:00", "midnight")}`;
  });
}

export const priceText = ({ kind, priceRange }: Pick<Place, "kind" | "priceRange">) =>
  kind === "stay" ? `${priceRange} per room, per night` : priceRange.startsWith("GHS") ? `${priceRange} per person` : priceRange;

/** "https://www.example.com/page" becomes "example.com". */
export const sourceName = (source: string) => new URL(source).hostname.replace(/^www\./, "");

/** A smaller copy, which loads faster on a phone. Wikimedia and the site's own pictures have one. */
export function photoSizes(photo: string): string | undefined {
  if (PHOTO_NOTES[photo]) return `${photo.replace(".jpg", "-500.jpg")} 500w, ${photo} 960w`;
  return photo.startsWith("https://upload.wikimedia.org/") && photo.includes("/960px-")
    ? `${photo.replace("/960px-", "/500px-")} 500w, ${photo} 960w`
    : undefined;
}

/** Lighter WebP copies, for pictures kept in the site. None is wider than the picture itself. */
export function photoWebp(photo: string): string | undefined {
  const note = PHOTO_NOTES[photo];
  if (!note) return undefined;
  const full = note.width ?? 960;
  const copy = (end: string, width: number) => `${photo.replace(".jpg", `${end}.webp`)} ${width}w`;
  return [...[500, 720].filter((width) => width === 500 || width < full).map((width) => copy(`-${width}`, width)),
    ...(full > 500 ? [copy("", full)] : [])].join(", ");
}

/** What a picture shows, if it is not of the place itself. */
export const photoLabel = (photo: string): string | undefined => PHOTO_NOTES[photo]?.shows;

/** For example "28 Dec 2026". */
export const longDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** The Wikimedia page for a photo, with its author and licence. */
export function photoPage(photo: string): string | undefined {
  const file = PHOTO_NOTES[photo]?.file ?? /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/\w\/\w\w\/([^/]+)\//.exec(photo)?.[1];
  return file && `https://commons.wikimedia.org/wiki/File:${file}`;
}
