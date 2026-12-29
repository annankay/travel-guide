import { changeRow, listRows } from "../src/lib/database";
import { isSample } from "../src/lib/ready";
import { loadSettings, run } from "./env-file";

run(async () => {
  loadSettings();
  const samples = (await listRows()).filter((row) => isSample(row) && !row.hidden);
  for (const { id } of samples) await changeRow(id, { hidden: true });
  console.log(`Hid ${samples.length} sample places. You can show them again on the private page.`);
  if (samples.length > 0) console.log("The site can take about 5 minutes to catch up.");
});
