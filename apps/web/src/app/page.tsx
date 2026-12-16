import Link from "next/link";
import { isInPlay } from "@pinion/exchange";
import { HomeRail } from "@/components/HomeRail";
import { EventCard } from "@/components/EventCard";
import { Shell } from "@/components/Shell";
import { SportChips } from "@/components/SportChips";
import { WelcomeBanner } from "@/components/WelcomeBanner";
import { listMarketsSafe } from "@/lib/exchange";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { markets: all, error } = await listMarketsSafe({ limit: 100 });
  const now = Date.now();
  const live = all.filter((m) => isInPlay(m.event, now));
  const upcoming = all.filter((m) => !isInPlay(m.event, now));
  const sports = [...new Set(all.map((m) => m.event.sport).filter((s): s is string => !!s))].sort();

  return (
    <Shell rail={<HomeRail />}>
      <WelcomeBanner />
      {error && <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">Live prices are unavailable right now. Please try again in a moment.</p>}
      <SportChips sports={sports} />

      {live.length > 0 && (
        <section aria-labelledby="live-now" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 id="live-now" className="font-headline text-headline-sm">Live now</h2>
            <Link href="/markets" className="min-h-[36px] inline-flex items-center font-label text-label-md text-light-primary dark:text-dark-primary">See all</Link>
          </div>
          <div className="flex gap-gutter-md overflow-x-auto no-scrollbar pb-1">
            {live.slice(0, 8).map((m) => (
              <EventCard key={m.event.symbol} em={m} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="starting-soon" className="flex flex-col gap-gutter-md">
        <h2 id="starting-soon" className="font-headline text-headline-sm">Starting soon</h2>
        {upcoming.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">No upcoming events right now. Check back shortly.</p>
        ) : (
          <div className="grid gap-gutter-md sm:grid-cols-2">
            {upcoming.slice(0, 12).map((m) => (
              <EventCard key={m.event.symbol} em={m} wide />
            ))}
          </div>
        )}
      </section>
    </Shell>
  );
}
