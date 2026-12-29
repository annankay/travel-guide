import { readFileSync } from "node:fs";
import { readPlacesCsv } from "../src/lib/places-csv";

const file = process.argv[2] ?? "data/places.csv";

let text: string;
try {
  text = readFileSync(file, "utf8");
} catch {
  console.error(`I could not open ${file}. Check that it exists and that you are in the accra-guide folder.`);
  process.exit(1);
}

const { places, findings } = readPlacesCsv(text, new Date());
const show = (level: "problem" | "note", title: string) => {
  const list = findings.filter((f) => f.level === level);
  if (list.length === 0) return;
  console.log(`\n${title}`);
  for (const f of list) console.log(`  Row ${f.row}${f.name ? ` (${f.name})` : ""}: ${f.message}`);
};

console.log(`Checked ${file}`);
show("problem", "MUST FIX: these stop a place from being shown");
show("note", "GOOD TO KNOW");

const activities = places.filter((p) => p.kind === "activity").length;
const samples = places.filter((p) => p.isSample).length;
const problems = findings.filter((f) => f.level === "problem").length;
console.log(`\nReadable places: ${activities} activities and ${places.length - activities} stays.`);
if (samples > 0) {
  console.log(`${samples} of them are samples. Samples are meant to have no phone, WhatsApp or photo.`);
}
console.log(problems === 0 ? "No problems found." : `Problems to fix: ${problems}.`);
process.exitCode = problems === 0 ? 0 : 1;
