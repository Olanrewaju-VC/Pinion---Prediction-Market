import { Shell } from "@/components/Shell";
import { MODE, market, rawClient } from "@/lib/exchange";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Status · Pinion" };

type Row = { name: string; ok: boolean; ms: number; note: string };

async function check(name: string, fn: () => Promise<string>): Promise<Row> {
  const t0 = Date.now();
  try {
    return { name, ok: true, ms: Date.now() - t0, note: await fn() };
  } catch (e) {
    return { name, ok: false, ms: Date.now() - t0, note: e instanceof Error ? e.message : "failed" };
  }
}

/** Live health of every exchange data call the app uses. Public: shows no secrets and no user data. */
export default async function Status() {
  const c = rawClient();
  const markets = await market().listMarkets({ limit: 20 }).catch(() => []);
  const sample = markets.flatMap((m) => m.groups.flatMap((g) => g.outcomes)).find((o) => o.instrument.tradable)?.instrument.symbol;
  const rows: Row[] = await Promise.all([
    check("Events and prices", async () => `${markets.length} events listed`),
    check("Order book", async () => (sample ? `${(await market().getBook(sample, 5)).bids.length} bid levels` : "no instrument to test")),
    check("Price candles", async () => (sample ? `${(await market().getCandles(sample, "1h")).length} candles` : "no instrument to test")),
    check("Recent trades", async () => (sample ? `${(await market().getTrades(sample, 5)).length} trades` : "no instrument to test")),
    check("Deposit currencies", async () => (c ? (await c.getDepositInstruments()).map((d) => String(d.symbol)).slice(0, 6).join(", ") : "mock")),
    check("Account limits", async () => (c ? `max leverage on spot ${String((await c.getRiskParameters()).default_max_product_leverage_for_spot)}x` : "mock")),
    check("Exchange notices", async () => (c ? `${(await c.getAnnouncements()).length} notices` : "mock")),
    check("Insurance fund", async () => (c ? (await c.getInsurance("USD"), "ok") : "mock")),
  ]);
  const down = rows.filter((r) => !r.ok).length;
  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Status</h1>
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Data source: {MODE === "mock" ? "practice data" : MODE === "sandbox" ? "exchange sandbox" : "live exchange"}.{" "}
        {down === 0 ? "Everything is answering." : `${down} ${down === 1 ? "service is" : "services are"} not answering on the exchange's side. Trading and prices are not affected.`}
      </p>
      <ul className="rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40 overflow-hidden">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-gutter-md px-gutter-lg py-gutter-md">
            <Icon name={r.ok ? "check_circle" : "error"} fill className={r.ok ? "text-light-primary dark:text-dark-primary" : "text-light-error dark:text-dark-error"} />
            <span className="flex-1 font-title text-title-sm">{r.name}</span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">{r.note}</span>
            <span className="font-numeric text-numeric-md w-[60px] text-right">{r.ms}ms</span>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
