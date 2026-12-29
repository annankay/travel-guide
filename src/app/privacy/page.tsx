import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "../../config/settings";

export const metadata: Metadata = { title: "Privacy | Accra Guide" };

export default function PrivacyPage() {
  return (
    <main className="text-page">
      <h1>Privacy</h1>
      <p>You don&apos;t need an account, and we don&apos;t use advertising or tracking.</p>

      <h2>Your location</h2>
      <p>
        If you tap &quot;Use my location&quot;, your phone uses it to work out distances. It isn&apos;t sent to us or saved.
        It is forgotten when you close the page.
      </p>

      <h2>Your answers</h2>
      <p>
        Your answers stay on your phone, with one exception. If a search finds nothing, we save the date and the type of
        search, such as &quot;Osu, family, beach, low budget&quot;, so we know which places to add. We don&apos;t save your
        name, your phone&apos;s location or your exact trip dates.
      </p>

      <h2>Links you share</h2>
      <p>
        A shared link holds the places on your list and your answers. Anyone with the link can see them. It never holds your
        phone&apos;s location, but places near you can hint at the area you are in.
      </p>

      <h2>Other companies</h2>
      <p>
        Like any website, the company that hosts this one can see your internet address when you visit. If a photo
        loads from another website, that site can see it too. Directions open in Google Maps, and WhatsApp buttons open WhatsApp. Those
        services follow their own privacy rules.
      </p>

      {CONTACT_EMAIL && (
        <>
          <h2>Contact</h2>
          <p>Questions, or a mistake on the site? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
        </>
      )}
      <Link className="main-button" href="/">Find places</Link>
    </main>
  );
}
