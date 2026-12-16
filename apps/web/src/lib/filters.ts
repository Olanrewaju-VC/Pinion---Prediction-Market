import { isInPlay, primaryGroup, type EventMarket } from "@pinion/exchange";

export type When = "any" | "live" | "soon" | "today";
export type MarketType = "any" | "two-way" | "three-way";
export type Sort = "soonest" | "volume" | "tossup" | "favourite" | "cheapest";

export type Query = {
  q?: string;
  sport?: string;
  league?: string;
  when: When;
  type: MarketType;
  /** Show only events where at least one outcome costs at most this many Naira per contract */
  maxPriceNgn?: number;
  sort: Sort;
};

const WHENS: When[] = ["any", "live", "soon", "today"];
const TYPES: MarketType[] = ["any", "two-way", "three-way"];
const SORTS: Sort[] = ["soonest", "volume", "tossup", "favourite", "cheapest"];

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseQuery(raw: Raw): Query {
  const pick = <T extends string>(v: string | undefined, allowed: readonly T[], fallback: T) => (allowed.includes(v as T) ? (v as T) : fallback);
  const max = Number(one(raw.max));
  return {
    q: one(raw.q)?.trim() || undefined,
    sport: one(raw.sport) || undefined,
    league: one(raw.league) || undefined,
    when: pick(one(raw.when), WHENS, "any"),
    type: pick(one(raw.type), TYPES, "any"),
    maxPriceNgn: Number.isFinite(max) && max > 0 ? max : undefined,
    sort: pick(one(raw.sort), SORTS, "soonest"),
  };
}

const probs = (em: EventMarket) =>
  (primaryGroup(em)?.outcomes ?? []).map((o) => Number(o.probability)).filter((p) => Number.isFinite(p) && p > 0);

/** Lowest price in Naira per contract among the outcomes that can be bought */
export const cheapestNgn = (em: EventMarket, rate: number) => {
  const asks = (primaryGroup(em)?.outcomes ?? []).map((o) => Number(o.buyPriceUsd)).filter((p) => p > 0);
  return asks.length ? Math.min(...asks) * rate : Infinity;
};

const volumeOf = (em: EventMarket) => Number(primaryGroup(em)?.volumeUsd ?? 0);
const favourite = (em: EventMarket) => Math.max(0, ...probs(em));
/** 0 = a perfect toss-up. Only meaningful for two or more priced outcomes. */
const tossupGap = (em: EventMarket) => {
  const p = probs(em).sort((a, b) => b - a);
  return p.length >= 2 ? p[0]! - p[1]! : 1;
};

function endOfLocalDay(now: number) {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function applyQuery(all: EventMarket[], query: Query, rate: number, now = Date.now()): EventMarket[] {
  const needle = query.q?.toLowerCase();
  const out = all.filter((em) => {
    const g = primaryGroup(em);
    if (!g) return false;
    if (query.sport && em.event.sport !== query.sport) return false;
    if (query.league && em.event.league !== query.league) return false;
    if (needle && !`${em.event.name} ${g.outcomes.map((o) => o.label).join(" ")}`.toLowerCase().includes(needle)) return false;
    if (query.type === "two-way" && g.kind !== "two-way") return false;
    if (query.type === "three-way" && g.kind !== "multi") return false;
    const live = isInPlay(em.event, now);
    if (query.when === "live" && !live) return false;
    if (query.when === "soon" && (live || em.event.startsAtMs - now > 3 * 3600_000)) return false;
    if (query.when === "today" && (live || em.event.startsAtMs > endOfLocalDay(now))) return false;
    if (query.maxPriceNgn !== undefined && cheapestNgn(em, rate) > query.maxPriceNgn) return false;
    return true;
  });

  const sorters: Record<Sort, (a: EventMarket, b: EventMarket) => number> = {
    soonest: (a, b) => a.event.startsAtMs - b.event.startsAtMs,
    volume: (a, b) => volumeOf(b) - volumeOf(a),
    tossup: (a, b) => tossupGap(a) - tossupGap(b),
    favourite: (a, b) => favourite(b) - favourite(a),
    cheapest: (a, b) => cheapestNgn(a, rate) - cheapestNgn(b, rate),
  };
  return out.sort(sorters[query.sort]);
}

export const SORT_LABEL: Record<Sort, string> = {
  soonest: "Starting soonest",
  volume: "Most traded",
  tossup: "Closest odds",
  favourite: "Biggest favourite",
  cheapest: "Lowest price",
};
export const WHEN_LABEL: Record<When, string> = { any: "Any time", live: "Live now", soon: "Next 3 hours", today: "Today" };
export const TYPE_LABEL: Record<MarketType, string> = { any: "All formats", "two-way": "Two outcomes", "three-way": "Win, draw or win" };
