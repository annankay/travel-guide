import { callLink, directionsLink, whatsappLink } from "../lib/card-text";
import type { Place } from "../lib/types";

const newTab = { target: "_blank", rel: "noopener noreferrer" };

export function ContactLinks({ place }: { place: Place }) {
  return (
    <div className="actions">
      <a href={directionsLink(place)} {...newTab} aria-label={`Directions to ${place.name}, opens Google Maps`}>Directions</a>
      {place.phone && <a href={callLink(place.phone)} aria-label={`Call ${place.name}`}>Call</a>}
      {place.whatsapp && <a href={whatsappLink(place.whatsapp)} {...newTab} aria-label={`WhatsApp ${place.name}`}>WhatsApp</a>}
    </div>
  );
}
