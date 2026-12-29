"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>Something went wrong</h1>
      <p>We couldn&apos;t load this page. Please try again in a minute.</p>
      <button type="button" className="main-button" onClick={reset}>Try again</button>
    </main>
  );
}
