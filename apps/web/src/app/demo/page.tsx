import { PracticeLedger } from "@/components/PracticeLedger";
import { Shell } from "@/components/Shell";
import { FEE_USD, FX, MIN_ORDER_NGN } from "@/lib/config";
import { listMarketsSafe } from "@/lib/exchange";
import { primaryGroup } from "@pinion/exchange";

export const dynamic = "force-dynamic";

export default async function Demo() {
  const { markets, error } = await listMarketsSafe({ limit: 40 });
  const picks = markets.filter((m) => primaryGroup(m)?.outcomes.some((o) => o.buyPriceUsd)).slice(0, 12);
  const events = picks.map((m) => {
    const g = primaryGroup(m)!;
    return {
      symbol: m.event.symbol,
      name: m.event.name,
      league: m.event.league ?? "",
      startsAtMs: m.event.startsAtMs,
      outcomes: g.outcomes
        .filter((o) => o.buyPriceUsd)
        .map((o) => ({ instrument: o.instrument.symbol, label: o.label, priceUsd: o.buyPriceUsd as string, chance: Number(o.probability) })),
    };
  });

  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Practice</h1>
      {error && <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">Live prices are unavailable. Reload in a moment.</p>}
      <PracticeLedger events={events} ngnPerUsd={String(FX.ngnPerUsd)} feeUsd={FEE_USD} minOrderNgn={MIN_ORDER_NGN} />
    </Shell>
  );
}
