"use client";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { formatNgn } from "@pinion/money";
import { api } from "../../convex/_generated/api";
import { tierLimit } from "@/lib/tiers";
import { Icon } from "./Icon";

const KIND_LABEL: Record<string, string> = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  order_hold: "Order reserved",
  order_release: "Order released",
  order_fill: "Order filled",
  fee: "Fee",
  settlement: "Settlement",
  adjustment: "Adjustment",
};
const AMOUNTS = [1000, 5000, 10000, 25000];
const box = "rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md";

export function WalletView() {
  const me = useQuery(api.users.me);
  const wallet = useQuery(api.ledger.myWallet);
  const entries = useQuery(api.ledger.myEntries);
  const [tab, setTab] = useState<"deposit" | "withdraw">("deposit");
  const [amount, setAmount] = useState("5000");
  const testMode = useQuery(api.testMode.status);
  const topUp = useMutation(api.testMode.topUp);
  const [topping, setTopping] = useState(false);

  if (me === undefined || wallet === undefined) return <p>Loading…</p>;
  if (!me || !wallet) return <p className="font-body text-body-md">Setting up your wallet…</p>;

  const tier = Math.max(1, me.kycTier);
  const ngn = (kobo: number) => formatNgn(kobo / 100, { fixed: true });
  const verified = me.kycStatus === "approved";

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className={box} aria-label="Balance">
        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Available cash (₦)</span>
        <div className="flex items-baseline gap-gutter-md flex-wrap">
          <span className="font-numeric text-numeric-lg tabular-nums">{ngn(wallet.availableKobo)}</span>
          <span className="px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center gap-1">
            <Icon name={verified ? "verified_user" : "shield"} size={14} /> Tier {tier}
          </span>
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          In open orders: {ngn(wallet.heldKobo)} · Daily limit: ₦{tierLimit(tier).toLocaleString("en-NG")}
        </p>
        {!verified && (
          <Link href="/account/kyc" className="font-label text-label-md text-light-primary dark:text-dark-primary inline-flex items-center gap-1">
            Verify your identity to raise limits <Icon name="arrow_forward" size={16} />
          </Link>
        )}
      </section>

      {testMode?.enabled && (
        <section className={box} aria-label="Test funds">
          <h2 className="font-headline text-headline-sm">Test funds</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Test mode is on. Add play money to try orders. It is not real money and cannot be withdrawn.</p>
          <div className="flex gap-gutter-sm flex-wrap">
            {[10000, 50000, 200000].map((a) => (
              <button key={a} disabled={topping} onClick={async () => { setTopping(true); try { await topUp({ amountNgn: a }); } finally { setTopping(false); } }} className="min-h-[44px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50 tabular-nums">
                + ₦{a.toLocaleString("en-NG")}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className={box} aria-label="Deposit or withdraw">
        <div role="tablist" className="grid grid-cols-2 gap-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container p-1">
          {(["deposit", "withdraw"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-[44px] rounded-md font-label text-label-lg capitalize ${tab === t ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : ""}`}>
              {t}
            </button>
          ))}
        </div>

        {tab === "deposit" && (
          <>
            <div className="flex flex-col gap-gutter-xs">
              {[{ n: "Paystack", d: "Card, Bank Transfer, USSD" }, { n: "OPay", d: "Instant OPay Wallet" }].map((m, i) => (
                <div key={m.n} className="min-h-[56px] px-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between opacity-60">
                  <div><p className="font-label text-label-lg">{m.n}</p><p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{m.d}</p></div>
                  <Icon name={i === 0 ? "check_circle" : "radio_button_unchecked"} />
                </div>
              ))}
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Deposit amount (₦)</span>
              <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} className="min-h-[48px] rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md font-numeric text-numeric-md tabular-nums" />
            </label>
            <div className="flex gap-gutter-sm flex-wrap">
              {AMOUNTS.map((a) => (
                <button key={a} onClick={() => setAmount(String(a))} className="min-h-[44px] px-gutter-md rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md tabular-nums">₦{a.toLocaleString("en-NG")}</button>
              ))}
            </div>
          </>
        )}

        {tab === "withdraw" && (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Withdrawals settle to a bank account that matches your verified BVN or NIN name. Link a bank account after verification.
          </p>
        )}

        <button disabled className="min-h-[48px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50">
          {tab === "deposit" ? `Deposit ₦${Number(amount || 0).toLocaleString("en-NG")}` : "Withdraw"}
        </button>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Payments are not connected yet. Deposits and withdrawals switch on once Paystack and OPay are approved for Pinion.
        </p>
      </section>

      <section className={box} aria-label="Recent transactions">
        <h2 className="font-headline text-headline-sm">Recent transactions</h2>
        {entries === undefined ? (
          <p>Loading…</p>
        ) : entries.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">No transactions yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {entries.map((e) => (
              <li key={e._id} className="py-gutter-md flex items-center justify-between gap-gutter-md">
                <div className="min-w-0">
                  <p className="font-label text-label-lg">{KIND_LABEL[e.kind] ?? e.kind}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{new Date(e.createdAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                <span className={`font-label text-label-lg tabular-nums ${e.amountKobo >= 0 ? "text-light-success dark:text-dark-success" : ""}`}>
                  {formatNgn(e.amountKobo / 100, { fixed: true, sign: true })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
