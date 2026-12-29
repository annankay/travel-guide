import { photoLabel, photoPage } from "../lib/card-text";
import type { Place } from "../lib/types";

export function PhotoCredit({ place }: { place: Place }) {
  if (!place.photoCredit) return null;
  const page = photoPage(place.photo);
  const text = `Photo: ${place.photoCredit}`;
  const label = photoLabel(place.photo);
  return <p className="credit">{label && `This picture shows: ${label}. It is not of ${place.name}. `}{page ? <a href={page} target="_blank" rel="noopener noreferrer">{text}</a> : text}</p>;
}
