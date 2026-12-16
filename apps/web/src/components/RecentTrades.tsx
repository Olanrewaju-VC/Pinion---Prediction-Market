import type { Trade } from "@pinion/exchange";

const ago = (ms: number) => {
  const m = Math.max(1, Math.round((Date.now() - ms) / 60_000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};

/** Executed trades on this event, newest first. Prices are shown as a chance, like everywhere else. */
export function RecentTrades({ rows }: { rows: Array<Trade & { label: string }> }) {
  return (
    <section aria-labelledby="trades" className="flex flex-col gap-gutter-sm">
      <h2 id="trades" className="font-headline text-headline-sm">Recent trades</h2>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          No trades yet. The first one will show here.
        </p>
      ) : (
        <ul className="rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40 overflow-hidden">
          {rows.slice(0, 10).map((r, i) => (
            <li key={`${r.t}-${i}`} className="flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-sm font-body text-body-md">
              <span className="truncate">{r.label}</span>
              <span className="font-numeric text-numeric-md">{Math.round(Number(r.price) * 100)}%</span>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant w-[90px] text-right">{Math.round(Number(r.quantity))} contracts</span>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant w-[70px] text-right">{ago(r.t)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
