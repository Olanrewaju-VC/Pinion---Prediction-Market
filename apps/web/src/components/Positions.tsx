"use client";
import { useAction, useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatContracts, formatNgn } from "@pinion/money";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";

export function useBids(instruments: string[]) {
  const key = [...new Set(instruments)].sort().join(",");
  const [data, setData] = useState<{ rate: number; bids: Record<string, number | null> }>({ rate: 1500, bids: {} });
  useEffect(() => {
    if (!key) return;
    let live = true;
    const load = () =>
      fetch(`/api/bids?i=${encodeURIComponent(key)}`)
        .then((r) => r.json())
        .then((j) => live && setData({ rate: Number(j.rate), bids: j.bids }))
        .catch(() => {});
    load();
    const t = setInterval(load, 10_000);
    return () => { live = false; clearInterval(t); };
  }, [key]);
  return data;
}

const ngn = (kobo: number) => formatNgn(kobo / 100, { fixed: true });

/** One open position: what it is worth right now, what it pays, and a Sell button. */
export function PositionRow({ o, bid, rate }: { o: Doc<"orders">; bid: number | null | undefined; rate: number }) {
  const sell = useAction(api.orders.sell);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const worth = bid ? Math.floor(Number(o.contracts) * bid * rate * 100) : null;
  const cost = o.stakeKobo + o.feeKobo;
  const delta = worth === null ? null : worth - cost;

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-md flex-wrap">
        <div className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          Paid {ngn(cost)} · pays {ngn(o.maxPayoutKobo)} if right
        </div>
        <div className="flex items-center gap-gutter-sm">
          <div className="text-right tabular-nums">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Worth now</p>
            <p className="font-label text-label-lg">
              {worth === null ? "—" : ngn(worth)}
              {delta !== null && <span className={`ml-1 text-label-md ${delta >= 0 ? "text-light-success dark:text-dark-success" : "text-light-error dark:text-dark-error"}`}>{formatNgn(delta / 100, { fixed: true, sign: true })}</span>}
            </p>
          </div>
          <button
            disabled={busy || worth === null}
            onClick={async () => {
              setBusy(true);
              const r = await sell({ orderId: o._id }).catch((e) => ({ ok: false as const, error: String(e.message ?? e) }));
              setNote(r.ok ? `Sold for ${formatNgn(r.proceedsNgn)}` : r.error);
              setBusy(false);
            }}
            className="press min-h-[36px] px-gutter-lg rounded-md bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary font-label text-label-lg disabled:opacity-50"
          >
            {busy ? "Selling…" : "Sell"}
          </button>
        </div>
      </div>
      {note && <p role="status" className="font-label text-label-md">{note}</p>}
    </div>
  );
}

/** The signed-in person's open positions in one event, shown on the event page. */
export function EventPositions({ eventSymbol }: { eventSymbol: string }) {
  const orders = useQuery(api.orders.mine);
  const open = (orders ?? []).filter((o) => o.eventSymbol === eventSymbol && o.status === "filled");
  const { rate, bids } = useBids(open.map((o) => o.instrument));
  if (open.length === 0) return null;
  return (
    <section aria-label="Your position" className="flex flex-col gap-gutter-sm">
      <h2 className="font-headline text-headline-sm">Your position</h2>
      {open.map((o) => (
        <div key={o._id} className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/80 dark:bg-dark-surface-container-low/80 p-gutter-lg flex flex-col gap-gutter-sm">
          <p className="font-title text-title-md">{o.side.toUpperCase()} · {o.label} <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{formatContracts(o.contracts)} contracts</span></p>
          <PositionRow o={o} bid={bids[o.instrument]} rate={rate} />
        </div>
      ))}
      <Link href="/portfolio" className="font-label text-label-md text-light-primary dark:text-dark-primary">All positions</Link>
    </section>
  );
}
