import Link from "next/link";
import { Icon } from "./Icon";
import { primaryGroup, type EventMarket } from "@pinion/exchange";
import { leagueLabel, ngnFromUsd, payoutNgn, pct, status, volume } from "@/lib/view";

// Segment colours follow the design system: cyan for the first side, amber for the second, a quiet slate for a draw.
const SEGMENT = ["bg-light-primary dark:bg-dark-primary", "bg-light-tertiary dark:bg-dark-tertiary", "bg-light-outline dark:bg-dark-outline"];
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
      className={`${wide ? "" : "shrink-0 w-[290px] sm:w-[310px]"} relative rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md transition-colors hover:border-light-primary dark:hover:border-dark-primary focus-within:border-light-primary dark:focus-within:border-dark-primary`}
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

      <h3 className="font-title text-title-md">
        <Link href={`/events/${em.event.symbol}`} className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none">
          {em.event.name}
        </Link>
      </h3>

      {total > 0 && (
        <div className="flex h-1.5 w-full gap-0.5 rounded-full overflow-hidden" role="img" aria-label={`Chances: ${g.outcomes.map((o) => `${o.shortLabel} ${pct(o.probability)}`).join(", ")}`}>
          {g.outcomes.map((o, i) => (
            <span key={o.instrument.symbol} className={SEGMENT[colour(i)]} style={{ flexGrow: Math.max(weights[i] ?? 0, 0.02) }} />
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
              <span className="font-label text-label-md">{ngnFromUsd(o.buyPriceUsd)}</span>
            </>
          );
          const cls = "rounded-md bg-light-surface-container dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm flex flex-col gap-0.5 min-w-0";
          return buyable ? (
            <Link key={o.instrument.symbol} href={`/events/${em.event.symbol}?pick=${encodeURIComponent(o.instrument.symbol)}&side=yes`} className={`${cls} hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-highest focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary`}>
              {inner}
            </Link>
          ) : (
            <div key={o.instrument.symbol} className={`${cls} opacity-60`}>{inner}</div>
          );
        })}
      </div>

      <div className="flex items-center justify-between font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
        <span>{g.kind === "multi" ? "Buy only. " : ""}Each pays {payoutNgn()}</span>
        {Number(g.volumeUsd) > 0 && <span>Traded {volume(g.volumeUsd)}</span>}
      </div>
    </article>
  );
}
