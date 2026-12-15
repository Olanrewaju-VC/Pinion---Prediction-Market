import { describe, expect, it } from "vitest";
import {
  createMarketData,
  createMockPublicClient,
  isInPlay,
  noLeg,
  primaryGroup,
  type PublicClient,
  type RawInstrument,
} from "./index";

const NOW = Date.parse("2026-12-15T12:00:00Z");
const client = createMockPublicClient({ now: () => NOW });
const market = createMarketData(client);

describe("listMarkets", () => {
  it("returns events sorted by start time and drops long-finished ones", async () => {
    const list = await market.listMarkets({ now: NOW });
    const starts = list.map((m) => m.event.startsAtMs);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
    expect(list.length).toBe(4);
    const old = await market.listMarkets({ now: NOW + 10 * 3600_000, includeStartedWithinMs: 1000 });
    expect(old.find((m) => m.event.symbol === "TTEN-00067-261215-M")).toBeUndefined();
  });

  it("filters by sport", async () => {
    const list = await market.listMarkets({ now: NOW, sport: "Football" });
    expect(list.map((m) => m.event.symbol).sort()).toEqual(["FIFA-00001-260629-M", "FIFA-00001-260714-M"]);
  });

  it("flags in-play events", async () => {
    const list = await market.listMarkets({ now: NOW });
    const baron = list.find((m) => m.event.symbol === "TTEN-00067-261215-M")!;
    const dawid = list.find((m) => m.event.symbol === "TTEN-00068-261215-M")!;
    expect(isInPlay(baron.event, NOW)).toBe(true);
    expect(isInPlay(dawid.event, NOW)).toBe(false);
  });
});

describe("YES / NO mapping (PRD 6.2.1)", () => {
  it("two-way: NO on an outcome is the OTHER outcome at its own ask, not 1 - YES", async () => {
    const list = await market.listMarkets({ now: NOW });
    const em = list.find((m) => m.event.symbol === "TTEN-00068-261215-M")!;
    const g = primaryGroup(em)!;
    expect(g.kind).toBe("two-way");
    const dawid = g.outcomes.find((o) => o.shortLabel === "Dawid Kotwica")!;
    expect(dawid.buyPriceUsd).toBe("0.52"); // YES
    const no = noLeg(g, dawid.instrument.symbol)!;
    expect(no.shortLabel).toBe("Wojciech Iwasyszyn");
    expect(no.buyPriceUsd).toBe("0.49"); // NO is a real price of the other instrument
    expect(no.instrument.symbol).not.toBe(dawid.instrument.symbol);
  });

  it("three-way: NO is not offered", async () => {
    const list = await market.listMarkets({ now: NOW });
    const em = list.find((m) => m.event.symbol === "FIFA-00001-260629-M")!;
    const g = primaryGroup(em)!;
    expect(g.kind).toBe("multi");
    expect(g.outcomes.map((o) => o.shortLabel)).toEqual(["Japan", "Draw", "Brazil"]);
    for (const o of g.outcomes) expect(noLeg(g, o.instrument.symbol)).toBeNull();
  });

  it("probability falls back to last trade, then mid, when there is no ask", async () => {
    const noAsk: PublicClient = {
      ...client,
      getTickers: async (names) =>
        (await client.getTickers(names)).map((t) => ({ ...t, k: null, a: "0.40" })),
    };
    const em = (await createMarketData(noAsk).listMarkets({ now: NOW }))[0]!;
    const o = primaryGroup(em)!.outcomes[0]!;
    expect(o.buyPriceUsd).toBeNull();
    expect(o.probability).toBe("0.4000");
  });
});

describe("combos and detail", () => {
  it("never shows combo (parlay) instruments", async () => {
    const combo: RawInstrument = {
      symbol: "NX.F.OPT.COMBOS-20261215.O.1.74513629",
      inst_type: "BINARY_OPTION",
      display_name: "combo",
      tradable: true,
      expiry_timestamp_ms: NOW,
      underlying_symbol: "TTEN-00068-261215-M",
      netting_group_id: "999",
      event_details: { metaData: { FEED_TYPE: "COMBOS" } },
    };
    const withCombo: PublicClient = {
      ...client,
      getInstruments: async (p) => {
        const r = await client.getInstruments(p);
        return { data: [...r.data, combo] };
      },
    };
    const em = (await createMarketData(withCombo).listMarkets({ now: NOW })).find(
      (m) => m.event.symbol === "TTEN-00068-261215-M",
    )!;
    expect(em.groups.flatMap((g) => g.outcomes).some((o) => o.instrument.isCombo)).toBe(false);
  });

  it("builds an event page from instruments alone", async () => {
    const em = await market.getEventMarket("FIFA-00001-260714-M");
    expect(em?.event.name).toBe("Spain @ France");
    expect(em?.event.venue).toBe("AT&T Stadium");
    expect(await market.getEventMarket("DOES-NOT-EXIST")).toBeNull();
  });

  it("returns an order book with bids below asks", async () => {
    const em = await market.getEventMarket("TTEN-00068-261215-M");
    const sym = primaryGroup(em!)!.outcomes[0]!.instrument.symbol;
    const book = await market.getBook(sym, 5);
    expect(book.bids.length).toBeGreaterThan(0);
    expect(Number(book.bids[0]!.price)).toBeLessThan(Number(book.asks[0]!.price));
  });
});

describe("real-API data shapes", () => {
  const raw = (over: Partial<RawInstrument> & { meta?: Record<string, string> }): RawInstrument => ({
    symbol: over.symbol ?? "S",
    inst_type: "BINARY_OPTION",
    display_name: "d",
    tradable: true,
    expiry_timestamp_ms: NOW,
    underlying_symbol: "EV-1",
    ...over,
    event_details: { metaData: { NAME: "A @ B", EVENT_DATE: new Date(NOW + 3600_000).toISOString(), ...over.meta } },
  });

  it("production shape: groups by PREDICT_MARKET_ID and orders Away, Draw, Home", async () => {
    const mk = (sym: string, type: string, label: string, market = "M1", ct = "Moneyline (3-Way)", period = "Full-Game") =>
      raw({ symbol: sym, meta: { ALPHA_STRIKE: label, PREDICT_OUTCOME_TYPE: type, PREDICT_MARKET_ID: market, PREDICT_CONTRACT_TYPE: ct, PREDICT_PERIOD_TYPE: period } });
    const c: PublicClient = {
      ...client,
      getEvents: async () => ({
        data: [{ symbol: "EV-1", name: "A @ B", event_date: (NOW + 3600_000) * 1e6, event_end_date: null, last_updated_time: 0, event_details: { metaData: {} } }],
      }),
      getInstruments: async () => ({
        data: [
          mk("h", "Home", "B to win"),
          mk("d", "Draw", "Draw to win"),
          mk("a", "Away", "A to win"),
          // 1st-half market of the same event: must not appear in the list view
          mk("h1", "Home", "B to win", "M2", "Moneyline (3-Way)", "1st Half"),
          mk("a1", "Away", "A to win", "M2", "Moneyline (3-Way)", "1st Half"),
        ],
      }),
      getTickers: async () => [],
    };
    const list = await createMarketData(c).listMarkets({ now: NOW });
    expect(list).toHaveLength(1);
    const g = primaryGroup(list[0]!)!;
    expect(g.kind).toBe("multi");
    expect(g.outcomes.map((o) => o.shortLabel)).toEqual(["A", "Draw", "B"]);
    expect(list[0]!.groups).toHaveLength(1); // half markets excluded from the list
    for (const o of g.outcomes) expect(noLeg(g, o.instrument.symbol)).toBeNull();
  });

  it("sandbox shape: groups by netting_group_id and outcome_slot when there is no market id", async () => {
    const c: PublicClient = {
      ...client,
      getEvents: async () => ({
        data: [{ symbol: "EV-1", name: "A @ B", event_date: (NOW + 3600_000) * 1e6, event_end_date: null, last_updated_time: 0 }],
      }),
      getInstruments: async () => ({
        data: [
          raw({ symbol: "x1", netting_group_id: 216872, outcome_slot: 1, meta: { ALPHA_STRIKE: "A to win", PREDICT_CONTRACT_TYPE: "Moneyline" } }),
          raw({ symbol: "x0", netting_group_id: 216872, outcome_slot: 0, meta: { ALPHA_STRIKE: "B to win", PREDICT_CONTRACT_TYPE: "Moneyline" } }),
        ],
      }),
      getTickers: async () => [],
    };
    const g = primaryGroup((await createMarketData(c).listMarkets({ now: NOW }))[0]!)!;
    expect(g.kind).toBe("two-way");
    expect(g.outcomes.map((o) => o.shortLabel)).toEqual(["B", "A"]);
  });

  it("an outcome with no liquidity has no price (UI shows a dash and disables Buy)", async () => {
    const c: PublicClient = { ...client, getTickers: async () => [] };
    const em = (await createMarketData(c).listMarkets({ now: NOW }))[0]!;
    const o = primaryGroup(em)!.outcomes[0]!;
    expect(o.buyPriceUsd).toBeNull();
    expect(o.probability).toBeNull();
  });
});
