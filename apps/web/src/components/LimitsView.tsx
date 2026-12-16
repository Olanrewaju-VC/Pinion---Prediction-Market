"use client";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";

const box = "rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md";
const btn = "min-h-[44px] px-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md disabled:opacity-50";
const input = "min-h-[48px] rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md font-numeric tabular-nums w-full";
const until = (ms: number) => (ms > 8e15 ? "permanently" : `until ${new Date(ms).toLocaleDateString("en-NG", { dateStyle: "medium" })}`);

export function LimitsView() {
  const me = useQuery(api.users.me);
  const setLimits = useMutation(api.limits.setLimits);
  const coolOff = useMutation(api.limits.coolOff);
  const exclude = useMutation(api.limits.selfExclude);
  const [deposit, setDeposit] = useState<string | null>(null);
  const [loss, setLoss] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirm, setConfirm] = useState<6 | "forever" | null>(null);
  if (!me) return <p>Loading…</p>;
  const now = Date.now();
  const d = deposit ?? (me.dailyDepositLimitKobo ? String(me.dailyDepositLimitKobo / 100) : "");
  const l = loss ?? (me.weeklyLossLimitKobo ? String(me.weeklyLossLimitKobo / 100) : "");

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className={box} aria-label="Limits">
        <h2 className="font-headline text-headline-sm">Limits</h2>
        <label className="flex flex-col gap-1"><span className="font-label text-label-md">Daily deposit limit (₦)</span>
          <input inputMode="numeric" placeholder="No limit" value={d} onChange={(e) => setDeposit(e.target.value.replace(/\D/g, ""))} className={input} /></label>
        <label className="flex flex-col gap-1"><span className="font-label text-label-md">Weekly loss limit (₦)</span>
          <input inputMode="numeric" placeholder="No limit" value={l} onChange={(e) => setLoss(e.target.value.replace(/\D/g, ""))} className={input} /></label>
        <div className="flex items-center gap-gutter-md">
          <button className={btn} onClick={async () => { await setLimits({ dailyDepositNgn: Number(d || 0), weeklyLossNgn: Number(l || 0) }); setSaved(true); }}>Save limits</button>
          {saved && <span role="status" className="font-label text-label-md text-light-success dark:text-dark-success">Saved</span>}
        </div>
      </section>

      <section className={box} aria-label="Cool-off">
        <h2 className="font-headline text-headline-sm">Take a break</h2>
        {me.cooloffUntil && me.cooloffUntil > now ? (
          <p className="font-body text-body-md">Trading is paused {until(me.cooloffUntil)}.</p>
        ) : (
          <div className="flex gap-gutter-sm flex-wrap">
            {([1, 7, 30] as const).map((days) => <button key={days} className={btn} onClick={() => coolOff({ days })}>{days === 1 ? "24 hours" : `${days} days`}</button>)}
          </div>
        )}
      </section>

      <section className={box} aria-label="Self-exclusion">
        <h2 className="font-headline text-headline-sm">Self-exclusion</h2>
        {me.excludedUntil && me.excludedUntil > now ? (
          <p className="font-body text-body-md">Trading is locked {until(me.excludedUntil)}.</p>
        ) : confirm ? (
          <div className="flex flex-col gap-gutter-sm">
            <p className="font-body text-body-md">Lock trading {confirm === "forever" ? "permanently" : "for 6 months"}? You cannot undo this.</p>
            <div className="flex gap-gutter-sm"><button className={btn} onClick={async () => { await exclude({ months: confirm }); setConfirm(null); }}>Lock trading</button><button className={btn} onClick={() => setConfirm(null)}>Cancel</button></div>
          </div>
        ) : (
          <div className="flex gap-gutter-sm flex-wrap"><button className={btn} onClick={() => setConfirm(6)}>6 months</button><button className={btn} onClick={() => setConfirm("forever")}>Permanently</button></div>
        )}
      </section>
    </div>
  );
}
