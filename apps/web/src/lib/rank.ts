import { isInPlay, primaryGroup, type EventMarket } from "@pinion/exchange";

const vol = (em: EventMarket) => Number(primaryGroup(em)?.volumeUsd ?? 0);
const probs = (em: EventMarket) => (primaryGroup(em)?.outcomes ?? []).map((o) => Number(o.probability)).filter((p) => p > 0).sort((a, b) => b - a);
/** 0 means a perfect toss-up. */
export const gap = (em: EventMarket) => { const p = probs(em); return p.length >= 2 ? p[0]! - p[1]! : 1; };

/** Hot topics: what is traded most, what is live, and what is closely contested. Volume is zero for many young markets, so those fall back on closeness and timing. */
export function hotTopics(all: EventMarket[], now = Date.now(), n = 6) {
  const score = (em: EventMarket) => {
    const hours = (em.event.startsAtMs - now) / 3_600_000;
    return vol(em) / 100 + (isInPlay(em.event, now) ? 40 : 0) + (1 - gap(em)) * 20 + (hours > 0 && hours < 24 ? 12 - hours / 2 : 0);
  };
  return [...all].filter((m) => primaryGroup(m)).sort((a, b) => score(b) - score(a)).slice(0, n);
}

/** Markets to watch: not started yet, starting within two days, and too close to call. */
export function marketsToWatch(all: EventMarket[], now = Date.now(), n = 6) {
  return all
    .filter((m) => primaryGroup(m) && !isInPlay(m.event, now) && m.event.startsAtMs - now < 48 * 3_600_000 && probs(m).length >= 2)
    .sort((a, b) => gap(a) - gap(b))
    .slice(0, n);
}
