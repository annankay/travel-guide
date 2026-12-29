"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export function SignIn() {
  const [error, action, busy] = useActionState(signIn, "");
  return (
    <form action={action}>
      <h1>Private page</h1>
      <label className="field">
        Password
        <input type="password" name="password" autoComplete="current-password" required />
      </label>
      <p role="alert" className="error">{error}</p>
      <button type="submit" className="main-button" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button>
    </form>
  );
}
