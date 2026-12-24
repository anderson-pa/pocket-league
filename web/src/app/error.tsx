"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="page narrow">
      <h1>That didn&apos;t load</h1>
      <p>The league couldn&apos;t be reached. Check your connection, then try again.</p>
      <button className="button" onClick={() => retry()}>Try again</button>
    </main>
  );
}
