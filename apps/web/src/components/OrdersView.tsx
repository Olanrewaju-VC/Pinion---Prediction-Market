"use client";
import { useAction, useQuery } from "convex/react";
import { useState } from "react";
import Link from "next/link";
import { formatContracts, formatNgn } from "@pinion/money";
import { api } from "../../convex/_generated/api";
import { Icon } from "./Icon";

const box = "rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm";
const ngn = (kobo: number) => formatNgn(kobo / 100, { fixed: true });

export function PortfolioView() {
  const orders = useQuery(api.orders.mine);
  const wallet = useQuery(api.ledger.myWallet);
  const testMode = useQuery(api.testMode.status);
  const sell = useAction(api.orders.sell);
  const [note, setNote] = useState<string | null>(null);
  if (orders === undefined) return <p>Loading…</p>;
  const open = orders.filter((o) => o.status === "filled");
  const invested = open.reduce((s, o) => s + o.stakeKobo + o.feeKobo, 0);
  const potential = open.reduce((s, o) => s + o.maxPayoutKobo, 0);
  const realised = orders
    .filter((o) => o.status !== "filled")
    .reduce((s, o) => s + (o.status === "won" ? o.maxPayoutKobo : o.status === "sold" ? (o.soldKobo ?? 0) : 0) - o.stakeKobo - o.feeKobo, 0);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className={box} aria-label="Summary">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md tabular-nums">
          <div><p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Cash</p><p className="font-numeric text-numeric-md">{wallet ? ngn(wallet.availableKobo) : "—"}</p></div>
          <div><p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Invested</p><p className="font-numeric text-numeric-md">{ngn(invested)}</p></div>
          <div><p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Pays if right</p><p className="font-numeric text-numeric-md">{ngn(potential)}</p></div>
          <div>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Settled profit</p>
            <p className={`font-numeric text-numeric-md ${realised > 0 ? "text-light-success dark:text-dark-success" : realised < 0 ? "text-light-error dark:text-dark-error" : ""}`}>
              {formatNgn(realised / 100, { fixed: true, sign: true })}
            </p>
          </div>
        </div>
      </section>
      <section className="flex flex-col gap-gutter-sm" aria-label="Positions">
        {note && <p role="status" className="font-label text-label-md">{note}</p>}
        <h2 className="font-headline text-headline-sm">Positions</h2>
        {orders.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">No positions yet. <Link href="/markets" className="underline">Find a market</Link>.</p>
        ) : (
          orders.map((o) => (
            <div key={o._id} className={box}>
              <div className="flex items-center justify-between gap-gutter-md">
                <p className="font-title text-title-md truncate">{o.eventName}</p>
                <span className={`px-gutter-sm py-0.5 rounded-full font-label text-label-md inline-flex items-center gap-1 ${o.side === "yes" ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container" : "bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container"}`}>
                  <Icon name={o.side === "yes" ? "check" : "close"} size={14} /> {o.side.toUpperCase()}
                </span>
              </div>
              <p className="font-body text-body-md">{o.label}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {formatContracts(o.contracts)} contracts · paid {ngn(o.stakeKobo + o.feeKobo)} · pays {ngn(o.maxPayoutKobo)} if right
              </p>
              {o.status === "filled" && (
                <div className="flex gap-gutter-sm items-center flex-wrap">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Result {o.settleAt ? `about ${new Date(o.settleAt).toLocaleTimeString("en-NG", { timeStyle: "short" })}` : "soon"}</span>
                  <button onClick={async () => { const r = await sell({ orderId: o._id }); setNote(r.ok ? `Sold for ${formatNgn(r.proceedsNgn)}` : r.error); }} className="min-h-[36px] px-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">Sell now</button>
                </div>
              )}
              {o.status !== "filled" && (
                <p className={`font-label text-label-md tabular-nums ${o.status === "lost" ? "text-light-error dark:text-dark-error" : "text-light-success dark:text-dark-success"}`}>
                  {o.status === "won"
                    ? `Won. Paid out ${ngn(o.maxPayoutKobo)}, profit ${formatNgn((o.maxPayoutKobo - o.stakeKobo - o.feeKobo) / 100, { fixed: true, sign: true })}`
                    : o.status === "sold"
                      ? `Sold for ${ngn(o.soldKobo ?? 0)}`
                      : `Lost ${ngn(o.stakeKobo + o.feeKobo)}`}
                </p>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}

const KIND: Record<string, string> = { deposit: "Deposit", withdrawal: "Withdrawal", order_fill: "Order filled", fee: "Fee", order_hold: "Order reserved", order_release: "Order released", settlement: "Settlement", adjustment: "Adjustment" };

export function ActivityView() {
  const entries = useQuery(api.ledger.myEntries);
  if (entries === undefined) return <p>Loading…</p>;
  if (entries.length === 0) return <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Nothing yet.</p>;
  return (
    <ul className={`${box} divide-y divide-light-outline-variant dark:divide-dark-outline-variant`}>
      {entries.map((e) => (
        <li key={e._id} className="py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="min-w-0">
            <p className="font-label text-label-lg">{KIND[e.kind] ?? e.kind}{e.note ? ` · ${e.note}` : ""}</p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{new Date(e.createdAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</p>
          </div>
          <span className={`font-label text-label-lg tabular-nums ${e.amountKobo >= 0 ? "text-light-success dark:text-dark-success" : ""}`}>{formatNgn(e.amountKobo / 100, { fixed: true, sign: true })}</span>
        </li>
      ))}
    </ul>
  );
}
