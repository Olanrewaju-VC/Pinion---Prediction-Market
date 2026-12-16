"use client";
import { useQuery } from "convex/react";
import Link from "next/link";
import { api } from "../../convex/_generated/api";
import { TIERS } from "@/lib/tiers";
import { Icon } from "./Icon";

const STATUS: Record<string, string> = { none: "Not started", pending: "Pending review", approved: "Approved", rejected: "Rejected" };
const box = "rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md";

export function KycView() {
  const me = useQuery(api.users.me);
  if (me === undefined) return <p>Loading…</p>;
  if (!me) return <p className="font-body text-body-md">Setting up your profile…</p>;
  const tier = Math.max(1, me.kycTier);

  const steps = [
    { icon: "check_circle", title: "1. Personal details", note: me.name ?? me.email ?? "From your account", done: true },
    { icon: "pin", title: "2. BVN or NIN", note: "Required for Tier 2", done: false },
    { icon: "face", title: "3. Selfie with liveness check", note: "Quick camera check in good light", done: false },
    { icon: "badge", title: "4. ID & proof of address", note: "Optional · Unlocks Tier 3", done: false },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className={box}>
        <p className="font-label text-label-md rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container px-gutter-md py-gutter-sm">Test mode: verification is skipped. You can browse, fund a test wallet and place simulated orders without it.</p>
        <div className="flex items-center gap-gutter-sm">
          <Icon name="pending" className="text-light-primary dark:text-dark-primary" />
          <h2 className="font-headline text-headline-sm">{STATUS[me.kycStatus]}</h2>
        </div>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Complete your BVN or NIN and a liveness selfie to unlock Tier 2 limits.</p>
      </section>

      <section className={box} aria-label="Verification tiers">
        <h2 className="font-headline text-headline-sm">Verification tiers & limits</h2>
        <ul className="flex flex-col gap-gutter-sm">
          {TIERS.map((t) => (
            <li key={t.tier} className={`px-gutter-md py-gutter-sm rounded-md border flex items-center justify-between ${t.tier === tier ? "border-light-primary dark:border-dark-primary" : "border-light-outline-variant dark:border-dark-outline-variant"}`}>
              <div>
                <p className="font-label text-label-lg">Tier {t.tier}{t.tier === tier ? " · Active" : t.tier === tier + 1 ? " · Next" : ""}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{t.label}</p>
              </div>
              <span className="font-label text-label-md tabular-nums">₦{t.limitNgn.toLocaleString("en-NG")} / day</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={box} aria-label="Verification steps">
        <h2 className="font-headline text-headline-sm">Verification steps</h2>
        <ul className="flex flex-col gap-gutter-md">
          {steps.map((s) => (
            <li key={s.title} className="flex items-center gap-gutter-md">
              <Icon name={s.icon} className={s.done ? "text-light-success dark:text-dark-success" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"} />
              <div className="flex-1 min-w-0"><p className="font-label text-label-lg">{s.title}</p><p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{s.note}</p></div>
              <span className="font-label text-label-md">{s.done ? "Done" : "Soon"}</span>
            </li>
          ))}
        </ul>
        <button disabled className="min-h-[48px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50">Submit & continue to Pinion</button>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Identity checks run through Dojah. They are not connected yet, so these steps are not active.</p>
      </section>
    </div>
  );
}
