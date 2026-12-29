import { readFile } from "node:fs/promises";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { hasDatabase, listRows } from "./database";
import { readPlacesCsv, readRow } from "./places-csv";
import type { Place } from "./types";

/** Saving on the private page clears this, so changes show at once. */
export const PLACES_TAG = "places";

// Remembers the places for 5 minutes, so most visits don't wait for Supabase.
const rememberedRows = unstable_cache(async () => (await listRows()).filter((row) => !row.hidden), ["places"], {
  tags: [PLACES_TAG],
  revalidate: 300,
});

// The ONLY place the public site gets its places from: Supabase if it has been
// set up, or places.csv if not.
export async function loadPlaces(): Promise<Place[]> {
  const now = new Date();
  if (hasDatabase()) {
    return (await rememberedRows()).map((row) => readRow(row, now, () => {})).filter((place) => place !== null);
  }
  const file = path.join(process.cwd(), "data", "places.csv");
  return readPlacesCsv(await readFile(file, "utf8"), now).places;
}
