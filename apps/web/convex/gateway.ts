import { v } from "convex/values";
import { internalAction } from "./_generated/server";

/**
 * Talks to the exchange gateway. The gateway holds the Crypto.com keys; Convex holds only the shared secret that
 * proves a request came from us. Not yet used by order placement: orders stay simulated until the gateway has
 * been proven against the exchange sandbox.
 */
async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function gatewayRequest(method: "GET" | "POST", path: string, body?: unknown): Promise<unknown> {
  const url = process.env.GATEWAY_URL;
  const secret = process.env.GATEWAY_SHARED_SECRET;
  if (!url || !secret) throw new Error("The exchange gateway is not configured");
  const raw = body === undefined ? "" : JSON.stringify(body);
  const ts = Date.now();
  const sig = await hmacHex(secret, `${ts}.${method}.${path}.${raw}`);
  const res = await fetch(url.replace(/\/$/, "") + path, {
    method,
    body: method === "GET" ? undefined : raw,
    headers: { "x-pinion-ts": String(ts), "x-pinion-sig": sig, "content-type": "application/json" },
    signal: AbortSignal.timeout(12_000),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
  if (!res.ok) throw new Error(json.message ?? json.error ?? `gateway ${res.status}`);
  return json;
}

/** Dev check: is the gateway reachable and signing correctly? Run with `npx convex run gateway:ping`. */
export const ping = internalAction({
  args: {},
  handler: async () => {
    const url = process.env.GATEWAY_URL;
    if (!url) return { configured: false };
    const health = await fetch(url.replace(/\/$/, "") + "/health", { signal: AbortSignal.timeout(8000) }).then((r) => r.json());
    // An authenticated read proves the shared secret matches.
    await gatewayRequest("GET", "/v1/orders?account=ping-check-account");
    return { configured: true, health };
  },
});

export const placeOrder = internalAction({
  args: { accountUuid: v.string(), instrumentName: v.string(), side: v.union(v.literal("BUY"), v.literal("SELL")), quantity: v.string(), price: v.string(), clientOid: v.string() },
  handler: async (_ctx, a) =>
    gatewayRequest("POST", "/v1/orders", {
      onBehalfOfAccountUuid: a.accountUuid,
      instrumentName: a.instrumentName,
      side: a.side,
      type: "LIMIT",
      timeInForce: "IMMEDIATE_OR_CANCEL",
      quantity: a.quantity,
      price: a.price,
      clientOid: a.clientOid,
    }) as Promise<{ orderId: string; clientOid: string }>,
});
