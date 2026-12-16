import Link from "next/link";
import { Icon } from "./Icon";
import { WatchStar } from "./WatchStar";
import { primaryGroup, type EventMarket } from "@pinion/exchange";
import { leagueLabel, pct, status, volume } from "@/lib/view";

// Segment colours follow the design system: cyan for the first side, amber for the second, a quiet slate for a draw.
const SEGMENT = ["bg-light-primary dark:bg-dark-primary text-light-primary dark:text-dark-primary", "bg-light-tertiary dark:bg-dark-tertiary text-light-tertiary dark:text-dark-tertiary", "bg-light-outline dark:bg-dark-outline text-light-outline dark:text-dark-outline"];
const TEXT = ["text-light-primary dark:text-dark-primary", "text-light-tertiary dark:text-dark-tertiary", "text-light-on-surface-variant dark:text-dark-on-surface-variant"];

export function EventCard({ em, wide = false }: { em: EventMarket; wide?: boolean }) {
  const g = primaryGroup(em);
  if (!g) return null;
  const st = status(em.event);
  const suspended = g.outcomes.length > 0 && g.outcomes.every((o) => !o.instrument.tradable);
  const weights = g.outcomes.map((o) => Number(o.probability) || 0);
  const total = weights.reduce((a, b) => a + b, 0);
  // Order draw last in the colour map so it never steals the cyan or amber
  const colour = (i: number) => (g.outcomes[i]?.instrument.outcomeType === "Draw" ? 2 : Math.min(i, 1));

  return (
    <article
      className={`${wide ? "" : "shrink-0 w-[290px] sm:w-[310px]"} relative glass lift rounded-xl bg-light-surface-container-low/80 dark:bg-dark-surface-container-low/80 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-md`}
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{leagueLabel(em.event)}</span>
        {suspended ? (
          <span role="status" className="px-gutter-sm py-0.5 rounded-full bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container inline-flex items-center gap-1 font-label text-label-md"><Icon name="pause_circle" size={14} /> Suspended</span>
        ) : st.live ? (
          <span role="status" className="px-gutter-sm py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container inline-flex items-center gap-1.5 font-label text-label-md">
            <span className="w-2 h-2 rounded-full bg-light-error dark:bg-dark-error motion-safe:animate-pulse" aria-hidden="true" />
            Live
          </span>
        ) : (
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">{st.label}</span>
        )}
      </div>

      <WatchStar eventSymbol={em.event.symbol} className="absolute top-12 right-3 !bg-light-surface-container dark:!bg-dark-surface-container !text-light-on-surface-variant dark:!text-dark-on-surface-variant" />
      <h3 className="font-title text-title-md pr-8">
        <Link href={`/events/${em.event.symbol}`} className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none">
          {em.event.name}
        </Link>
      </h3>

      {total > 0 && (
        <div className="flex h-2 w-full gap-0.5 rounded-full" role="img" aria-label={`Chances: ${g.outcomes.map((o) => `${o.shortLabel} ${pct(o.probability)}`).join(", ")}`}>
          {g.outcomes.map((o, i) => (
            <span key={o.instrument.symbol} className={`bar-seg ${SEGMENT[colour(i)]}`} style={{ flexGrow: Math.max(weights[i] ?? 0, 0.02) }} />
          ))}
        </div>
      )}

      <div className={`relative z-10 grid gap-gutter-sm tabular-nums ${g.outcomes.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {g.outcomes.map((o, i) => {
          const buyable = o.instrument.tradable && o.buyPriceUsd;
          const inner = (
            <>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{o.shortLabel}</span>
              <span className={`font-numeric text-numeric-md ${TEXT[colour(i)]}`}>{pct(o.probability)}</span>
              <span className="font-label text-label-md">{o.buyPriceUsd && Number(o.buyPriceUsd) > 0 ? `${(1 / Number(o.buyPriceUsd)).toFixed(2)}x` : "—"}</span>
            </>
          );
          const cls = "rounded-md bg-light-surface-container dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm flex flex-col gap-0.5 min-w-0";
          return buyable ? (
            <Link key={o.instrument.symbol} href={`/events/${em.event.symbol}?pick=${encodeURIComponent(o.instrument.symbol)}&side=yes`} className={`${cls} press hover:bg-light-primary-container dark:hover:bg-dark-primary-container focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary`}>
              {inner}
            </Link>
          ) : (
            <div key={o.instrument.symbol} className={`${cls} opacity-60`}>{inner}</div>
          );
        })}
      </div>

      {(g.kind === "multi" || Number(g.volumeUsd) > 0) && (
        <div className="flex items-center justify-between font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          <span>{g.kind === "multi" ? "Buy only" : ""}</span>
          {Number(g.volumeUsd) > 0 && <span>Traded {volume(g.volumeUsd)}</span>}
        </div>
      )}
    </article>
  );
}
