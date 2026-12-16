import { BASE_URLS, createMarketData, createMockExchange, createPublicClient, type PublicMarketData } from "@pinion/exchange";

export type ExchangeMode = "live-public" | "sandbox" | "mock";
export const MODE = (process.env.EXCHANGE_MODE ?? "live-public") as ExchangeMode;

let cached: PublicMarketData | undefined;

/** One place that decides which exchange the site talks to. Swap with EXCHANGE_MODE. */
export function market(): PublicMarketData {
  if (cached) return cached;
  cached =
    MODE === "mock"
      ? createMockExchange().market
      : createMarketData(createPublicClient({ baseUrl: BASE_URLS[MODE], revalidate: 5 }));
  return cached;
}

/** Never let an exchange outage take the whole site (or a build) down. */
export async function listMarketsSafe(opts?: Parameters<PublicMarketData["listMarkets"]>[0]) {
  try {
    return { markets: await market().listMarkets(opts), error: false };
  } catch (e) {
    console.error("listMarkets failed", e);
    return { markets: [], error: true };
  }
}

/** The low-level public client (live or sandbox only). Used by the status page and notices. Returns null in mock mode. */
export function rawClient() {
  return MODE === "mock" ? null : createPublicClient({ baseUrl: BASE_URLS[MODE], revalidate: 30, timeoutMs: 12_000 });
}
