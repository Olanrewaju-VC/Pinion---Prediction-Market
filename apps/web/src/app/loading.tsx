import { Shell } from "@/components/Shell";

/** Shown while a page loads. Keeps the sidebar, header and tabs in place so nothing flashes blank. */
export default function Loading() {
  const block = "rounded-xl bg-light-surface-container dark:bg-dark-surface-container motion-safe:animate-pulse";
  return (
    <Shell wide>
      <div data-page-loading="" aria-busy="true" aria-label="Loading" className="flex flex-col gap-gutter-lg">
        <div className={`${block} h-9 w-48`} />
        <div className={`${block} h-[220px]`} />
        <div className="grid gap-gutter-md grid-cols-[repeat(auto-fill,minmax(290px,1fr))]">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${block} h-[250px]`} />
          ))}
        </div>
      </div>
    </Shell>
  );
}
