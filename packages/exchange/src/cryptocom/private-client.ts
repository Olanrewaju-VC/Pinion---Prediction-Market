import { buildSignedBody } from "./signing";
import { ExchangeError } from "./public-client";
import {
  validateOrder,
  type OrderAck,
  type OrderRecord,
  type OrderStatus,
  type PlaceOrderRequest,
  type TradingGateway,
} from "../trading";

export type PrivateClientOptions = {
  baseUrl: string;
  apiKey: string;
  secret: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  now?: () => number;
};

type Envelope<T> = { code: number; message?: string; result?: T };

/** The documented limit is 15 requests per 100 ms. We stay under it by spacing calls. */
class Pacer {
  private next = 0;
  constructor(private readonly gapMs = 8) {}
  async wait(now: () => number) {
    const t = now();
    const at = Math.max(t, this.next);
    this.next = at + this.gapMs;
    if (at > t) await new Promise((r) => setTimeout(r, at - t));
  }
}

const STATUS: Record<string, OrderStatus> = {
  PENDING: "PENDING", NEW: "NEW", ACTIVE: "ACTIVE", FILLED: "FILLED", CANCELED: "CANCELED", CANCELLED: "CANCELED", EXPIRED: "EXPIRED", REJECTED: "REJECTED",
};

/**
 * Real trading against Crypto.com. Runs ONLY inside the gateway service, because it is handed the API secret.
 * Method names and field names follow the exchange's private API; they are confirmed against the sandbox
 * before any real money (see apps/gateway/README.md).
 */
export function createCryptoComTrading(opts: PrivateClientOptions): TradingGateway {
  const f = opts.fetchImpl ?? fetch;
  const now = opts.now ?? Date.now;
  const base = opts.baseUrl.replace(/\/$/, "");
  const pacer = new Pacer();

  async function call<T>(method: string, params: Record<string, unknown>): Promise<T> {
    await pacer.wait(now);
    const res = await f(`${base}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(buildSignedBody(method, params, opts.apiKey, opts.secret, now())),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000),
    });
    const json = (await res.json().catch(() => ({}))) as Envelope<T>;
    if (!res.ok || json.code !== 0 || json.result === undefined) {
      throw new ExchangeError(json.message ?? `HTTP ${res.status}`, json.code ?? res.status, method);
    }
    return json.result;
  }

  const toRecord = (accountUuid: string, o: Record<string, unknown>): OrderRecord => ({
    orderId: String(o.order_id),
    clientOid: String(o.client_oid ?? ""),
    accountUuid,
    instrumentName: String(o.instrument_name),
    side: o.side === "SELL" ? "SELL" : "BUY",
    type: o.type === "MARKET" ? "MARKET" : "LIMIT",
    status: STATUS[String(o.status).toUpperCase()] ?? "PENDING",
    quantity: String(o.quantity ?? "0"),
    filledQuantity: String(o.cumulative_quantity ?? o.filled_quantity ?? "0"),
    price: o.limit_price !== undefined ? String(o.limit_price) : o.price !== undefined ? String(o.price) : undefined,
    avgFillPrice: o.avg_price !== undefined ? String(o.avg_price) : undefined,
    rejectReason: o.reason !== undefined ? String(o.reason) : undefined,
  });

  return {
    async placeOrder(req: PlaceOrderRequest): Promise<OrderAck> {
      validateOrder(req);
      const r = await call<{ order_id: string; client_oid?: string }>("private/create-order", {
        on_behalf_of_account_uuid: req.onBehalfOfAccountUuid,
        instrument_name: req.instrumentName,
        side: req.side,
        type: req.type,
        quantity: req.quantity,
        ...(req.price ? { price: req.price } : {}),
        time_in_force: req.timeInForce ?? "GOOD_TILL_CANCEL",
        client_oid: req.clientOid,
      });
      return { orderId: String(r.order_id), clientOid: req.clientOid };
    },
    async cancelOrder(accountUuid, orderId) {
      await call("private/cancel-order", { on_behalf_of_account_uuid: accountUuid, order_id: orderId });
    },
    async getOrder(accountUuid, orderId) {
      try {
        return toRecord(accountUuid, await call<Record<string, unknown>>("private/get-order-detail", { on_behalf_of_account_uuid: accountUuid, order_id: orderId }));
      } catch (e) {
        if (e instanceof ExchangeError && e.code === 40401) return null; // order not found
        throw e;
      }
    },
    async getOpenOrders(accountUuid) {
      const r = await call<{ data?: Array<Record<string, unknown>> }>("private/get-open-orders", { on_behalf_of_account_uuid: accountUuid });
      return (r.data ?? []).map((o) => toRecord(accountUuid, o));
    },
  };
}
