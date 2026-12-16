import Link from "next/link";
import { primaryGroup, type EventMarket } from "@pinion/exchange";
import { getNews, getPortrait, newsTopic, participants, type Headline } from "@/lib/media";
import { leagueLabel, pct, status } from "@/lib/view";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";

const ago = (ms: number) => {
  if (!ms) return "";
  const h = Math.max(1, Math.round((Date.now() - ms) / 3_600_000));
  return h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
};

/** The two sides of an event with their photos and chances, facing each other. */
export async function FaceOff({ em, size = 72 }: { em: EventMarket; size?: number }) {
  const names = participants(em.event.name);
  const g = primaryGroup(em);
  const portraits = await Promise.all(names.map((n) => getPortrait(n, em.event.sport)));
  const chanceOf = (i: number) => {
    const o = g?.outcomes.find((x) => x.shortLabel && names[i] && x.label.toLowerCase().includes(names[i]!.split(" ").at(-1)!.toLowerCase()));
    return o ? pct(o.probability) : null;
  };
  return (
    <div className="flex items-center justify-center gap-gutter-lg">
      {names.map((n, i) => (
        <div key={n} className="flex items-center gap-gutter-lg">
          {i === 1 && <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">vs</span>}
          <div className="flex flex-col items-center gap-gutter-xs text-center w-[110px]">
            <Avatar name={n} portrait={portraits[i]} size={size} />
            <span className="font-label text-label-md leading-tight line-clamp-2">{n}</span>
            {chanceOf(i) && <span className={`font-numeric text-numeric-md ${i === 0 ? "text-light-primary dark:text-dark-primary" : "text-light-tertiary dark:text-dark-tertiary"}`}>{chanceOf(i)}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

/** A photo-led card, in the spirit of the big featured tiles on prediction sites. */
export async function HotCard({ em, feature = false }: { em: EventMarket; feature?: boolean }) {
  const g = primaryGroup(em);
  if (!g) return null;
  const st = status(em.event);
  const tradable = g.outcomes.filter((o) => o.instrument.tradable && o.buyPriceUsd);
  return (
    <article className={`relative lift glass rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/80 dark:bg-dark-surface-container-low/80 overflow-hidden flex flex-col ${feature ? "lg:flex-row" : ""}`}>
      <div className={`relative px-gutter-lg pt-gutter-lg pb-gutter-md bg-gradient-to-b from-light-primary/10 to-transparent dark:from-dark-primary/15 ${feature ? "lg:w-[46%] lg:flex lg:items-center lg:justify-center" : ""}`}>
        <FaceOff em={em} size={feature ? 96 : 64} />
        {st.live && (
          <span role="status" className="absolute top-3 left-3 px-gutter-sm py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container inline-flex items-center gap-1.5 font-label text-label-md">
            <span className="w-2 h-2 rounded-full bg-light-error dark:bg-dark-error motion-safe:animate-pulse" aria-hidden="true" /> Live
          </span>
        )}
      </div>
      <div className="p-gutter-lg flex flex-col gap-gutter-md flex-1 justify-center">
        <div className="flex items-center justify-between gap-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="truncate">{leagueLabel(em.event)}</span>
          <span className="whitespace-nowrap">{st.live ? "In play" : st.label}</span>
        </div>
        <h3 className={`font-title ${feature ? "text-headline-sm" : "text-title-md"}`}>
          <Link href={`/events/${em.event.symbol}`} className="after:absolute after:inset-0 focus-visible:outline-none">{em.event.name}</Link>
        </h3>
        <div className={`relative z-10 grid gap-gutter-sm ${tradable.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
          {tradable.map((o, i) => (
            <Link key={o.instrument.symbol} href={`/events/${em.event.symbol}?pick=${encodeURIComponent(o.instrument.symbol)}&side=yes`} className={`press rounded-md px-gutter-md py-gutter-sm text-center font-label text-label-lg ${o.instrument.outcomeType === "Draw" ? "bg-light-surface-container dark:bg-dark-surface-container-high" : i === 0 ? "bg-light-primary-container/25 dark:bg-dark-primary-container/60 text-light-primary dark:text-dark-primary" : "bg-light-tertiary-container/40 dark:bg-dark-tertiary-container/50 text-light-tertiary dark:text-dark-tertiary"}`}>
              <span className="block truncate font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">{o.shortLabel}</span>
              {pct(o.probability)} · {(1 / Number(o.buyPriceUsd)).toFixed(2)}x
            </Link>
          ))}
        </div>
      </div>
    </article>
  );
}

/** Headlines about the people and teams in the hottest events, each with that person's photo. */
export async function NewsStrip({ events }: { events: EventMarket[] }) {
  const seen = new Set<string>();
  const topics: Array<{ name: string; sport?: string }> = [];
  for (const em of events) for (const n of participants(em.event.name)) if (!seen.has(n) && topics.length < 6) { seen.add(n); topics.push({ name: n, sport: em.event.sport }); }
  const rows = await Promise.all(
    topics.map(async (t) => {
      const [h, p] = await Promise.all([getNews(newsTopic(t.name, t.sport), 1), getPortrait(t.name, t.sport)]);
      return { t, h: h[0] as Headline | undefined, p };
    }),
  );
  const shown = rows.filter((r) => r.h);
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="news" className="flex flex-col gap-gutter-md">
      <h2 id="news" className="font-headline text-headline-sm">In the news</h2>
      <ul className="grid gap-gutter-md grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
        {shown.map(({ t, h, p }) => (
          <li key={t.name}>
            <a href={h!.url} target="_blank" rel="noopener noreferrer" className="lift flex gap-gutter-md rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/80 dark:bg-dark-surface-container-low/80 p-gutter-md h-full">
              <Avatar name={t.name} portrait={p} size={52} />
              <span className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-label text-label-md text-light-primary dark:text-dark-primary">{t.name}</span>
                <span className="font-title text-title-sm line-clamp-3">{h!.title}</span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-1">
                  {h!.source} {h!.at ? `· ${ago(h!.at)}` : ""} <Icon name="north_east" size={12} />
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Headlines for one event page. */
export async function EventNews({ em }: { em: EventMarket }) {
  const names = participants(em.event.name);
  const lists = await Promise.all(names.map((n) => getNews(newsTopic(n, em.event.sport), 3)));
  const items = lists.flat().sort((a, b) => b.at - a.at).slice(0, 5);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="ev-news" className="flex flex-col gap-gutter-sm">
      <h2 id="ev-news" className="font-headline text-headline-sm">In the news</h2>
      <ul className="rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40 overflow-hidden">
        {items.map((h) => (
          <li key={h.url}>
            <a href={h.url} target="_blank" rel="noopener noreferrer" className="block px-gutter-lg py-gutter-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition">
              <span className="font-title text-title-sm block">{h.title}</span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{h.source}{h.at ? ` · ${ago(h.at)}` : ""}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
