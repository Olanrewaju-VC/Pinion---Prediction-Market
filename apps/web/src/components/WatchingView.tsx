"use client";
import { SignInButton } from "@clerk/nextjs";
import { useConvexAuth, useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import { WatchStar } from "./WatchStar";

type Row = { symbol: string; name: string; sport: string | null; startsAtMs: number; outcomes: Array<{ label: string; chance: number; multiple: number }> };

export function WatchingView() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const mine = useQuery(api.watchlist.mine);
  const [rows, setRows] = useState<Row[] | null>(null);
  const key = (mine ?? []).join(",");

  useEffect(() => {
    if (!mine) return;
    if (mine.length === 0) { setRows([]); return; }
    let live = true;
    const load = () => fetch(`/api/watching?s=${encodeURIComponent(key)}`).then((r) => r.json()).then((j: { events: Row[] }) => live && setRows(j.events)).catch(() => {});
    load();
    const t = setInterval(load, 15_000);
    return () => { live = false; clearInterval(t); };
  }, [key, mine]);

  if (isLoading) return <div className="h-40 rounded-xl bg-light-surface-container dark:bg-dark-surface-container motion-safe:animate-pulse" aria-busy="true" />;
  if (!isAuthenticated)
    return (
      <div className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md items-start">
        <p className="font-body text-body-md">Sign in to keep a list of events you are following.</p>
        <SignInButton mode="modal"><button className="press min-h-[40px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">Sign in</button></SignInButton>
      </div>
    );
  if (rows === null) return <div className="h-40 rounded-xl bg-light-surface-container dark:bg-dark-surface-container motion-safe:animate-pulse" aria-busy="true" />;
  if (rows.length === 0)
    return (
      <div className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md items-start">
        <p className="font-body text-body-md">You are not watching anything yet. Tap the star on an event to follow it here.</p>
        <Link href="/markets" className="font-label text-label-lg text-light-primary dark:text-dark-primary">Browse markets</Link>
      </div>
    );
  return (
    <ul className="grid gap-gutter-md grid-cols-[repeat(auto-fill,minmax(290px,1fr))]">
      {rows.map((r) => (
        <li key={r.symbol} className="relative lift rounded-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
          <WatchStar eventSymbol={r.symbol} className="absolute top-3 right-3 !bg-light-surface-container dark:!bg-dark-surface-container !text-light-on-surface-variant dark:!text-dark-on-surface-variant" />
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{r.sport ?? "Event"} · {new Date(r.startsAtMs).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
          <h3 className="font-headline text-title-lg leading-tight pr-10"><Link href={`/events/${r.symbol}`} className="after:absolute after:inset-0">{r.name}</Link></h3>
          <ul className="flex flex-col gap-gutter-xs">
            {r.outcomes.slice(0, 3).map((o) => (
              <li key={o.label} className="flex justify-between font-body text-body-md"><span className="truncate">{o.label}</span><span className="font-numeric text-numeric-md">{o.chance}% · {o.multiple}x</span></li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
