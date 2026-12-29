import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword, passwordProblem } from "../src/lib/admin-password";
import { listRows } from "../src/lib/database";
import { loadSettings, run, saveSettings } from "./env-file";

let hideTyping = false;
const screen = new Writable({
  write(chunk, _encoding, done) {
    if (!hideTyping) process.stdout.write(chunk);
    done();
  },
});
const input = createInterface({ input: process.stdin, output: screen, terminal: process.stdin.isTTY });
input.on("SIGINT", () => {
  console.log("\nStopped. Nothing more was saved.");
  process.exit(1);
});
const lines = input[Symbol.asyncIterator]();

async function ask(question: string, hidden = false): Promise<string> {
  process.stdout.write(`${question}\n> `);
  hideTyping = hidden;
  const { value, done } = await lines.next();
  hideTyping = false;
  if (hidden) process.stdout.write("\n");
  if (done) throw new Error("Setup stopped before it was finished.");
  return value.trim();
}

/** Asks until the answer is good. Enter keeps a value that is already saved. */
async function askFor(name: string, question: string, problem: (value: string) => string | null, hidden = false) {
  // A saved value that is wrong has to be replaced.
  const saved = process.env[name] && !problem(process.env[name]) ? process.env[name] : undefined;
  for (;;) {
    const value = await ask(saved ? `${question}\n(Already saved. Press Enter to keep it.)` : question, hidden);
    if (!value && saved) return saved;
    const wrong = problem(value);
    if (!wrong) return value;
    console.log(`${wrong}\n`);
  }
}

/** Asks for a password twice and saves it. Enter keeps the old one only when `mayKeep` is true. */
async function choosePassword(question: string, mayKeep: boolean) {
  for (;;) {
    const password = await ask(`${question}${mayKeep ? "\n(Already saved. Press Enter to keep it.)" : ""}`, true);
    if (!password && mayKeep) return;
    const wrong = passwordProblem(password);
    if (wrong) console.log(`${wrong}\n`);
    else if ((await ask("Type the same password again.", true)) !== password) console.log("The two passwords were different. Try again.\n");
    else {
      // A new secret also signs out anyone who is signed in.
      saveSettings({ ADMIN_PASSWORD_HASH: await hashPassword(password), SESSION_SECRET: randomBytes(32).toString("hex") });
      return;
    }
  }
}

run(async () => {
  loadSettings();
  if (process.argv[2] === "password") {
    console.log("This sets a new password for the private page. It stays invisible while you type.\n");
    await choosePassword("Type a new password, at least 12 characters, then press Enter.", false);
    input.close();
    console.log("\nYour new password is saved.");
    return;
  }
  console.log("This saves your private settings in .env.local on this computer.");
  console.log("Keys and passwords stay invisible while you type or paste them.\n");

  const url = await askFor("SUPABASE_URL", "1 of 3. Paste your Supabase Project URL, such as https://abcd.supabase.co", (value) =>
    /^https:\/\/[a-z0-9-]+\.supabase\.co\b/.test(value) || /^http:\/\/127\.0\.0\.1:\d+$/.test(value)
      ? null
      : "That doesn't look right. It starts with https:// and has .supabase.co in it.",
  );
  const key = await askFor("SUPABASE_SECRET_KEY", "\n2 of 3. Paste your Supabase secret key, which starts with sb_secret_", (value) =>
    !value.startsWith("sb_secret_") ? "That isn't the secret key. It starts with sb_secret_, not sb_publishable_."
      : value.includes("sb_secret_", 1) ? "The key was pasted more than once. It stays invisible, so paste it just once and press Enter."
      : /^[\w-]{30,}$/.test(value) ? null
      : "That is only part of the key. In Supabase, use the copy button beside the key instead of selecting the text.", true,
  );
  saveSettings({ SUPABASE_URL: new URL(url).origin, SUPABASE_SECRET_KEY: key });

  const hasPassword = Boolean(process.env.ADMIN_PASSWORD_HASH && process.env.SESSION_SECRET);
  await choosePassword("\n3 of 3. Choose a password for the private page, at least 12 characters.", hasPassword);
  input.close();

  console.log("\nSaved. Checking the connection to Supabase...");
  process.env.SUPABASE_URL = url;
  process.env.SUPABASE_SECRET_KEY = key;
  const count = (await listRows()).length;
  console.log(`It works. Supabase has ${count} places.`);
  if (count === 0) console.log('Next, run "npm run import-places" to copy in the places from data/places.csv.');
});
