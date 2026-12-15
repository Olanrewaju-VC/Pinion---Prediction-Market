import Link from "next/link";
import { primaryGroup, type EventMarket } from "@pinion/exchange";
import { leagueLabel, ngnFromUsd, payoutNgn, pct, status, volume } from "@/lib/view";

export function EventCard({ em, wide = false }: { em: EventMarket; wide?: boolean }) {
  const g = primaryGroup(em);
  if (!g) return null;
  const st = status(em.event);
  return (
    <Link
      href={`/events/${em.event.symbol}`}
      className={`${wide ? "" : "shrink-0 w-[320px] sm:w-[340px]"} rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md hover:border-light-primary dark:hover:border-dark-primary`}
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{leagueLabel(em.event)}</span>
        {st.live ? (
          <span role="status" className="px-gutter-sm py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container inline-flex items-center gap-1.5 font-label text-label-md">
            <span className="w-2 h-2 rounded-full bg-light-error dark:bg-dark-error animate-pulse" aria-hidden="true" />
            LIVE
          </span>
        ) : (
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">{st.label}</span>
        )}
      </div>
      <h3 className="font-title text-title-md">{em.event.name}</h3>
      <div className={`grid gap-gutter-sm tabular-nums ${g.outcomes.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {g.outcomes.map((o, i) => (
          <div key={o.instrument.symbol} className="rounded-md bg-light-surface-container dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm flex flex-col gap-0.5 min-w-0">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{o.shortLabel}</span>
            <span className={`font-label text-label-lg ${i % 2 === 0 ? "text-light-primary dark:text-dark-primary" : "text-light-tertiary dark:text-dark-tertiary"}`}>
              {ngnFromUsd(o.buyPriceUsd)} · {pct(o.probability)}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
        <span>{g.kind === "multi" ? "Buy only · " : ""}Pays {payoutNgn()} if right</span>
        <span>Vol {volume(g.volumeUsd)}</span>
      </div>
    </Link>
  );
}
