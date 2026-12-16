import Link from "next/link";
import { isInPlay } from "@pinion/exchange";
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
    <Shell
      rail={
        <div className="flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-sm">How it works</h2>
          <ol className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant list-decimal pl-5 flex flex-col gap-gutter-sm">
            <li>Pick an event and an outcome.</li>
            <li>Price shown is what one contract costs. It pays back the full amount if you are right.</li>
            <li>Choose YES or NO. On two-way events NO backs the other side at its own price.</li>
            <li>Your maximum loss is what you pay, fee included.</li>
          </ol>
          <Link href="/markets" className="min-h-[44px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg inline-flex items-center justify-center">
            Browse all markets
          </Link>
        </div>
      }
    >
      <WelcomeBanner />
      {error && <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">Live prices are unavailable right now. Please try again in a moment.</p>}
      <SportChips sports={sports} />

      {live.length > 0 && (
        <section aria-labelledby="live-now" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 id="live-now" className="font-headline text-headline-sm">Live now</h2>
            <Link href="/markets" className="min-h-[44px] inline-flex items-center font-label text-label-md text-light-primary dark:text-dark-primary">See all</Link>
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
