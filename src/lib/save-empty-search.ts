import { appendFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { addEmptySearch, hasDatabase } from "./database";
import { EMPTY_SEARCH_HEADER, emptySearchLine, type EmptySearch } from "./empty-search";
import { accraDate } from "./time";

/** Stops the file growing without limit if someone misuses the site. */
const MAX_BYTES = 1_000_000;

// The ONLY place that saves empty searches: in Supabase if it has been set up,
// or in data/empty-searches.csv if not.
export async function saveEmptySearch(search: EmptySearch): Promise<void> {
  const today = accraDate(new Date());
  if (hasDatabase()) return addEmptySearch(search, today);

  const file = path.join(process.cwd(), "data", "empty-searches.csv");
  // "wx" creates the file only if it isn't there yet.
  await writeFile(file, EMPTY_SEARCH_HEADER, { flag: "wx" }).catch((error) => {
    if (error.code !== "EEXIST") throw error;
  });
  if ((await stat(file)).size < MAX_BYTES) await appendFile(file, emptySearchLine(search, today));
}
