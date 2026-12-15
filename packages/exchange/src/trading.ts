/**
 * Trading contract. The gateway service will implement this against Crypto.com
 * (`private/create-order` with `on_behalf_of_account_uuid`, signed with HMAC-SHA256).
 * Until credentials exist, MockTradingGateway implements the same interface.
 */

export type OrderSide = "BUY" | "SELL";
export type OrderType = "LIMIT" | "MARKET";
export type TimeInForce = "GOOD_TILL_CANCEL" | "IMMEDIATE_OR_CANCEL" | "FILL_OR_KILL";

/** Verified list of statuses in the Crypto.com docs */
export type OrderStatus = "PENDING" | "NEW" | "ACTIVE" | "FILLED" | "CANCELED" | "EXPIRED" | "REJECTED";

export type PlaceOrderRequest = {
  /** The customer's user_uuid from private/caas/create-user */
  onBehalfOfAccountUuid: string;
  instrumentName: string;
  side: OrderSide;
  type: OrderType;
  /** Decimal string, 0.01 tick */
  quantity: string;
  /** Required for LIMIT */
  price?: string;
  timeInForce?: TimeInForce;
  /** Our idempotency key, max 36 characters (PRD R-T5) */
  clientOid: string;
};

/** REST returns only an acknowledgement. Real status arrives asynchronously (PRD R-T4). */
export type OrderAck = { orderId: string; clientOid: string };

export type OrderRecord = {
  orderId: string;
  clientOid: string;
  accountUuid: string;
  instrumentName: string;
  side: OrderSide;
  type: OrderType;
  status: OrderStatus;
  quantity: string;
  filledQuantity: string;
  price?: string;
  avgFillPrice?: string;
  rejectReason?: string;
};

export interface TradingGateway {
  placeOrder(req: PlaceOrderRequest): Promise<OrderAck>;
  cancelOrder(accountUuid: string, orderId: string): Promise<void>;
  getOrder(accountUuid: string, orderId: string): Promise<OrderRecord | null>;
  getOpenOrders(accountUuid: string): Promise<OrderRecord[]>;
}

export class OrderValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderValidationError";
  }
}

export function validateOrder(req: PlaceOrderRequest) {
  if (req.clientOid.length === 0 || req.clientOid.length > 36) {
    throw new OrderValidationError("clientOid must be 1 to 36 characters");
  }
  if (!/^\d+(\.\d+)?$/.test(req.quantity) || Number(req.quantity) <= 0) {
    throw new OrderValidationError("quantity must be a positive decimal string");
  }
  if (req.type === "LIMIT" && (!req.price || Number(req.price) <= 0 || Number(req.price) >= 1)) {
    throw new OrderValidationError("LIMIT orders need a price between 0 and 1");
  }
}
