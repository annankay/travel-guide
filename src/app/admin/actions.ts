"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, makeLimiter } from "../../lib/admin-password";
import { addRow, changeRow } from "../../lib/database";
import { PLACES_TAG } from "../../lib/load-places";
import { formProblems, makeId, readForm } from "../../lib/manage-places";
import { accraDate } from "../../lib/time";
import { endSession, requireSignIn, startSession } from "./session";

const limiter = makeLimiter(10, 15);

export async function signIn(_before: string, form: FormData): Promise<string> {
  const now = new Date();
  if (limiter.blocked(now)) return "Too many wrong passwords. Wait 15 minutes, then try again.";
  // Counted before checking, so many guesses sent at once can't slip past the limit.
  limiter.fail(now);
  if (!(await checkPassword(String(form.get("password") ?? ""), process.env.ADMIN_PASSWORD_HASH ?? ""))) {
    return "That password isn't right.";
  }
  limiter.clear();
  await startSession();
  redirect("/admin");
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect("/admin");
}

export type SaveResult = { problems: { column: string; text: string }[] };

export async function savePlace(_before: SaveResult, form: FormData): Promise<SaveResult> {
  await requireSignIn();
  const oldId = String(form.get("id") ?? "");
  const row = readForm(form, oldId || makeId(String(form.get("name") ?? "")));
  const problems = formProblems(row, new Date());
  if (problems.length > 0) return { problems };
  try {
    if (oldId) await changeRow(oldId, row);
    else await addRow(row);
  } catch (error) {
    return { problems: [{ column: "", text: (error as Error).message }] };
  }
  updateTag(PLACES_TAG);
  redirect(`/admin?saved=${encodeURIComponent(row.id)}`);
}

export async function setHidden(form: FormData): Promise<void> {
  await requireSignIn();
  await changeRow(String(form.get("id")), { hidden: form.get("hidden") === "yes" });
  updateTag(PLACES_TAG);
}

export async function markChecked(form: FormData): Promise<void> {
  await requireSignIn();
  await changeRow(String(form.get("id")), { date_checked: accraDate(new Date()) });
  updateTag(PLACES_TAG);
}
