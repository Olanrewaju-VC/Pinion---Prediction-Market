import { D, formatCompactNgn, formatNgn, formatPct } from "@pinion/money";
import { isInPlay, type EventInfo, type Outcome } from "@pinion/exchange";
import { FX } from "./config";

export const ngnFromUsd = (usd: string | null | undefined) => (usd ? formatNgn(new D(usd).times(FX.ngnPerUsd).toDecimalPlaces(0)) : "—");
export const pct = (p: string | null) => (p ? formatPct(p) : "—");
export const volume = (usd: string) => formatCompactNgn(new D(usd).times(FX.ngnPerUsd));
export const payoutNgn = () => formatNgn(FX.ngnPerUsd);

/** Honest status: we only know the scheduled start, not the score or period. */
export function status(e: EventInfo, now = Date.now()): { live: boolean; label: string } {
  if (isInPlay(e, now)) return { live: true, label: "LIVE" };
  const mins = Math.round((e.startsAtMs - now) / 60000);
  if (mins < 60) return { live: false, label: `Starts in ${Math.max(mins, 1)} min` };
  if (mins < 24 * 60) return { live: false, label: `Today ${new Date(e.startsAtMs).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}` };
  return { live: false, label: new Date(e.startsAtMs).toLocaleDateString("en-NG", { day: "numeric", month: "short" }) };
}

export const leagueLabel = (e: EventInfo) =>
  [e.sport, e.league?.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())].filter(Boolean).join(" · ");

export const outcomeKey = (o: Outcome) => o.instrument.symbol;
