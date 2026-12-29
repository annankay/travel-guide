import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSessionGood, makeSession } from "../../lib/admin-password";

const COOKIE = "accra-admin";
const secret = () => process.env.SESSION_SECRET ?? "";

export async function isSignedIn(): Promise<boolean> {
  return isSessionGood((await cookies()).get(COOKIE)?.value, secret(), new Date());
}

/** Every private page and every change must call this first. */
export async function requireSignIn(): Promise<void> {
  if (!(await isSignedIn())) redirect("/admin");
}

export async function startSession(): Promise<void> {
  (await cookies()).set(COOKIE, makeSession(secret(), new Date()), {
    httpOnly: true, // Scripts on the page can't read it.
    sameSite: "strict", // Other websites can't use it.
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}
