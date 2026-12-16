"use client";
import { fxRate, formatContracts, formatNgn, quoteBySpend } from "@pinion/money";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "./Icon";

type Outcome = { instrument: string; label: string; priceUsd: string; chance: number };
type Ev = { symbol: string; name: string; league: string; startsAtMs: number; outcomes: Outcome[] };
type Trade = { id: string; eventName: string; label: string; contracts: string; paid: number; payout: number; result?: "won" | "lost" };

const START = 10000;
const KEY = "pinion-practice-v1";
const box = "rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md";

/** Practice runs only in this browser: no account, no database, no money. Prices are the live ones. */
export function PracticeLedger({ events, ngnPerUsd, feeUsd, minOrderNgn }: { events: Ev[]; ngnPerUsd: string; feeUsd: string; minOrderNgn: string }) {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [pick, setPick] = useState<{ ev: Ev; o: Outcome } | null>(null);
  const [stake, setStake] = useState("500");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    try { setTrades(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { /* start fresh */ }
  }, []);
  const save = (t: Trade[]) => { setTrades(t); localStorage.setItem(KEY, JSON.stringify(t)); };

  const rate = useMemo(() => fxRate(ngnPerUsd), [ngnPerUsd]);
  const spent = trades.reduce((s, t) => s + t.paid, 0);
  const won = trades.reduce((s, t) => s + (t.result === "won" ? t.payout : 0), 0);
  const cash = START - spent + won;

  const quote = pick
    ? quoteBySpend({ priceUsd: pick.o.priceUsd, spendNgn: stake || "0", rate, feeUsdPerContract: feeUsd, minOrderNgn })
    : null;

  function buy() {
    if (!pick || !quote?.ok) return;
    const total = Number(quote.totalNgn);
    if (total > cash) return setMsg("Not enough practice cash.");
    save([{ id: crypto.randomUUID(), eventName: pick.ev.name, label: pick.o.label, contracts: quote.contracts, paid: total, payout: Number(quote.maxPayoutNgn) }, ...trades]);
    setMsg(`Bought ${formatContracts(quote.contracts)} contracts for ${formatNgn(quote.totalNgn)}.`);
    setPick(null);
  }
  const settle = (id: string, r: "won" | "lost") => save(trades.map((t) => (t.id === id ? { ...t, result: r } : t)));

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className={box} aria-label="Practice cash">
        <div className="flex items-center justify-between gap-gutter-md flex-wrap">
          <div>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Practice cash</p>
            <p className="font-numeric text-numeric-lg tabular-nums">{formatNgn(String(cash), { fixed: true })}</p>
          </div>
          <button onClick={() => save([])} className="min-h-[44px] px-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">Start over</button>
        </div>
      </section>

      {msg && <p role="status" className="font-label text-label-lg text-light-success dark:text-dark-success">{msg}</p>}

      {pick && quote && (
        <section className={box} aria-label="Practice order">
          <p className="font-title text-title-md">{pick.ev.name}</p>
          <p className="font-body text-body-md">Buy YES · {pick.o.label}</p>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Stake (₦)</span>
            <input inputMode="numeric" value={stake} onChange={(e) => setStake(e.target.value.replace(/[^0-9]/g, ""))} className="min-h-[48px] rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md font-numeric tabular-nums" />
          </label>
          {quote.ok ? (
            <dl className="grid grid-cols-2 gap-x-gutter-md gap-y-1 font-body text-body-md tabular-nums">
              <dt>Contracts</dt><dd className="text-right">{formatContracts(quote.contracts)}</dd>
              <dt>Fee</dt><dd className="text-right">{formatNgn(quote.feeNgn)}</dd>
              <dt>You pay</dt><dd className="text-right font-label">{formatNgn(quote.totalNgn)}</dd>
              <dt>Pays if right</dt><dd className="text-right">{formatNgn(quote.maxPayoutNgn)}</dd>
            </dl>
          ) : (
            <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">{quote.errors[0]?.message}</p>
          )}
          <div className="flex gap-gutter-sm">
            <button onClick={buy} disabled={!quote.ok} className="min-h-[48px] flex-1 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50">Buy</button>
            <button onClick={() => setPick(null)} className="min-h-[48px] px-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg">Cancel</button>
          </div>
        </section>
      )}

      {trades.length > 0 && (
        <section className="flex flex-col gap-gutter-sm" aria-label="Practice positions">
          <h2 className="font-headline text-headline-sm">Your practice trades</h2>
          {trades.map((t) => (
            <div key={t.id} className={box}>
              <p className="font-title text-title-md">{t.eventName}</p>
              <p className="font-body text-body-md">{t.label} · {formatContracts(t.contracts)} contracts · paid {formatNgn(String(t.paid))}</p>
              {t.result ? (
                <p className={`font-label text-label-md ${t.result === "won" ? "text-light-success dark:text-dark-success" : "text-light-error dark:text-dark-error"}`}>
                  {t.result === "won" ? `Won ${formatNgn(String(t.payout))}` : "Lost"}
                </p>
              ) : (
                <div className="flex gap-gutter-sm items-center flex-wrap">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">End the event as</span>
                  <button onClick={() => settle(t.id, "won")} className="min-h-[44px] px-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">A win</button>
                  <button onClick={() => settle(t.id, "lost")} className="min-h-[44px] px-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">A loss</button>
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-gutter-sm" aria-label="Events">
        <h2 className="font-headline text-headline-sm">Pick an event</h2>
        {events.map((ev) => (
          <div key={ev.symbol} className={box}>
            <div>
              <p className="font-title text-title-md">{ev.name}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{ev.league.replace(/_/g, " ")}</p>
            </div>
            <div className="flex gap-gutter-sm flex-wrap">
              {ev.outcomes.map((o) => (
                <button key={o.instrument} onClick={() => { setMsg(null); setPick({ ev, o }); }} className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-md inline-flex items-center gap-1 tabular-nums">
                  <Icon name="check" size={14} /> {o.label} · {formatNgn(String(Number(o.priceUsd) * Number(ngnPerUsd)), { fixed: true })}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
