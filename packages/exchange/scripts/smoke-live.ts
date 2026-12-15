/**
 * Read-only smoke test against the REAL public API (no key needed).
 *   pnpm smoke:live            -> production public data
 *   MODE=sandbox pnpm smoke:live
 */
import { BASE_URLS, createMarketData, createPublicClient, noLeg, primaryGroup } from "../src";
import { fxRate, formatNgn, quoteBySpend } from "@pinion/money";

const mode = (process.env.MODE as keyof typeof BASE_URLS | undefined) ?? "live-public";
const rate = fxRate(process.env.FX_USD_NGN ?? 1500);
const market = createMarketData(createPublicClient({ baseUrl: BASE_URLS[mode] }));

const t0 = Date.now();
const list = await market.listMarkets({ limit: 40 });
console.log(`[${mode}] ${list.length} upcoming events with a moneyline market in ${Date.now() - t0}ms\n`);

for (const em of list.slice(0, 6)) {
  const g = primaryGroup(em);
  if (!g) continue;
  console.log(`${em.event.name}  (${em.event.sport} / ${em.event.league})  ${new Date(em.event.startsAtMs).toISOString()}  [${g.kind}]`);
  for (const o of g.outcomes) {
    const yes = o.buyPriceUsd;
    const no = noLeg(g, o.instrument.symbol);
    const q = yes ? quoteBySpend({ priceUsd: yes, spendNgn: 100, rate }) : null;
    console.log(
      `   ${o.shortLabel.padEnd(28)} YES ${yes ? formatNgn(Number(yes) * 1500) : "—"}  NO ${no?.buyPriceUsd ? formatNgn(Number(no.buyPriceUsd) * 1500) + ` (buys ${no.shortLabel})` : g.kind === "two-way" ? "—" : "n/a"}` +
        (q?.ok ? `   | ₦100 buys ${q.contracts} contracts` : ""),
    );
  }
}

const first = list.find((m) => primaryGroup(m));
if (first) {
  const sym = primaryGroup(first)!.outcomes[0]!.instrument.symbol;
  const book = await market.getBook(sym, 5);
  console.log(`\nBook for ${sym}\n  bids ${JSON.stringify(book.bids)}\n  asks ${JSON.stringify(book.asks)}`);
  const detail = await market.getEventMarket(first.event.symbol);
  console.log(`\nEvent detail ${first.event.symbol}: ${detail?.groups.length} market groups: ${detail?.groups.map((g) => g.contractType).join(", ")}`);
}
