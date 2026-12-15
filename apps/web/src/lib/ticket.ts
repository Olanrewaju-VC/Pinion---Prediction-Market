import { noLeg, type MarketGroup } from "@pinion/exchange";

/** Plain, serialisable data the client-side order ticket needs. */
export type TicketOutcome = {
  symbol: string;
  label: string;
  yesPriceUsd: string | null;
  /** null when NO is not offered (3+ outcome markets) or has no liquidity */
  noPriceUsd: string | null;
  noSymbol: string | null;
  noLabel: string | null;
  tradable: boolean;
};
export type TicketGroup = { key: string; title: string; kind: MarketGroup["kind"]; outcomes: TicketOutcome[] };

export function groupTitle(g: MarketGroup) {
  return g.period && !/^full/i.test(g.period) ? `${g.contractType} · ${g.period}` : g.contractType;
}

export function toTicketGroup(g: MarketGroup): TicketGroup {
  return {
    key: g.key,
    title: groupTitle(g),
    kind: g.kind,
    outcomes: g.outcomes.map((o) => {
      const no = noLeg(g, o.instrument.symbol);
      return {
        symbol: o.instrument.symbol,
        label: o.shortLabel,
        yesPriceUsd: o.buyPriceUsd,
        noPriceUsd: no?.buyPriceUsd ?? null,
        noSymbol: no?.instrument.symbol ?? null,
        noLabel: no?.shortLabel ?? null,
        tradable: o.instrument.tradable,
      };
    }),
  };
}
