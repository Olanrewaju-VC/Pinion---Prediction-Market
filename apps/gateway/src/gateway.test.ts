import type { AddressInfo } from "node:net";
import { createMockExchange } from "@pinion/exchange";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { signInbound } from "./auth";
import { createApp } from "./app";
import { loadConfig } from "./config";

const SECRET = "x".repeat(40);
const cfg = loadConfig({ GATEWAY_SHARED_SECRET: SECRET, GATEWAY_MODE: "mock" } as NodeJS.ProcessEnv);
let base = "";
const server = createApp(cfg, createMockExchange().trading);

beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

const call = (method: string, path: string, body = "", over: { ts?: number; secret?: string } = {}) => {
  const ts = over.ts ?? Date.now();
  return fetch(base + path, {
    method,
    body: method === "GET" ? undefined : body,
    headers: { "x-pinion-ts": String(ts), "x-pinion-sig": signInbound(over.secret ?? SECRET, ts, method, path, body) },
  });
};
const order = { onBehalfOfAccountUuid: "acct-12345678", instrumentName: "NX.F.OPT.TEST-1.O.1.1.20261231", side: "BUY", type: "LIMIT", quantity: "10", price: "0.55", clientOid: "client-order-1" };

describe("gateway", () => {
  it("answers health without credentials", async () => {
    const r = await fetch(base + "/health");
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, mode: "mock" });
  });

  it("rejects missing, wrong or stale signatures", async () => {
    expect((await fetch(base + "/v1/orders", { method: "POST", body: "{}" })).status).toBe(401);
    expect((await call("POST", "/v1/orders", JSON.stringify(order), { secret: "y".repeat(40) })).status).toBe(401);
    expect((await call("POST", "/v1/orders", JSON.stringify(order), { ts: Date.now() - 5 * 60_000 })).status).toBe(401);
  });

  it("rejects a body changed after signing", async () => {
    const ts = Date.now();
    const sig = signInbound(SECRET, ts, "POST", "/v1/orders", JSON.stringify(order));
    const r = await fetch(base + "/v1/orders", { method: "POST", body: JSON.stringify({ ...order, quantity: "9999" }), headers: { "x-pinion-ts": String(ts), "x-pinion-sig": sig } });
    expect(r.status).toBe(401);
  });

  it("places an order and is safe to repeat", async () => {
    const a = await (await call("POST", "/v1/orders", JSON.stringify(order))).json();
    const b = await (await call("POST", "/v1/orders", JSON.stringify(order))).json();
    expect(a.orderId).toBeTruthy();
    expect(b.orderId).toBe(a.orderId);
  });

  it("refuses bad orders", async () => {
    for (const bad of [{ ...order, instrumentName: "BTC_USDT" }, { ...order, side: "HOLD" }, { ...order, quantity: "999999" }, { ...order, price: "2" }]) {
      expect((await call("POST", "/v1/orders", JSON.stringify(bad))).status).toBe(400);
    }
  });

  it("reads an order back and lists open orders", async () => {
    const { orderId } = await (await call("POST", "/v1/orders", JSON.stringify({ ...order, clientOid: "client-order-2" }))).json();
    const r = await call("GET", `/v1/orders?account=acct-12345678&id=${orderId}`);
    expect((await r.json()).status).toBe("PENDING");
    const open = await (await call("GET", "/v1/orders?account=acct-12345678")).json();
    expect(open.orders.length).toBeGreaterThan(0);
  });

  it("refuses to start with a weak shared secret or missing live keys", () => {
    expect(() => loadConfig({ GATEWAY_SHARED_SECRET: "short" } as NodeJS.ProcessEnv)).toThrow();
    expect(() => loadConfig({ GATEWAY_SHARED_SECRET: SECRET, GATEWAY_MODE: "live" } as NodeJS.ProcessEnv)).toThrow(/API_KEY/);
  });
});
