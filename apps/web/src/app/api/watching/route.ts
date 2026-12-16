import { NextResponse } from "next/server";
import { primaryGroup } from "@pinion/exchange";
import { market } from "@/lib/exchange";

export const dynamic = "force-dynamic";
const SYMBOL = /^[A-Z0-9][A-Z0-9.\-]{2,60}$/;

/** Current odds for a few event symbols. Public data only; the list of symbols comes from the browser. */
export async function GET(req: Request) {
  const symbols = (new URL(req.url).searchParams.get("s") ?? "").split(",").filter((s) => SYMBOL.test(s)).slice(0, 30);
  const rows = await Promise.all(
    symbols.map(async (s) => {
      try {
        const em = await market().getEventMarket(s);
        const g = em && primaryGroup(em);
        if (!em || !g) return null;
        return {
          symbol: em.event.symbol,
          name: em.event.name,
          sport: em.event.sport ?? null,
          startsAtMs: em.event.startsAtMs,
          outcomes: g.outcomes.filter((o) => o.instrument.tradable && o.buyPriceUsd).map((o) => ({ label: o.shortLabel, chance: Math.round(Number(o.probability) * 100), multiple: Number((1 / Number(o.buyPriceUsd)).toFixed(2)) })),
        };
      } catch {
        return null;
      }
    }),
  );
  return NextResponse.json({ events: rows.filter(Boolean) }, { headers: { "cache-control": "no-store" } });
}
