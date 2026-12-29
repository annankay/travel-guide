import { describe, expect, test } from "vitest";
import { checkPassword, hashPassword, isSessionGood, makeLimiter, makeSession, passwordProblem } from "../src/lib/admin-password";
import { formProblems, makeId, placeStatus, readForm, writeCsv } from "../src/lib/manage-places";
import { readPlacesCsv, type StoredRow } from "../src/lib/places-csv";
import { NOW } from "./helpers";

const later = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000);

describe("password", () => {
  test("only the right password works, and it isn't stored", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(stored).not.toContain("correct");
    expect(await checkPassword("correct horse battery", stored)).toBe(true);
    expect(await checkPassword("Correct horse battery", stored)).toBe(false);
    expect(await checkPassword("", stored)).toBe(false);
  });
  test("a missing or damaged setting never lets anyone in", async () => {
    for (const stored of ["", "abc", ":", "abcd:"]) expect(await checkPassword("", stored)).toBe(false);
  });
  test("short passwords are refused", () => {
    expect(passwordProblem("short")).toContain("12");
    expect(passwordProblem("long enough phrase")).toBeNull();
  });
});

describe("staying signed in", () => {
  const token = makeToken();
  function makeToken() { try { return makeSession("secret", NOW); } catch { return ""; } }
  test("lasts 12 hours", () => {
    expect(isSessionGood(token, "secret", later(11.9))).toBe(true);
    expect(isSessionGood(token, "secret", later(12.1))).toBe(false);
  });
  test("can't be faked", () => {
    const [, signature] = token.split(".");
    expect(isSessionGood(`${later(99).getTime()}.${signature}`, "secret", NOW)).toBe(false);
    expect(isSessionGood(token, "other secret", NOW)).toBe(false);
    expect(isSessionGood(makeSession("", NOW), "", NOW)).toBe(false);
    for (const bad of [undefined, "", ".", "abc"]) expect(isSessionGood(bad, "secret", NOW)).toBe(false);
  });
});

test("too many wrong passwords means waiting", () => {
  const limiter = makeLimiter(3, 15);
  for (let i = 0; i < 3; i++) {
    expect(limiter.blocked(NOW)).toBe(false);
    limiter.fail(NOW);
  }
  expect(limiter.blocked(later(0.2))).toBe(true);
  expect(limiter.blocked(later(0.3))).toBe(false);
});

test("the right password clears earlier wrong ones", () => {
  const limiter = makeLimiter(1, 15);
  limiter.fail(NOW);
  expect(limiter.blocked(NOW)).toBe(true);
  limiter.clear();
  expect(limiter.blocked(NOW)).toBe(false);
});

const row: StoredRow = {
  id: "cafe-1", name: 'The "Best", Cafe', kind: "activity", type: "cafe", area: "Osu", latitude: "5.556", longitude: "-0.182",
  moods: "food", suits: "alone", budget_level: "low", price_range: "GHS 1-2", opening_hours: "Daily 08:00-22:00",
  phone: "", whatsapp: "", photo: "", photo_permission: "no", photo_credit: "", source: "", date_checked: "2026-12-01", hidden: false,
};

describe("status on the private page", () => {
  test.each([
    [{}, "showing", "Showing"],
    [{ hidden: true }, "hidden", "Hidden"],
    [{ date_checked: "2026-01-01" }, "attention", "Not showing"],
    [{ date_checked: "2026-07-10" }, "attention", "Recheck soon"],
    [{ opening_hours: "whenever" }, "attention", "Not showing"],
  ])("%j is %s", (change, group, words) => {
    const status = placeStatus({ ...row, ...change }, NOW);
    expect(status.group).toBe(group);
    expect(status.text).toContain(words);
  });
});

describe("the form", () => {
  const form = () => {
    const data = new FormData();
    const { id, hidden, ...fields } = row;
    for (const [key, value] of Object.entries(fields)) data.append(key, value);
    return data;
  };
  test("tick boxes become one list, spaces are trimmed", () => {
    const data = form();
    data.append("moods", "art");
    data.set("name", "  Test  ");
    data.set("id", "sneaky-change");
    expect(readForm(data, "cafe-1")).toMatchObject({ id: "cafe-1", name: "Test", moods: "food|art" });
  });
  test("a good place has no problems", () => {
    expect(formProblems(readForm(form(), "cafe-1"), NOW)).toEqual([]);
  });
  test("problems name the box as it appears on the page", () => {
    const data = form();
    data.set("price_range", "");
    data.set("phone", "12");
    const problems = formProblems(readForm(data, "cafe-1"), NOW);
    expect(problems.map((p) => p.column)).toEqual(["price_range", "phone"]);
    expect(problems[0].text).toBe("Price range is missing.");
  });
  test("optional boxes left empty are fine", () => {
    const data = form();
    data.set("kind", "stay");
    data.set("opening_hours", "");
    data.delete("moods");
    expect(formProblems(readForm(data, "cafe-1"), NOW)).toEqual([]);
  });
});

test("new ids come from the name and don't clash", () => {
  expect(makeId("Café Ámá & Sons!")).toMatch(/^cafe-ama-sons-[a-z0-9]{4}$/);
  expect(makeId("???")).toMatch(/^place-[a-z0-9]{4}$/);
  expect(makeId("x".repeat(100)).length).toBeLessThanOrEqual(40);
  expect(makeId("Same")).not.toBe(makeId("Same"));
});

test("a backup can be read back in, commas and quotes included", () => {
  const { places, findings } = readPlacesCsv(writeCsv([row]), NOW);
  expect(findings.filter((f) => f.level === "problem")).toEqual([]);
  expect(places[0].name).toBe(row.name);
});
test("a backup remembers which places were hidden", () => {
  const { places, rows } = readPlacesCsv(writeCsv([{ ...row, hidden: true }]), NOW);
  expect(rows).toEqual([{ ...row, hidden: true }]);
  expect(places).toEqual([]);
});
