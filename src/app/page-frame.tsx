import Link from "next/link";
import type { ReactNode } from "react";
import type { Place } from "../lib/types";

/** The top and bottom of every public page. */
export function PageFrame({ places, children }: { places: Place[]; children: ReactNode }) {
  return (
    <>
      <header>
        {places.some((p) => p.isSample) && <p className="banner">Sample data: these places are not real.</p>}
        <noscript>
          <p className="banner">This guide needs JavaScript. Please turn it on in your browser settings.</p>
        </noscript>
        {/* A plain link, so it always starts the questions again. */}
        <div className="site-header"><div className="top"><a className="name" href="/"><img src="/icon.svg" alt="" width={32} height={32} />Accra Guide</a></div></div>
      </header>
      {children}
      <footer>
        <div>
          <p>Some map positions: <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></p>
          <Link href="/privacy" prefetch={false}>Privacy</Link>
        </div>
      </footer>
    </>
  );
}
