import { mkdirSync, writeFileSync } from "node:fs";
import { listRows } from "../src/lib/database";
import { writeCsv } from "../src/lib/manage-places";
import { accraDate } from "../src/lib/time";
import { loadSettings, run } from "./env-file";

run(async () => {
  loadSettings();
  const rows = await listRows();
  if (rows.length === 0) throw new Error("Supabase has no places, so no backup was made.");
  const file = `backups/places-${accraDate(new Date())}.csv`;
  mkdirSync("backups", { recursive: true });
  writeFileSync(file, writeCsv(rows));
  console.log(`Saved ${rows.length} places in ${file}`);
});
