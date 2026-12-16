import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { OrderValidationError, type PlaceOrderRequest, type TradingGateway } from "@pinion/exchange";
import { verifyInbound } from "./auth";
import type { Config } from "./config";

const MAX_BODY = 16 * 1024;
const INSTRUMENT = /^NX\.F\.OPT\.[A-Z0-9.\-]{3,80}$/;
const SIDES = new Set(["BUY", "SELL"]);
const TYPES = new Set(["LIMIT", "MARKET"]);
const TIFS = new Set(["GOOD_TILL_CANCEL", "IMMEDIATE_OR_CANCEL", "FILL_OR_KILL"]);

const send = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
};

async function readBody(req: IncomingMessage): Promise<string> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > MAX_BODY) throw new Error("too_large");
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** Checks the shape of an order from our backend and applies the gateway's own safety limits. */
export function parseOrder(raw: unknown, cfg: Pick<Config, "maxQuantity">): PlaceOrderRequest {
  const o = (raw ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof o[k] === "string" ? (o[k] as string) : "");
  const order: PlaceOrderRequest = {
    onBehalfOfAccountUuid: str("onBehalfOfAccountUuid"),
    instrumentName: str("instrumentName"),
    side: str("side") as PlaceOrderRequest["side"],
    type: str("type") as PlaceOrderRequest["type"],
    quantity: str("quantity"),
    price: str("price") || undefined,
    timeInForce: (str("timeInForce") || undefined) as PlaceOrderRequest["timeInForce"],
    clientOid: str("clientOid"),
  };
  if (!/^[A-Za-z0-9-]{8,64}$/.test(order.onBehalfOfAccountUuid)) throw new OrderValidationError("bad account id");
  if (!INSTRUMENT.test(order.instrumentName)) throw new OrderValidationError("bad instrument");
  if (!SIDES.has(order.side) || !TYPES.has(order.type)) throw new OrderValidationError("bad side or type");
  if (order.timeInForce && !TIFS.has(order.timeInForce)) throw new OrderValidationError("bad time in force");
  if (Number(order.quantity) > cfg.maxQuantity) throw new OrderValidationError(`quantity above the limit of ${cfg.maxQuantity}`);
  return order;
}

export function createApp(cfg: Config, trading: TradingGateway): Server {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://gateway");
    const path = url.pathname;
    try {
      if (req.method === "GET" && path === "/health") return send(res, 200, { ok: true, mode: cfg.mode, paused: cfg.paused });

      const body = await readBody(req);
      const ok = verifyInbound(cfg.sharedSecret, {
        ts: req.headers["x-pinion-ts"] as string | undefined,
        sig: req.headers["x-pinion-sig"] as string | undefined,
        method: req.method ?? "",
        path: path + url.search,
        body,
      }, Date.now(), cfg.skewMs);
      if (!ok) return send(res, 401, { error: "unauthorized" });

      const json = body ? (JSON.parse(body) as Record<string, unknown>) : {};

      if (req.method === "POST" && path === "/v1/orders") {
        if (cfg.paused) return send(res, 503, { error: "paused" });
        return send(res, 200, await trading.placeOrder(parseOrder(json, cfg)));
      }
      if (req.method === "POST" && path === "/v1/orders/cancel") {
        await trading.cancelOrder(String(json.accountUuid ?? ""), String(json.orderId ?? ""));
        return send(res, 200, { ok: true });
      }
      if (req.method === "GET" && path === "/v1/orders") {
        const account = url.searchParams.get("account") ?? "";
        const id = url.searchParams.get("id");
        if (id) {
          const o = await trading.getOrder(account, id);
          return o ? send(res, 200, o) : send(res, 404, { error: "not_found" });
        }
        return send(res, 200, { orders: await trading.getOpenOrders(account) });
      }
      return send(res, 404, { error: "not_found" });
    } catch (e) {
      if (e instanceof OrderValidationError) return send(res, 400, { error: "invalid_order", message: e.message });
      if (e instanceof SyntaxError) return send(res, 400, { error: "bad_json" });
      if (e instanceof Error && e.message === "too_large") return send(res, 413, { error: "too_large" });
      // Never echo exchange internals or secrets back to the caller; log only the message.
      console.error("gateway error:", e instanceof Error ? e.message : "unknown");
      return send(res, 502, { error: "exchange_error" });
    }
  });
}
