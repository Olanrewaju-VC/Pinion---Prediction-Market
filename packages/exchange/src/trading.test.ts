import { describe, expect, it } from "vitest";
import { createMockExchange, OrderValidationError, primaryGroup, type PlaceOrderRequest } from "./index";

const NOW = Date.parse("2026-12-15T12:00:00Z");
const acct = "550e8400-e29b-41d4-a716-446655440000";

async function setup() {
  const { market, trading } = createMockExchange({ now: () => NOW });
  const em = (await market.getEventMarket("TTEN-00068-261215-M"))!;
  const outcome = primaryGroup(em)!.outcomes.find((o) => o.shortLabel === "Dawid Kotwica")!;
  const base: PlaceOrderRequest = {
    onBehalfOfAccountUuid: acct,
    instrumentName: outcome.instrument.symbol,
    side: "BUY",
    type: "MARKET",
    quantity: "2.00",
    clientOid: "order-1",
  };
  return { trading, base };
}

describe("MockTradingGateway", () => {
  it("REST ack is PENDING; the fill only appears after the exchange processes it (PRD R-T4)", async () => {
    const { trading, base } = await setup();
    const ack = await trading.placeOrder(base);
    expect((await trading.getOrder(acct, ack.orderId))?.status).toBe("PENDING");
    await trading.advance();
    const o = await trading.getOrder(acct, ack.orderId);
    expect(o?.status).toBe("FILLED");
    expect(o?.avgFillPrice).toBe("0.52");
    expect(o?.filledQuantity).toBe("2.00");
  });

  it("is idempotent on clientOid: a double-tap creates exactly one order (PRD R-T5)", async () => {
    const { trading, base } = await setup();
    const a = await trading.placeOrder(base);
    const b = await trading.placeOrder(base);
    expect(b.orderId).toBe(a.orderId);
    expect((await trading.getOpenOrders(acct)).length).toBe(1);
  });

  it("a limit order below the ask rests as ACTIVE and can be canceled", async () => {
    const { trading, base } = await setup();
    const ack = await trading.placeOrder({ ...base, clientOid: "order-2", type: "LIMIT", price: "0.40" });
    await trading.advance();
    expect((await trading.getOrder(acct, ack.orderId))?.status).toBe("ACTIVE");
    await trading.cancelOrder(acct, ack.orderId);
    expect((await trading.getOrder(acct, ack.orderId))?.status).toBe("CANCELED");
  });

  it("a customer cannot see or cancel another customer's order", async () => {
    const { trading, base } = await setup();
    const ack = await trading.placeOrder(base);
    expect(await trading.getOrder("someone-else", ack.orderId)).toBeNull();
    await trading.cancelOrder("someone-else", ack.orderId);
    expect((await trading.getOrder(acct, ack.orderId))?.status).toBe("PENDING");
  });

  it("validates clientOid length, quantity and limit price", async () => {
    const { trading, base } = await setup();
    await expect(trading.placeOrder({ ...base, clientOid: "x".repeat(37) })).rejects.toBeInstanceOf(OrderValidationError);
    await expect(trading.placeOrder({ ...base, quantity: "0" })).rejects.toBeInstanceOf(OrderValidationError);
    await expect(trading.placeOrder({ ...base, clientOid: "o3", type: "LIMIT" })).rejects.toBeInstanceOf(OrderValidationError);
    await expect(trading.placeOrder({ ...base, clientOid: "o4", type: "LIMIT", price: "1.2" })).rejects.toBeInstanceOf(OrderValidationError);
  });
});
