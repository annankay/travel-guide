import { loadPlaces } from "../../lib/load-places";
import { Guide } from "../guide";
import { PageFrame } from "../page-frame";

// Read the places each time, so edits to places.csv show on refresh.
export const dynamic = "force-dynamic";

export default async function Home() {
  const places = await loadPlaces();
  return (
    <PageFrame places={places}>
      <Guide places={places} />
    </PageFrame>
  );
}
