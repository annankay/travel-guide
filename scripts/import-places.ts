import { readFileSync } from "node:fs";
import { addMissingRows } from "../src/lib/database";
import { readPlacesCsv } from "../src/lib/places-csv";
import { loadSettings, run } from "./env-file";

run(async () => {
  loadSettings();
  const file = process.argv[2] ?? "data/places.csv";
  const { rows, findings } = readPlacesCsv(readFileSync(file, "utf8"), new Date());
  if (findings.some((f) => f.level === "problem")) {
    throw new Error(`${file} has mistakes, so nothing was copied. Run "npm run check-places -- ${file}" to see them.`);
  }
  if (rows.length === 0) throw new Error(`${file} has no places in it.`);

  const added = await addMissingRows(rows);
  console.log(`Copied ${added} places from ${file} to Supabase.`);
  if (added < rows.length) console.log(`${rows.length - added} were already there and were not changed.`);
});
