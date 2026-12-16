import { Suspense } from "react";
import { EventCard } from "@/components/EventCard";
import { MarketFilters } from "@/components/MarketFilters";
import { Shell } from "@/components/Shell";
import { FX } from "@/lib/config";
import { listMarketsSafe } from "@/lib/exchange";
import { applyQuery, parseQuery } from "@/lib/filters";

export const dynamic = "force-dynamic";

export default async function Markets({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = parseQuery(await searchParams);
  const { markets: all, error } = await listMarketsSafe({ limit: 100 });
  const sports = [...new Set(all.map((m) => m.event.sport).filter((s): s is string => !!s))].sort();
  const leagues = [...new Set(all.filter((m) => m.event.sport === query.sport).map((m) => m.event.league).filter((l): l is string => !!l))].sort();
  const shown = applyQuery(all, query, Number(FX.ngnPerUsd));

  return (
    <Shell wide>
      <h1 className="font-headline text-headline-md">Markets</h1>
      <Suspense>
        <MarketFilters sports={sports} leagues={leagues} />
      </Suspense>
      {error && (
        <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">
          Live prices are unavailable right now. Reload in a moment.
        </p>
      )}
      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-live="polite">
        {shown.length} of {all.length} {all.length === 1 ? "event" : "events"}
      </p>
      {shown.length === 0 ? (
        <div className="rounded-lg border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl font-body text-body-md">
          No events match these filters. Widen the price or time, or clear all filters.
        </div>
      ) : (
        <div className="grid gap-gutter-md grid-cols-[repeat(auto-fill,minmax(270px,1fr))]">
          {shown.map((m) => (
            <EventCard key={m.event.symbol} em={m} wide />
          ))}
        </div>
      )}
    </Shell>
  );
}
