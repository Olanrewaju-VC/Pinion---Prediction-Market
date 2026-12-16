import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildSignedBody, paramsToString, sign } from "./cryptocom/signing";
import { createCryptoComTrading } from "./cryptocom/private-client";

describe("request signing", () => {
  it("sorts names and flattens nested values with no separators", () => {
    expect(paramsToString({ b: 2, a: { z: "x", c: [1, { y: 2 }] } })).toBe("ac1y2zxb2");
    expect(paramsToString({})).toBe("");
  });

  it("signs method + id + key + params + nonce with HMAC-SHA256", () => {
    const req = { method: "private/create-order", id: 7, apiKey: "KEY", params: { side: "BUY", quantity: "1" }, nonce: 1700000000000 };
    const expected = createHmac("sha256", "SECRET").update("private/create-order7KEYquantity1sideBUY1700000000000").digest("hex");
    expect(sign(req, "SECRET")).toBe(expected);
  });

  it("never puts the secret in the body", () => {
    const body = buildSignedBody("private/x", { a: 1 }, "KEY", "TOPSECRET", 5, 5);
    expect(JSON.stringify(body)).not.toContain("TOPSECRET");
    expect(body.sig).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("Crypto.com trading client", () => {
  const mk = (reply: unknown, status = 200) => {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    const fetchImpl = (async (url: string, init: { body: string }) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response(JSON.stringify(reply), { status });
    }) as unknown as typeof fetch;
    return { calls, t: createCryptoComTrading({ baseUrl: "https://x/fcm/v1", apiKey: "K", secret: "S", fetchImpl }) };
  };
  const order = { onBehalfOfAccountUuid: "u1", instrumentName: "NX.F.OPT.A", side: "BUY" as const, type: "LIMIT" as const, quantity: "5", price: "0.60", clientOid: "c1" };

  it("sends a signed create-order and returns the ack", async () => {
    const { calls, t } = mk({ code: 0, result: { order_id: "99", client_oid: "c1" } });
    expect(await t.placeOrder(order)).toEqual({ orderId: "99", clientOid: "c1" });
    expect(calls[0]!.url).toBe("https://x/fcm/v1/private/create-order");
    expect(calls[0]!.body.sig).toMatch(/^[0-9a-f]{64}$/);
    expect((calls[0]!.body.params as Record<string, unknown>).on_behalf_of_account_uuid).toBe("u1");
  });

  it("refuses invalid orders before any network call", async () => {
    const { calls, t } = mk({ code: 0, result: {} });
    await expect(t.placeOrder({ ...order, quantity: "0" })).rejects.toThrow();
    await expect(t.placeOrder({ ...order, price: "1.5" })).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });

  it("surfaces exchange errors", async () => {
    const { t } = mk({ code: 40001, message: "BAD_REQUEST" }, 400);
    await expect(t.placeOrder(order)).rejects.toThrow(/BAD_REQUEST/);
  });
});
