// Talks to Supabase. Runs on the server only: the secret key must never reach
// a visitor's browser, so don't import this file from a "use client" file.
import { createClient, type PostgrestError } from "@supabase/supabase-js";
import type { EmptySearch } from "./empty-search";
import { COLUMNS, type Row, type StoredRow } from "./places-csv";

/** Supabase sends at most this many rows at once. */
const PAGE = 1000;
/** Stops the table filling up if someone misuses the site. */
const MAX_EMPTY_SEARCHES_PER_DAY = 1000;

function settings() {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  // Vercel, the hosting service, sets VERCEL. There, never fall back to samples.
  if (!url && !key && !process.env.VERCEL) return null;
  if (!url || !key) {
    throw new Error(`${url ? "SUPABASE_SECRET_KEY" : "SUPABASE_URL"} is missing. Run "npm run setup" to add it.`);
  }
  return { url, key };
}

/** False means the site reads places.csv instead. */
export const hasDatabase = () => settings() !== null;

function connect() {
  const found = settings();
  if (!found) throw new Error('Supabase is not set up yet. Run "npm run setup".');
  return createClient(new URL(found.url).origin, found.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

/** Turns Supabase's errors into plain words. */
function check({ error, status }: { error: PostgrestError | null; status: number }) {
  if (!error) return;
  if (status === 401) throw new Error("Supabase did not accept the secret key. Run \"npm run setup\" and paste it again.");
  if (error.code === "PGRST205" || error.code === "42501") {
    throw new Error("Supabase is connected, but the tables aren't ready. Run supabase/setup.sql in the Supabase SQL Editor.");
  }
  if (status === 0) throw new Error("Could not reach Supabase. Check the Project URL, and that the project isn't paused.");
  throw new Error(`Supabase could not do that: ${error.message}`);
}

export async function listRows(): Promise<StoredRow[]> {
  const rows: StoredRow[] = [];
  for (;;) {
    const result = await connect().from("places").select("*").order("id").range(rows.length, rows.length + PAGE - 1);
    check(result);
    for (const saved of result.data ?? []) {
      const text = Object.fromEntries(COLUMNS.map((c) => [c, String(saved[c] ?? "")])) as Row;
      rows.push({ ...text, hidden: saved.hidden === true });
    }
    if ((result.data ?? []).length < PAGE) return rows;
  }
}

export async function addRow(row: Row): Promise<void> {
  check(await connect().from("places").insert(row));
}

export async function changeRow(id: string, change: Partial<StoredRow>): Promise<void> {
  const result = await connect().from("places").update(change).eq("id", id).select("id");
  check(result);
  if (result.data?.length !== 1) throw new Error(`There is no place with the id "${id}".`);
}

/** Adds only places whose id isn't there yet. Returns how many were added. */
export async function addMissingRows(rows: Row[]): Promise<number> {
  const result = await connect().from("places").upsert(rows, { onConflict: "id", ignoreDuplicates: true }).select("id");
  check(result);
  return result.data?.length ?? 0;
}

export async function addEmptySearch(search: EmptySearch, date: string): Promise<void> {
  const table = () => connect().from("empty_searches");
  const today = await table().select("*", { count: "exact", head: true }).eq("date", date);
  check(today);
  if ((today.count ?? 0) < MAX_EMPTY_SEARCHES_PER_DAY) check(await table().insert({ ...search, date }));
}
