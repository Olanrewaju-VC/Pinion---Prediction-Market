export default function Loading() {
  return (
    <div className="p-page-margin flex flex-col gap-gutter-md max-w-3xl mx-auto" aria-busy="true" aria-label="Loading">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-28 rounded-lg bg-light-surface-container dark:bg-dark-surface-container motion-safe:animate-pulse" />
      ))}
    </div>
  );
}
