import Link from "next/link";
import { notFound } from "next/navigation";
import { primaryGroup } from "@pinion/exchange";
import { Comments } from "@/components/Comments";
import { EventNews, FaceOff } from "@/components/Rich";
import { Suspense } from "react";
import { WatchStar } from "@/components/WatchStar";
import { RecentTrades } from "@/components/RecentTrades";
import { Icon } from "@/components/Icon";
import { LiveRefresh } from "@/components/LiveRefresh";
import { PriceChart } from "@/components/PriceChart";
import { EventPositions } from "@/components/Positions";
import { OrderTicket } from "@/components/OrderTicket";
import { Shell } from "@/components/Shell";
import { FEE_USD, FX, MIN_ORDER_NGN } from "@/lib/config";
import { market } from "@/lib/exchange";
import { groupTitle, toTicketGroup } from "@/lib/ticket";
import { leagueLabel, ngnFromUsd, pct, status, volume } from "@/lib/view";

export const revalidate = 5;

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ symbol: string }>;
  searchParams: Promise<{ pick?: string; side?: string }>;
}) {
  const { symbol } = await params;
  const { pick, side } = await searchParams;
  const eventSymbol = decodeURIComponent(symbol);
  let em: Awaited<ReturnType<ReturnType<typeof market>["getEventMarket"]>>;
  try {
    em = await market().getEventMarket(eventSymbol);
  } catch {
    // The exchange could not be reached. Keep the page up, keep what does not need it, and retry on its own.
    return (
      <Shell>
        <Link href="/markets" className="min-h-[36px] inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary dark:text-dark-primary">
          <Icon name="arrow_back" size={18} /> Markets
        </Link>
        <LiveRefresh everyMs={5000} />
        <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">Live prices are unavailable right now. Retrying…</p>
        <EventPositions eventSymbol={eventSymbol} />
        <Comments eventSymbol={eventSymbol} />
      </Shell>
    );
  }
  if (!em) notFound();

  const st = status(em.event);
  const main = primaryGroup(em);
  const chartOutcomes = (main?.outcomes ?? []).filter((o) => o.buyPriceUsd).slice(0, 3);
  const [candles, trades] = await Promise.all([
    Promise.all(chartOutcomes.map((o) => market().getCandles(o.instrument.symbol, "1h").catch(() => []))),
    Promise.all(chartOutcomes.map((o) => market().getTrades(o.instrument.symbol, 10).then((t) => t.map((x) => ({ ...x, label: o.shortLabel }))).catch(() => []))),
  ]);
  const seed = Object.fromEntries(chartOutcomes.map((o, i) => [o.instrument.symbol, candles[i]!.map((c) => ({ t: c.t, v: Number(c.close) * 100 }))]));
  const tradeRows = trades.flat().sort((a, b) => b.t - a.t);
  const book = main?.outcomes[0] ? await market().getBook(main.outcomes[0].instrument.symbol, 6).catch(() => null) : null;
  const tickets = em.groups.filter((g) => g.tradable).map(toTicketGroup);

  const ticket = (
    <OrderTicket
      eventSymbol={em.event.symbol}
      eventName={em.event.name}
      groups={tickets}
      ngnPerUsd={FX.ngnPerUsd.toString()}
      feeUsd={FEE_USD}
      minOrderNgn={MIN_ORDER_NGN}
      initialSymbol={pick}
      initialSide={side === "no" ? "no" : "yes"}
    />
  );

  return (
    <Shell rail={ticket}>
      <Link href="/markets" className="min-h-[36px] inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary dark:text-dark-primary">
        <Icon name="arrow_back" size={18} /> Markets
      </Link>

      <header className="flex flex-col gap-gutter-sm">
        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {leagueLabel(em.event)} · {st.live ? "LIVE" : st.label}
        </span>
        <div className="flex items-start justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-lg">{em.event.name}</h1>
          <WatchStar eventSymbol={em.event.symbol} className="relative !bg-light-surface-container dark:!bg-dark-surface-container !text-light-on-surface-variant dark:!text-dark-on-surface-variant shrink-0" />
        </div>
        <Suspense fallback={null}><FaceOff em={em} size={84} /></Suspense>
        {em.event.venue && <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{em.event.venue}</p>}
      </header>

      <LiveRefresh />

      {main && main.outcomes.some((o) => o.buyPriceUsd) && (
        <PriceChart seed={seed} outcomes={main.outcomes.filter((o) => o.buyPriceUsd).map((o) => ({ instrument: o.instrument.symbol, label: o.shortLabel, nowPrice: Number(o.buyPriceUsd) }))} />
      )}

      {tickets.length > 0 && <div className="lg:hidden">{ticket}</div>}

      <EventPositions eventSymbol={em.event.symbol} />

      {em.groups.length === 0 ? (
        <p className="font-body text-body-md">No markets are open for this event.</p>
      ) : tickets.length === 0 ? (
        <p role="status" className="rounded-md bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container px-gutter-md py-gutter-sm font-label text-label-md inline-flex items-center gap-gutter-sm self-start"><Icon name="pause_circle" size={18} /> Trading is paused for this event. It resumes when the exchange reopens it.</p>
      ) : null}

      {em.groups.map((g) => (
        <section key={g.key} aria-label={groupTitle(g)} className="flex flex-col gap-gutter-sm">
          <div className="flex items-baseline justify-between">
            <h2 className="font-headline text-headline-sm">{groupTitle(g)}</h2>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">Vol {volume(g.volumeUsd)}</span>
          </div>
          <ul className="flex flex-col gap-gutter-sm">
            {g.outcomes.map((o) => (
              <li key={o.instrument.symbol} className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
                <div className="min-w-0">
                  <p className="font-title text-title-md truncate">{o.label}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {pct(o.probability)} chance{o.buyPriceUsd && Number(o.buyPriceUsd) > 0 ? ` · ${(1 / Number(o.buyPriceUsd)).toFixed(2)}x` : ""}
                  </p>
                </div>
                {o.instrument.tradable && o.buyPriceUsd ? (
                  <Link
                    href={`/events/${em.event.symbol}?pick=${encodeURIComponent(o.instrument.symbol)}&side=yes`}
                    className="min-h-[36px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg inline-flex items-center gap-1 shrink-0"
                  >
                    <Icon name="check" size={16} /> Buy YES
                  </Link>
                ) : (
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">No price</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {book && (book.bids.length > 0 || book.asks.length > 0) && main?.outcomes[0] && (
        <section aria-label="Order book" className="flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-sm">Order book · {main.outcomes[0].label}</h2>
          <div className="grid grid-cols-2 gap-gutter-md font-body text-body-sm tabular-nums">
            {([["Buyers (bids)", book.bids], ["Sellers (asks)", book.asks]] as const).map(([title, rows]) => (
              <div key={title} className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{title}</span>
                {rows.length === 0 && <span>—</span>}
                {rows.map((r) => (
                  <div key={r.price} className="flex justify-between"><span>{ngnFromUsd(r.price)}</span><span>{Number(r.quantity).toLocaleString("en-NG")}</span></div>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <RecentTrades rows={tradeRows} />

      <Suspense fallback={null}>
        <EventNews em={em} />
      </Suspense>

      <Comments eventSymbol={em.event.symbol} />
    </Shell>
  );
}
