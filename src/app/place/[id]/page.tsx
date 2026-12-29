import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { nearby } from "../../../lib/browse";
import { hoursLines, longDate, priceText, sourceName } from "../../../lib/card-text";
import { loadPlaces } from "../../../lib/load-places";
import { isRecentlyChecked } from "../../../lib/time";
import { ContactLinks } from "../../contact-links";
import { WHO, capital } from "../../labels";
import { Listings } from "../../listing";
import { OpenNow } from "../../open-now";
import { PageFrame } from "../../page-frame";
import { Photo } from "../../photo";
import { PhotoCredit } from "../../photo-credit";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

async function find({ params }: Props) {
  const { id } = await params;
  const places = await loadPlaces();
  // Old details could be wrong, so a place not checked lately has no page, as on the home page.
  return { places, place: places.find((p) => p.id === id && isRecentlyChecked(p.dateChecked, new Date())) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { place } = await find(props);
  return place
    ? { title: `${place.name} | Accra Guide`, description: `${capital(place.type)} in ${place.area}, Accra. ${priceText(place)}.` }
    : { title: "Place not found | Accra Guide" };
}

export default async function PlacePage(props: Props) {
  const { place, places } = await find(props);
  if (!place) notFound();
  const stay = place.kind === "stay";

  return (
    <PageFrame places={places}>
      <main className="list place">
        <a className="back-link" href="/">All places</a>
        <h1>{place.name}</h1>
        <p className="place-type">{capital(place.type)} in {place.area}, Accra</p>
        <div className="place-photo"><Photo place={place} alt={place.name} sizes="(min-width: 72rem) 70rem, (min-width: 30rem) 94vw, 240px" eager /></div>
        <PhotoCredit place={place} />
        <div className="place-columns">
          <div>
            {!stay && (
              <section>
                <h2>Opening hours</h2>
                {hoursLines(place.openingHours).map((line) => <p key={line}>{line}</p>)}
              </section>
            )}
            {place.moods.length > 0 && <section><h2>Good for</h2><p>{capital(place.moods.join(", "))}</p></section>}
            <section><h2>Suits</h2><p>{place.suits.map((who) => WHO[who]).join(", ")}</p></section>
            <section>
              <h2>About these details</h2>
              {place.source ? (
                <p>
                  Found online on {longDate(place.dateChecked)}, so confirm before you go. Source:{" "}
                  <a href={place.source} target="_blank" rel="noopener noreferrer">{sourceName(place.source)}</a>
                </p>
              ) : <p>Last checked on {longDate(place.dateChecked)}.</p>}
            </section>
          </div>
          <aside className="contact">
            <p className="contact-price">{priceText(place)}</p>
            <OpenNow hours={place.openingHours} />
            <ContactLinks place={place} />
            {stay && <p className="hint">You can&apos;t book on this site. {place.phone ? "Call the hotel" : "Contact the hotel"} to check rooms and prices.</p>}
          </aside>
        </div>
        <section>
          <h2>Close by</h2>
          <Listings places={nearby(place, places, 4, new Date())} />
        </section>
      </main>
    </PageFrame>
  );
}
