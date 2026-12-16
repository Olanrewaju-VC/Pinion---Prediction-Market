import { describe, expect, it } from "vitest";
import { createMarketData, createMockPublicClient } from "@pinion/exchange";
import { applyQuery, parseQuery } from "./filters";

const NOW = Date.parse("2026-12-15T12:00:00Z");
const all = await createMarketData(createMockPublicClient({ now: () => NOW })).listMarkets({ now: NOW });
const run = (raw: Record<string, string>) => applyQuery(all, parseQuery(raw), 1500, NOW).map((m) => m.event.symbol);

describe("market filters and sorting", () => {
  it("ignores unknown values instead of failing", () => {
    expect(parseQuery({ sort: "nonsense", when: "x", max: "abc" })).toMatchObject({ sort: "soonest", when: "any", maxPriceNgn: undefined });
  });
  it("filters by sport and by format", () => {
    expect(run({ sport: "Football", type: "three-way" })).toEqual(["FIFA-00001-260629-M"]);
    expect(run({ type: "two-way", sport: "Football" })).toEqual(["FIFA-00001-260714-M"]);
  });
  it("live-only keeps just the event already in progress", () => {
    expect(run({ when: "live" })).toEqual(["TTEN-00067-261215-M"]);
  });
  it("'next 3 hours' excludes live and far-off events", () => {
    expect(run({ when: "soon" })).toEqual(["TTEN-00068-261215-M"]);
  });
  it("max price keeps events with at least one outcome at or under the price", () => {
    expect(run({ max: "400" })).toEqual(["FIFA-00001-260629-M"]); // Draw at $0.07 = ₦105
  });
  it("sorts by closest odds and by biggest favourite", () => {
    expect(run({ sort: "tossup" })[0]).toBe("TTEN-00068-261215-M"); // 0.52 vs 0.49 is the tightest
    expect(run({ sort: "favourite" })[0]).toBe("FIFA-00001-260629-M"); // Brazil 0.71
  });
  it("search matches event names and outcome labels", () => {
    expect(run({ q: "brazil" })).toEqual(["FIFA-00001-260629-M"]);
    expect(run({ q: "zzz" })).toEqual([]);
  });
});
