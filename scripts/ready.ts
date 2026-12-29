import { CONTACT_EMAIL, SETTINGS_CONFIRMED } from "../src/config/settings";
import { hasDatabase, listRows } from "../src/lib/database";
import { readyReport } from "../src/lib/ready";
import { loadSettings, run } from "./env-file";

run(async () => {
  loadSettings();
  if (!hasDatabase() || !process.env.ADMIN_PASSWORD_HASH || !process.env.SESSION_SECRET) {
    throw new Error('Not ready yet. First connect Supabase and choose a password: run "npm run setup".');
  }
  const { must, should } = readyReport({
    rows: await listRows(), now: new Date(), settingsConfirmed: SETTINGS_CONFIRMED, contactEmail: CONTACT_EMAIL,
  });
  const show = (title: string, list: string[]) => {
    if (list.length > 0) console.log(`\n${title}\n${list.map((text) => `  - ${text}`).join("\n")}`);
  };
  show("MUST DO before you publish", must);
  show("WORTH DOING", should);
  console.log(must.length === 0 ? "\nReady to publish. Nothing has been published yet." : "\nNot ready to publish yet.");
  process.exitCode = must.length === 0 ? 0 : 1;
});
