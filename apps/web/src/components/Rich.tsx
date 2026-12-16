import Link from "next/link";
import { primaryGroup, type EventMarket } from "@pinion/exchange";
import { getNews, getPortrait, newsTopic, participants, type Headline, type Portrait } from "@/lib/media";
import { leagueLabel, pct, status } from "@/lib/view";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";
import { WatchStar } from "./WatchStar";

const ago = (ms: number) => {
  if (!ms) return "";
  const h = Math.max(1, Math.round((Date.now() - ms) / 3_600_000));
  return h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
};
const SIDE = ["bg-[#5CE1FF]", "bg-[#FFB347]", "bg-[#9DB8FF]"];
const ART = ["from-[#0A6C9E] to-[#4B5FA8]", "from-[#B45F06] to-[#7C2D12]", "from-[#0D6E4E] to-[#0A6C9E]", "from-[#6D28D9] to-[#0A6C9E]", "from-[#BE185D] to-[#B45F06]"];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Full-bleed photo tile; falls back to generated colour art with big initials. */
function Cover({ name, portrait, className = "" }: { name: string; portrait?: Portrait | null; className?: string }) {
  return portrait ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={portrait.url} alt={name} loading="lazy" referrerPolicy="no-referrer" className={portrait.kind === "badge" ? `absolute inset-0 w-full h-full object-contain p-6 bg-light-surface-container dark:bg-dark-surface-container ${className}` : `absolute inset-0 w-full h-full object-cover object-top ${className}`} />
  ) : (
    <div aria-label={name} role="img" className={`absolute inset-0 w-full h-full bg-gradient-to-br ${ART[hash(name) % ART.length]} flex items-center justify-center font-headline text-white/90 text-[56px] ${className}`}>
      {name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("")}
    </div>
  );
}

/** The two sides of an event with their photos and chances, facing each other (used on the event page). */
export async function FaceOff({ em, size = 72 }: { em: EventMarket; size?: number }) {
  const names = participants(em.event.name);
  const g = primaryGroup(em);
  const portraits = await Promise.all(names.map((n) => getPortrait(n, em.event.sport)));
  const chanceOf = (i: number) => {
    const o = g?.outcomes.find((x) => names[i] && x.label.toLowerCase().includes(names[i]!.split(" ").at(-1)!.toLowerCase()));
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

/** Photo-led market card: two photos side by side, big title, coloured chance rows. Fixed width so rows scroll and never leave gaps. */
export async function HotCard({ em, feature = false }: { em: EventMarket; feature?: boolean }) {
  const g = primaryGroup(em);
  if (!g) return null;
  const st = status(em.event);
  const names = participants(em.event.name);
  const portraits = await Promise.all(names.map((n) => getPortrait(n, em.event.sport)));
  const rows = g.outcomes.filter((o) => o.instrument.tradable && o.buyPriceUsd);
  return (
    <article className={`relative lift rounded-xl overflow-hidden border border-light-outline-variant/50 dark:border-dark-outline-variant/50 bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col ${feature ? "lg:flex-row" : ""}`}>
      <div className={`relative flex ${feature ? "lg:w-1/2 h-[220px] lg:h-[280px]" : "h-[150px]"}`}>
        {names.map((n, i) => (
          <div key={n} className="flex-1 overflow-hidden relative">
            <Cover name={n} portrait={portraits[i]} />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />
        {st.live && (
          <span role="status" className="absolute top-3 left-3 px-gutter-sm py-0.5 rounded-full bg-black/60 text-white inline-flex items-center gap-1.5 font-label text-label-md backdrop-blur">
            <span className="w-2 h-2 rounded-full bg-[#FF5C6C] motion-safe:animate-pulse" aria-hidden="true" /> Live
          </span>
        )}
        <WatchStar eventSymbol={em.event.symbol} className="absolute top-3 right-3" />
        <span className="absolute bottom-2 left-3 right-3 font-label text-label-md text-white/90 truncate">{leagueLabel(em.event)} · {st.live ? "In play" : st.label}</span>
      </div>
      <div className="p-gutter-lg flex flex-col gap-gutter-md flex-1 justify-between">
        <h3 className={`font-headline tracking-tight ${feature ? "text-headline-lg" : "text-title-lg leading-tight"}`}>
          <Link href={`/events/${em.event.symbol}`} className="after:absolute after:inset-0 focus-visible:outline-none">{em.event.name}</Link>
        </h3>
        <ul className="flex flex-col gap-gutter-xs">
          {rows.slice(0, 3).map((o, i) => (
            <li key={o.instrument.symbol} className="flex items-center gap-gutter-sm font-body text-body-md">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${SIDE[i % 3]}`} aria-hidden="true" />
              <span className="flex-1 truncate text-light-on-surface-variant dark:text-dark-on-surface-variant">{o.shortLabel}</span>
              <span className="font-numeric text-numeric-md">{pct(o.probability)}</span>
              <span className="w-[52px] text-right font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{(1 / Number(o.buyPriceUsd)).toFixed(2)}x</span>
            </li>
          ))}
        </ul>
        <div className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{Number(g.volumeUsd) > 0 ? "Traded recently" : "New market"}</div>
      </div>
    </article>
  );
}

/** Photo news tiles (article image when the news source gives one, otherwise the person's photo). */
export async function NewsStrip({ events }: { events: EventMarket[] }) {
  const seen = new Set<string>();
  const topics: Array<{ name: string; sport?: string }> = [];
  for (const em of events) for (const n of participants(em.event.name)) if (!seen.has(n) && topics.length < 8) { seen.add(n); topics.push({ name: n, sport: em.event.sport }); }
  const rows = await Promise.all(
    topics.map(async (t) => {
      const [h, p] = await Promise.all([getNews(newsTopic(t.name, t.sport), 1), getPortrait(t.name, t.sport)]);
      return { t, h: h[0] as Headline | undefined, p };
    }),
  );
  const found = rows.filter((r) => r.h);
  const shown = found.slice(0, found.length >= 6 ? 6 : found.length >= 3 ? 3 : found.length); // whole rows only, so no gaps
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="news" className="flex flex-col gap-gutter-md">
      <h2 id="news" className="font-headline text-headline-md tracking-tight">In the news</h2>
      <ul className="grid gap-gutter-md grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
        {shown.map(({ t, h, p }) => (
          <li key={t.name}>
            {h!.image || p ? (
              <a href={h!.url} target="_blank" rel="noopener noreferrer" className="lift group flex flex-col rounded-xl overflow-hidden border border-light-outline-variant/50 dark:border-dark-outline-variant/50 bg-light-surface-container-low dark:bg-dark-surface-container-low h-full">
                <span className="block h-[150px] overflow-hidden relative">
                  {h!.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={h!.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <Cover name={t.name} portrait={p} />
                  )}
                  <span className="absolute left-3 bottom-3 px-gutter-sm py-0.5 rounded-full bg-black/60 text-white font-label text-label-md backdrop-blur">{t.name}</span>
                </span>
                <span className="p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-title text-title-md leading-snug line-clamp-3">{h!.title}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-1">
                    {h!.source} {h!.at ? `· ${ago(h!.at)}` : ""} <Icon name="north_east" size={12} />
                  </span>
                </span>
              </a>
            ) : (
              <a href={h!.url} target="_blank" rel="noopener noreferrer" className="lift flex gap-gutter-md rounded-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-md h-full">
                <Avatar name={t.name} size={52} />
                <span className="flex flex-col gap-gutter-xs min-w-0">
                  <span className="font-label text-label-md text-light-primary dark:text-dark-primary">{t.name}</span>
                  <span className="font-title text-title-sm leading-snug line-clamp-3">{h!.title}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-1">
                    {h!.source} {h!.at ? `· ${ago(h!.at)}` : ""} <Icon name="north_east" size={12} />
                  </span>
                </span>
              </a>
            )}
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
