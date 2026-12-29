import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>This place may have been taken out of the guide.</p>
      <Link className="main-button" href="/">See all places</Link>
    </main>
  );
}
