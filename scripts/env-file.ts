import { existsSync, readFileSync, writeFileSync } from "node:fs";

const FILE = ".env.local";

/** Loads the private settings, if there are any. */
export function loadSettings() {
  if (existsSync(FILE)) process.loadEnvFile(FILE);
}

/** Changes some settings and keeps every other line as it was. */
export function saveSettings(changes: Record<string, string>) {
  const names = Object.keys(changes);
  const kept = (existsSync(FILE) ? readFileSync(FILE, "utf8").split(/\r?\n/) : ["# Private. Never share this file or put it online."])
    .filter((line) => line && !names.some((name) => line.startsWith(`${name}=`)));
  writeFileSync(FILE, `${[...kept, ...names.map((name) => `${name}=${changes[name]}`)].join("\n")}\n`, { mode: 0o600 });
}

/** Runs a command and shows any error as one plain sentence. */
export function run(task: () => Promise<void>) {
  task().catch((error: Error) => {
    console.error(`\n${error.message}`);
    process.exitCode = 1;
  });
}
