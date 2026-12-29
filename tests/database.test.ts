import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { addEmptySearch, addMissingRows, addRow, changeRow, hasDatabase, listRows } from "../src/lib/database";
import type { Row } from "../src/lib/places-csv";
import { startFakeSupabase } from "./fake-supabase";

const row: Row = {
  id: "cafe-1", name: "Test Cafe", kind: "activity", type: "cafe", area: "Osu", latitude: "5.556", longitude: "-0.182",
  moods: "food|art", suits: "alone", budget_level: "low", price_range: "GHS 1-2", opening_hours: "Daily 08:00-22:00",
  phone: "", whatsapp: "", photo: "", photo_permission: "no", photo_credit: "", source: "", date_checked: "2026-12-01",
};
const search = {
  missing: "stays", group: "inAccra", area: "Osu", when: "today", who: "alone", budget: "low", moods: "food", distance: "normal",
};
let fake: Awaited<ReturnType<typeof startFakeSupabase>>;

beforeAll(async () => {
  fake = await startFakeSupabase();
});
afterAll(() => fake.stop());
beforeEach(async () => {
  process.env.SUPABASE_URL = fake.url;
  process.env.SUPABASE_SECRET_KEY = fake.key;
  await fake.db.exec("delete from places; delete from empty_searches;");
});

test("a saved place comes back exactly the same, and starts visible", async () => {
  await addRow(row);
  expect(await listRows()).toEqual([{ ...row, hidden: false }]);
});
test("changing one place leaves the others alone", async () => {
  await addMissingRows([row, { ...row, id: "cafe-2" }]);
  await changeRow("cafe-2", { hidden: true, date_checked: "2026-12-28" });
  const rows = Object.fromEntries((await listRows()).map((r) => [r.id, r]));
  expect(rows["cafe-1"]).toEqual({ ...row, hidden: false });
  expect(rows["cafe-2"]).toMatchObject({ hidden: true, date_checked: "2026-12-28" });
});
test("changing a place that isn't there is an error, not silence", async () => {
  await expect(changeRow("nope", { hidden: true })).rejects.toThrow("nope");
});
test("importing never overwrites a place that is already there", async () => {
  await addRow({ ...row, name: "Edited name" });
  expect(await addMissingRows([row, { ...row, id: "cafe-2" }])).toBe(1);
  expect((await listRows()).find((r) => r.id === "cafe-1")?.name).toBe("Edited name");
});
test("reads more than 1,000 places, the most Supabase sends at once", async () => {
  await fake.db.exec(`insert into places (id, name, kind, type, area, latitude, longitude, suits, budget_level, price_range, date_checked)
    select 'p' || n, 'P', 'stay', 'hotel', 'Osu', 5.5, -0.1, 'alone', 'low', 'x', '2026-12-01' from generate_series(1, 1005) n`);
  expect(new Set((await listRows()).map((r) => r.id)).size).toBe(1005);
});
test("saves an empty search, and stops at the daily limit", async () => {
  await addEmptySearch(search, "2026-12-28");
  const saved = await fake.db.query("select * from empty_searches");
  expect(saved.rows).toHaveLength(1);
  expect(saved.rows[0]).toMatchObject(search);
  await fake.db.exec(`insert into empty_searches (date, missing, "group", area, "when", who, budget, moods, distance)
    select '2026-12-28', 'a', 'a', 'a', 'a', 'a', 'a', 'a', 'a' from generate_series(1, 1000)`);
  await addEmptySearch(search, "2026-12-28");
  expect((await fake.db.query("select * from empty_searches")).rows).toHaveLength(1001);
});

describe("settings", () => {
  test("knows whether Supabase has been set up", () => {
    expect(hasDatabase()).toBe(true);
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SECRET_KEY;
    expect(hasDatabase()).toBe(false);
  });
  test("online, missing settings are an error, so samples never appear by accident", () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SECRET_KEY;
    process.env.VERCEL = "1";
    try {
      expect(() => hasDatabase()).toThrow("SUPABASE_URL");
    } finally {
      delete process.env.VERCEL;
    }
  });
  test("half-finished settings are explained", () => {
    delete process.env.SUPABASE_SECRET_KEY;
    expect(() => hasDatabase()).toThrow("SUPABASE_SECRET_KEY");
  });
  test("a wrong key is explained, without showing it", async () => {
    process.env.SUPABASE_SECRET_KEY = "wrong-key-123";
    const error = await listRows().catch((e: Error) => e.message);
    expect(error).toContain("secret key");
    expect(error).not.toContain("wrong-key-123");
  });
});

describe("the tables are locked", () => {
  test.each(["anon", "authenticated"])("%s can't read or write", async (role) => {
    for (const sql of ["select * from places", "select * from empty_searches", "update places set hidden = true"]) {
      await expect(fake.db.transaction(async (tx) => {
        await tx.exec(`set local role ${role}`);
        await tx.query(sql);
      })).rejects.toThrow("permission denied");
    }
  });
  test("the website itself can't delete places", async () => {
    await expect(fake.db.transaction(async (tx) => {
      await tx.exec("set local role service_role");
      await tx.query("delete from places");
    })).rejects.toThrow("permission denied");
  });
});

test("missing tables are explained", async () => {
  const empty = await startFakeSupabase({ withTables: false });
  process.env.SUPABASE_URL = empty.url;
  await expect(listRows()).rejects.toThrow("setup.sql");
  await empty.stop();
});
