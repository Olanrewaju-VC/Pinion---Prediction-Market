"use client";
import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import Link from "next/link";
import { formatContracts, formatNgn } from "@pinion/money";
import { api } from "../../convex/_generated/api";

const link = "min-h-[44px] rounded-md font-label text-label-lg inline-flex items-center justify-center";

function Positions() {
  const orders = useQuery(api.orders.mine);
  const open = (orders ?? []).filter((o) => o.status === "filled").slice(0, 4);
  return (
    <div className="flex flex-col gap-gutter-md">
      <h2 className="font-headline text-headline-sm">Your positions</h2>
      {open.length === 0 ? (
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">None open.</p>
      ) : (
        <ul className="flex flex-col gap-gutter-sm">
          {open.map((o) => (
            <li key={o._id} className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
              <p className="font-label text-label-lg truncate">{o.label}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {o.side.toUpperCase()} · {formatContracts(o.contracts)} · pays {formatNgn(o.maxPayoutKobo / 100, { fixed: true })}
              </p>
            </li>
          ))}
        </ul>
      )}
      <Link href="/portfolio" className={`${link} border border-light-outline-variant dark:border-dark-outline-variant`}>Open portfolio</Link>
    </div>
  );
}

export function HomeRail() {
  return (
    <div className="flex flex-col gap-gutter-lg">
      <Authenticated><Positions /></Authenticated>
      <Unauthenticated>
        <div className="flex flex-col gap-gutter-sm">
          <Link href="/demo" className={`${link} bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary`}>Try the demo</Link>
          <Link href="/faq" className={`${link} border border-light-outline-variant dark:border-dark-outline-variant`}>FAQ</Link>
        </div>
      </Unauthenticated>
      <Link href="/markets" className={`${link} bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary`}>Browse all markets</Link>
    </div>
  );
}
