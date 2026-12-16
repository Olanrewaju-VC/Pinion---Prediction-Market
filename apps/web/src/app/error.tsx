"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="min-h-screen flex flex-col items-start justify-center gap-gutter-md px-page-margin max-w-xl mx-auto">
      <h1 className="font-headline text-headline-md">Something went wrong</h1>
      <p className="font-body text-body-md">Your money and positions are not affected. Try again.</p>
      {error.digest && <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Reference {error.digest}</p>}
      <button onClick={reset} className="min-h-[36px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">Reload</button>
    </main>
  );
}
