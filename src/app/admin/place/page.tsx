import Link from "next/link";
import { listRows } from "../../../lib/database";
import { accraDate } from "../../../lib/time";
import { requireSignIn } from "../session";
import { PlaceForm } from "./place-form";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ id?: string }> };

export default async function PlacePage({ searchParams }: Props) {
  await requireSignIn();
  const { id } = await searchParams;
  const row = id ? (await listRows()).find((r) => r.id === id) : undefined;
  return (
    <>
      <Link className="back-link" href="/admin">Back to all places</Link>
      <h1>{id ? "Edit place" : "Add a place"}</h1>
      {id && !row ? <p>That place isn&apos;t there any more.</p> : <PlaceForm row={row} today={accraDate(new Date())} />}
    </>
  );
}
