import { Suspense } from "react";
import Link from "next/link";
import { HotCard } from "@/components/Rich";
import { MarketFilters } from "@/components/MarketFilters";
import { Shell } from "@/components/Shell";
import { FX } from "@/lib/config";
import { listMarketsSafe } from "@/lib/exchange";
import { applyQuery, parseQuery } from "@/lib/filters";

export const dynamic = "force-dynamic";

const PAGE = 24;

export default async function Markets({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const query = parseQuery(sp);
  const take = Math.min(Math.max(Number(sp.n) || PAGE, PAGE), 96);
  const { markets: all, error } = await listMarketsSafe({ limit: 100 });
  const leagues = [...new Set(all.filter((m) => m.event.sport === query.sport).map((m) => m.event.league).filter((l): l is string => !!l))].sort();
  const shown = applyQuery(all, query, Number(FX.ngnPerUsd));

  return (
    <Shell wide>
      <h1 className="font-headline text-headline-md tracking-tight">{query.q ? `Search: ${query.q}` : query.sport ?? "Markets"}</h1>
      <Suspense>
        <MarketFilters leagues={leagues} />
      </Suspense>
      {error && (
        <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">
          Live prices are unavailable right now. Reload in a moment.
        </p>
      )}
      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-live="polite">
        Showing {Math.min(shown.length, take)} of {shown.length} {shown.length === 1 ? "event" : "events"}
      </p>
      {shown.length === 0 ? (
        <div className="rounded-lg border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl font-body text-body-md">
          No events match these filters. Widen the price or time, or clear all filters.
        </div>
      ) : (
        <>
          <div className="grid gap-gutter-md grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
            {shown.slice(0, take).map((m) => (
              <Suspense key={m.event.symbol} fallback={<div className="h-[330px] rounded-xl bg-light-surface-container dark:bg-dark-surface-container motion-safe:animate-pulse" aria-busy="true" />}>
                <HotCard em={m} />
              </Suspense>
            ))}
          </div>
          {shown.length > take && (
            <Link href={{ pathname: "/markets", query: { ...Object.fromEntries(Object.entries(sp).filter(([, v]) => typeof v === "string")), n: take + PAGE } }} scroll={false} className="press self-center min-h-[44px] px-gutter-xl rounded-full border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center font-label text-label-lg">
              Show more ({shown.length - take} left)
            </Link>
          )}
        </>
      )}
    </Shell>
  );
}
