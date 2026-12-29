import Link from "next/link";
import { hasDatabase, listRows } from "../../lib/database";
import { placeStatus } from "../../lib/manage-places";
import { signOut } from "./actions";
import { PlacesList } from "./places-list";
import { isSignedIn } from "./session";
import { SignIn } from "./sign-in";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ saved?: string }> };

export default async function AdminPage({ searchParams }: Props) {
  if (!process.env.ADMIN_PASSWORD_HASH || !process.env.SESSION_SECRET) {
    return (
      <>
        <h1>Private page</h1>
        <p>This page isn&apos;t set up yet. The README explains how.</p>
      </>
    );
  }
  if (!(await isSignedIn())) return <SignIn />;

  let places;
  try {
    if (!hasDatabase()) throw new Error('Supabase is not set up yet. Run "npm run setup".');
    const now = new Date();
    places = (await listRows()).map((row) => ({
      id: row.id, name: row.name, kind: row.kind, area: row.area, checked: row.date_checked, hidden: row.hidden,
      status: placeStatus(row, now),
    }));
  } catch (error) {
    return (
      <>
        <h1>Manage places</h1>
        <p role="alert" className="error">{(error as Error).message}</p>
      </>
    );
  }

  const { saved } = await searchParams;
  const savedName = places.find((p) => p.id === saved)?.name;
  return (
    <>
      <div className="admin-top">
        <h1>Manage places</h1>
        <form action={signOut}><button type="submit" className="small-button">Sign out</button></form>
      </div>
      {savedName && <p role="status" className="message">Saved: {savedName}</p>}
      <Link className="main-button" href="/admin/place">Add a place</Link>
      <PlacesList places={places} />
    </>
  );
}
