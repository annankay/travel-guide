import { MIN_ACTIVITIES, MOODS } from "../config/settings";
import { placeStatus } from "./manage-places";
import { splitList, type StoredRow } from "./places-csv";

export type ReadyInput = { rows: StoredRow[]; now: Date; settingsConfirmed: boolean; contactEmail: string };

export const isSample = (row: StoredRow) => row.id.startsWith("sample-") || row.name.startsWith("Sample ");

/** Lists what is left to do before the site goes online. */
export function readyReport({ rows, now, settingsConfirmed, contactEmail }: ReadyInput) {
  const must: string[] = [];
  const should: string[] = [];
  const visible = rows.filter((row) => !row.hidden);
  const statuses = visible.map((row) => placeStatus(row, now));
  const samples = visible.filter(isSample).length;
  const showing = visible.filter((row, i) => !isSample(row) && !statuses[i].text.startsWith("Not showing"));
  const activities = showing.filter((row) => row.kind === "activity");

  if (samples > 0) must.push(`Hide ${samples} sample ${samples === 1 ? "place" : "places"}. Run "npm run hide-samples".`);
  if (activities.length < MIN_ACTIVITIES) {
    must.push(`Add real places. You need at least ${MIN_ACTIVITIES} activities showing, and have ${activities.length}.`);
  }
  if (activities.length === showing.length) must.push("Add at least one real place to stay.");
  if (!settingsConfirmed) {
    must.push("Check the cedi ranges, areas and distances in src/config/settings.ts, then set SETTINGS_CONFIRMED to true.");
  }

  const attention = statuses.filter((s) => s.group === "attention").length;
  if (attention > 0) should.push(`${attention} ${attention === 1 ? "place needs" : "places need"} attention. See the top of the private page.`);
  const thin = MOODS.filter((mood) => activities.filter((row) => splitList(row.moods).includes(mood)).length < MIN_ACTIVITIES);
  if (activities.length >= MIN_ACTIVITIES && thin.length > 0) {
    should.push(`These moods have fewer than ${MIN_ACTIVITIES} activities, so people may find little: ${thin.join(", ")}.`);
  }
  if (!contactEmail) should.push("Add CONTACT_EMAIL in src/config/settings.ts, so visitors can report mistakes.");
  return { must, should };
}
