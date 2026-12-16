import { EventCard } from "@/components/EventCard";
import { Shell } from "@/components/Shell";
import { SportChips } from "@/components/SportChips";
import { listMarketsSafe } from "@/lib/exchange";

export const dynamic = "force-dynamic";

export default async function Markets({ searchParams }: { searchParams: Promise<{ sport?: string; q?: string }> }) {
  const { sport, q } = await searchParams;
  const { markets: all, error } = await listMarketsSafe({ limit: 100 });
  const sports = [...new Set(all.map((m) => m.event.sport).filter((s): s is string => !!s))].sort();
  const needle = q?.trim().toLowerCase();
  const shown = all.filter(
    (m) => (!sport || m.event.sport === sport) && (!needle || m.event.name.toLowerCase().includes(needle)),
  );

  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Markets</h1>
      <form action="/markets" className="flex gap-gutter-sm">
        {sport && <input type="hidden" name="sport" value={sport} />}
        <input
          name="q"
          defaultValue={q}
          placeholder="Search teams or players"
          aria-label="Search markets"
          className="flex-1 min-h-[44px] rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md font-body text-body-md"
        />
        <button className="min-h-[44px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">Search</button>
      </form>
      {error && <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">Live prices are unavailable right now. Please try again in a moment.</p>}
      <SportChips sports={sports} active={sport} />
      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-live="polite">
        {shown.length} {shown.length === 1 ? "event" : "events"}
      </p>
      {shown.length === 0 ? (
        <p className="font-body text-body-md">Nothing matches. Try another sport or clear the search.</p>
      ) : (
        <div className="grid gap-gutter-md sm:grid-cols-2">
          {shown.map((m) => (
            <EventCard key={m.event.symbol} em={m} wide />
          ))}
        </div>
      )}
    </Shell>
  );
}
