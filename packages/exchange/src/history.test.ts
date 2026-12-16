import { describe, expect, it } from "vitest";
import { createMarketData } from "./service";
import type { PublicClient } from "./cryptocom/public-client";

const stub = (over: Partial<PublicClient>): PublicClient => ({ ...(over as PublicClient) });

describe("candles and trades", () => {
  it("normalises candles, drops bad rows and sorts oldest first", async () => {
    const m = createMarketData(
      stub({ getCandlesticks: async () => [{ t: 2000, o: "0.5", h: "0.6", l: "0.4", c: "0.55", v: "10" }, { t: 1000, o: "0.4", h: "0.5", l: "0.3", c: "0.45", v: "5" }, { t: "x", c: "0.1" }] }),
    );
    const c = await m.getCandles("X");
    expect(c.map((x) => x.t)).toEqual([1000, 2000]);
    expect(c[1]!.close).toBe("0.55");
  });

  it("normalises trades, newest first, and tolerates no side", async () => {
    const m = createMarketData(stub({ getTrades: async () => [{ t: 1, p: "0.5", q: "3", s: "BUY" }, { t: 5, p: "0.52", q: "7" }] }));
    const t = await m.getTrades("X");
    expect(t.map((x) => x.t)).toEqual([5, 1]);
    expect(t[0]!.side).toBeUndefined();
    expect(t[1]!.side).toBe("BUY");
  });

  it("returns an empty list when there is no activity", async () => {
    const m = createMarketData(stub({ getCandlesticks: async () => [], getTrades: async () => [] }));
    expect(await m.getCandles("X")).toEqual([]);
    expect(await m.getTrades("X")).toEqual([]);
  });
});
