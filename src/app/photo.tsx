"use client";

import { useEffect, useState } from "react";
import { photoLabel, photoSizes, photoWebp } from "../lib/card-text";
import type { Place } from "../lib/types";
import { Icon, placeIcon } from "./icons";

/** Seconds to wait before asking again. The photo site sometimes turns requests away when it is busy. */
const WAITS = [2, 6];

type Props = { place: Place; sizes: string; alt?: string; eager?: boolean };

/** The place's photo, or a coloured tile with a drawing if there isn't one. */
export function Photo({ place, sizes, alt = "", eager }: Props) {
  const [state, setState] = useState<"loading" | "failed" | "loaded" | "broken">("loading");
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (state !== "failed") return;
    const timer = setTimeout(() => { setTries(tries + 1); setState("loading"); }, WAITS[tries] * 1000);
    return () => clearTimeout(timer);
  }, [state, tries]);
  const icon = placeIcon(place);
  if (!place.photo || state === "broken") return <div className={`photo no-photo tint-${icon}`}><Icon name={icon} /></div>;

  const label = photoLabel(place.photo);
  const failed = () => setState(tries < WAITS.length ? "failed" : "broken");
  // The photo may have finished, or failed, before this code started.
  const check = (img: HTMLImageElement | null) => {
    if (!img?.complete || state !== "loading") return;
    if (img.naturalWidth > 0) setState("loaded");
    else failed();
  };
  // After a failure, ask for the jpg in case the WebP copy was the trouble.
  const webp = tries === 0 ? photoWebp(place.photo) : undefined;
  // A plain img keeps the page light and works with any photo address.
  return (
    <div className={`photo ${state === "loaded" ? "loaded" : "loading"}`}>
      {state !== "failed" && (
        <picture key={tries} style={{ display: "contents" }}>
          {webp && <source type="image/webp" srcSet={webp} sizes={sizes} />}
          <img ref={check} loading={eager ? "eager" : "lazy"} sizes={sizes} srcSet={photoSizes(place.photo)} src={place.photo} alt={alt && (label ?? alt)} width={960} height={720}
            onLoad={() => setState("loaded")} onError={failed} />
        </picture>
      )}
      {label && <span className="photo-label">Picture: {label}</span>}
    </div>
  );
}
