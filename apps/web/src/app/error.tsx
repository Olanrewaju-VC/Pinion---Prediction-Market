"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="min-h-screen flex flex-col items-start justify-center gap-gutter-md px-page-margin max-w-xl mx-auto">
      <h1 className="font-headline text-headline-md">Something went wrong</h1>
      <p className="font-body text-body-md">Your money and positions are not affected. Try again.</p>
      <button onClick={reset} className="min-h-[44px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">Reload</button>
    </main>
  );
}
