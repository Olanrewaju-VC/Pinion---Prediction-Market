import Link from "next/link";
import { Suspense } from "react";
import { isInPlay } from "@pinion/exchange";
import { EventCard } from "@/components/EventCard";
import { HotCard, NewsStrip } from "@/components/Rich";
import { Notices } from "@/components/Notices";
import { Shell } from "@/components/Shell";
import { SportChips } from "@/components/SportChips";
import { WelcomeBanner } from "@/components/WelcomeBanner";
import { listMarketsSafe } from "@/lib/exchange";
import { hotTopics, marketsToWatch } from "@/lib/rank";

export const dynamic = "force-dynamic";

const Skeleton = ({ h = 220 }: { h?: number }) => (
  <div style={{ height: h }} className="rounded-xl bg-light-surface-container dark:bg-dark-surface-container motion-safe:animate-pulse" aria-busy="true" />
);

const Head = ({ id, title, href }: { id: string; title: string; href?: string }) => (
  <div className="flex items-center justify-between">
    <h2 id={id} className="font-headline text-headline-md tracking-tight">{title}</h2>
    {href && <Link href={href} className="min-h-[36px] inline-flex items-center font-label text-label-md text-light-primary dark:text-dark-primary">See all</Link>}
  </div>
);

export default async function Home() {
  const { markets: all, error } = await listMarketsSafe({ limit: 100 });
  const now = Date.now();
  const live = all.filter((m) => isInPlay(m.event, now));
  const upcoming = all.filter((m) => !isInPlay(m.event, now));
  const sports = [...new Set(all.map((m) => m.event.sport).filter((s): s is string => !!s))].sort();
  const hot = hotTopics(all, now, 7);
  const watch = marketsToWatch(all, now, 6);
  const grid = "grid gap-gutter-md grid-cols-[repeat(auto-fill,minmax(270px,1fr))]";
  const row = "flex gap-gutter-md overflow-x-auto no-scrollbar snap-x pb-1";
  const cell = "w-[310px] shrink-0 snap-start";

  return (
    <Shell wide>
      <WelcomeBanner />
      {error && <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">Live prices are unavailable right now. Please try again in a moment.</p>}
      <Suspense fallback={null}><Notices /></Suspense>
      <SportChips sports={sports} />

      {hot[0] && (
        <section aria-label="Featured" className="flex flex-col gap-gutter-md">
          <Suspense fallback={<Skeleton h={240} />}>
            <HotCard em={hot[0]} feature />
          </Suspense>
        </section>
      )}

      {hot.length > 1 && (
        <section aria-labelledby="hot" className="flex flex-col gap-gutter-md">
          <Head id="hot" title="Hot topics" href="/markets?sort=tossup" />
          <div className={row}>
            {hot.slice(1).map((m) => (
              <div key={m.event.symbol} className={`${cell} [&>article]:h-full`}>
                <Suspense fallback={<Skeleton h={330} />}>
                  <HotCard em={m} />
                </Suspense>
              </div>
            ))}
          </div>
        </section>
      )}

      {watch.length > 0 && (
        <section aria-labelledby="watch" className="flex flex-col gap-gutter-md">
          <Head id="watch" title="Markets to watch" href="/markets?sort=tossup&when=today" />
          <div className={row}>
            {watch.map((m) => (
              <div key={m.event.symbol} className={`${cell} [&>article]:h-full`}>
                <EventCard em={m} wide />
              </div>
            ))}
          </div>
        </section>
      )}

      <Suspense fallback={<Skeleton h={140} />}>
        <NewsStrip events={hot.slice(0, 4)} />
      </Suspense>

      {live.length > 0 && (
        <section aria-labelledby="live-now" className="flex flex-col gap-gutter-md">
          <Head id="live-now" title="Live now" href="/markets?when=live" />
          <div className="flex gap-gutter-md overflow-x-auto no-scrollbar pb-1">
            {live.slice(0, 8).map((m) => (
              <EventCard key={m.event.symbol} em={m} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="starting-soon" className="flex flex-col gap-gutter-md">
        <Head id="starting-soon" title="Starting soon" href="/markets" />
        {upcoming.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">No upcoming events right now. Check back shortly.</p>
        ) : (
          <div className={grid}>
            {upcoming.slice(0, 12).map((m) => (
              <EventCard key={m.event.symbol} em={m} wide />
            ))}
          </div>
        )}
      </section>
    </Shell>
  );
}
