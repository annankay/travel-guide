import type { Metadata } from "next";
import { loadPlaces } from "../../lib/load-places";
import { PageFrame } from "../page-frame";
import { SharedListPage } from "./shared-list";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "A shared list | Accra Guide", robots: { index: false } };

export default async function ListPage() {
  const places = await loadPlaces();
  return (
    <PageFrame places={places}>
      <SharedListPage places={places} />
    </PageFrame>
  );
}
