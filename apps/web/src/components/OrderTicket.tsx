"use client";
import { useMemo, useState } from "react";
import { fxRate, formatContracts, formatNgn, formatPct, quoteBySpend } from "@pinion/money";
import type { TicketGroup } from "@/lib/ticket";
import { Icon } from "./Icon";

type Props = { groups: TicketGroup[]; ngnPerUsd: string; feeUsd: string; minOrderNgn: string; initialSymbol?: string; initialSide?: "yes" | "no" };

export function OrderTicket({ groups, ngnPerUsd, feeUsd, minOrderNgn, initialSymbol, initialSide }: Props) {
  const firstGroup = groups.find((g) => g.outcomes.some((o) => o.symbol === initialSymbol)) ?? groups[0];
  const [groupKey, setGroupKey] = useState(firstGroup?.key);
  const group = groups.find((g) => g.key === groupKey) ?? groups[0];
  const [symbol, setSymbol] = useState(initialSymbol ?? group?.outcomes[0]?.symbol);
  const [side, setSide] = useState<"yes" | "no">(initialSide ?? "yes");
  const [stake, setStake] = useState("1000");

  const outcome = group?.outcomes.find((o) => o.symbol === symbol) ?? group?.outcomes[0];
  const noOffered = !!outcome && outcome.noSymbol !== null;
  const effectiveSide = side === "no" && !noOffered ? "yes" : side;
  const price = effectiveSide === "yes" ? outcome?.yesPriceUsd : outcome?.noPriceUsd;

  const quote = useMemo(
    () => (price ? quoteBySpend({ priceUsd: price, spendNgn: stake || "0", rate: fxRate(ngnPerUsd), feeUsdPerContract: feeUsd, minOrderNgn }) : null),
    [price, stake, ngnPerUsd, feeUsd, minOrderNgn],
  );

  if (!group || !outcome) return null;
  const ngn = (usd: string | null | undefined) => (usd ? formatNgn(Number(usd) * Number(ngnPerUsd)) : "—");
  const buying = effectiveSide === "yes" ? outcome.label : (outcome.noLabel ?? "");

  return (
    <section aria-label="Quick order" className="flex flex-col gap-gutter-lg">
      <h2 className="font-headline text-headline-sm">Order ticket</h2>

      {groups.length > 1 && (
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Market</span>
          <select
            value={group.key}
            onChange={(e) => {
              const g = groups.find((x) => x.key === e.target.value)!;
              setGroupKey(g.key);
              setSymbol(g.outcomes[0]?.symbol);
              setSide("yes");
            }}
            className="min-h-[44px] rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md font-label text-label-lg"
          >
            {groups.map((g) => (
              <option key={g.key} value={g.key}>
                {g.title}
              </option>
            ))}
          </select>
        </label>
      )}

      <div role="radiogroup" aria-label="Outcome" className="flex flex-col gap-gutter-xs">
        {group.outcomes.map((o) => (
          <button
            key={o.symbol}
            type="button"
            role="radio"
            aria-checked={o.symbol === outcome.symbol}
            onClick={() => setSymbol(o.symbol)}
            className={`min-h-[44px] px-gutter-md rounded-md border text-left font-label text-label-lg flex items-center justify-between ${
              o.symbol === outcome.symbol
                ? "border-light-primary dark:border-dark-primary bg-light-primary-container/20 dark:bg-dark-primary-container/40"
                : "border-light-outline-variant dark:border-dark-outline-variant"
            }`}
          >
            <span>{o.label}</span>
            <span className="tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">{ngn(o.yesPriceUsd)}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          aria-pressed={effectiveSide === "yes"}
          onClick={() => setSide("yes")}
          className={`min-h-[52px] rounded-md font-label text-label-lg inline-flex flex-col items-center justify-center ${
            effectiveSide === "yes" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container dark:bg-dark-surface-container"
          }`}
        >
          <span className="inline-flex items-center gap-1"><Icon name="check" size={16} /> YES</span>
          <span className="tabular-nums text-label-md">{ngn(outcome.yesPriceUsd)}</span>
        </button>
        <button
          type="button"
          aria-pressed={effectiveSide === "no"}
          disabled={!noOffered}
          onClick={() => setSide("no")}
          className={`min-h-[52px] rounded-md font-label text-label-lg inline-flex flex-col items-center justify-center disabled:opacity-40 ${
            effectiveSide === "no" ? "bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary" : "bg-light-surface-container dark:bg-dark-surface-container"
          }`}
        >
          <span className="inline-flex items-center gap-1"><Icon name="close" size={16} /> NO</span>
          <span className="tabular-nums text-label-md">{noOffered ? ngn(outcome.noPriceUsd) : "Buy only"}</span>
        </button>
      </div>
      {effectiveSide === "no" && outcome.noLabel && (
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          NO means you back {outcome.noLabel}, at that outcome&apos;s own market price.
        </p>
      )}

      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md">Stake (₦{minOrderNgn} minimum)</span>
        <input
          inputMode="decimal"
          value={stake}
          onChange={(e) => setStake(e.target.value.replace(/[^\d.]/g, ""))}
          className="min-h-[48px] rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md font-numeric text-numeric-md tabular-nums"
        />
      </label>

      {!price ? (
        <p role="status" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">No one is selling this outcome right now.</p>
      ) : quote && !quote.ok ? (
        <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">{quote.errors[0]?.message}</p>
      ) : quote ? (
        <dl className="grid grid-cols-[1fr_auto] gap-y-gutter-sm font-body text-body-md tabular-nums">
          <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Contracts</dt><dd>{formatContracts(quote.contracts)}</dd>
          <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Fee ({formatPct(Number(quote.feePctOfStake) / 100)} of stake)</dt><dd>{formatNgn(quote.feeNgn)}</dd>
          <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Max loss</dt><dd className="text-light-error dark:text-dark-error">{formatNgn(quote.maxLossNgn)}</dd>
          <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Max payout</dt><dd>{formatNgn(quote.maxPayoutNgn)}</dd>
          <dt className="font-label text-label-lg">Profit if right</dt><dd className="font-label text-label-lg text-light-success dark:text-dark-success">{formatNgn(quote.profitIfRightNgn, { sign: true })}</dd>
          {Number(quote.unspentNgn) > 0 && (<><dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Left unspent</dt><dd>{formatNgn(quote.unspentNgn)}</dd></>)}
        </dl>
      ) : null}
      {quote?.warnings.map((w) => (
        <p key={w.code} className="font-body text-body-sm text-light-tertiary dark:text-dark-tertiary inline-flex gap-1"><Icon name="warning" size={16} />{w.message}</p>
      ))}

      <button type="button" disabled className="min-h-[48px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50">
        Review order{buying ? ` · ${buying}` : ""}
      </button>
      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Preview only. Sign-in, deposits and live orders are not connected yet. Prices are live; Naira amounts use an illustrative rate of ₦{ngnPerUsd} per $1.
      </p>
    </section>
  );
}
