import { BASE_URLS } from "@pinion/exchange";

export type Config = {
  port: number;
  mode: "mock" | "sandbox" | "live";
  /** Shared with Convex. Proves a request came from our backend. */
  sharedSecret: string;
  apiKey?: string;
  apiSecret?: string;
  baseUrl: string;
  paused: boolean;
  /** Largest single order, in contracts. A guard against bugs upstream. */
  maxQuantity: number;
  /** Seconds a signed request stays valid. */
  skewMs: number;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const mode = (env.GATEWAY_MODE ?? "mock") as Config["mode"];
  if (!["mock", "sandbox", "live"].includes(mode)) throw new Error("GATEWAY_MODE must be mock, sandbox or live");
  const sharedSecret = env.GATEWAY_SHARED_SECRET ?? "";
  if (sharedSecret.length < 32) throw new Error("GATEWAY_SHARED_SECRET must be at least 32 characters");
  if (mode !== "mock" && (!env.CRYPTOCOM_API_KEY || !env.CRYPTOCOM_API_SECRET)) {
    throw new Error(`GATEWAY_MODE=${mode} needs CRYPTOCOM_API_KEY and CRYPTOCOM_API_SECRET`);
  }
  return {
    port: Number(env.PORT ?? 8787),
    mode,
    sharedSecret,
    apiKey: env.CRYPTOCOM_API_KEY,
    apiSecret: env.CRYPTOCOM_API_SECRET,
    baseUrl: mode === "sandbox" ? BASE_URLS.sandbox : BASE_URLS["live-public"],
    paused: env.GATEWAY_PAUSED === "true",
    maxQuantity: Number(env.GATEWAY_MAX_QUANTITY ?? 5000),
    skewMs: 60_000,
  };
}
