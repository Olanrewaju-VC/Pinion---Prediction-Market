# Pinion exchange gateway

The only service that holds the Crypto.com API key and secret. Convex calls it; browsers never do.

## Run it locally (mock exchange, no keys)

```powershell
$env:GATEWAY_SHARED_SECRET = "<any random string of 32+ characters>"
pnpm --filter @pinion/gateway dev
```

Health check: `http://localhost:8787/health`.

## Settings

| Name | Meaning |
|---|---|
| `GATEWAY_MODE` | `mock` (default), `sandbox` or `live` |
| `GATEWAY_SHARED_SECRET` | 32+ characters. Set the same value in Convex. Authenticates every request |
| `CRYPTOCOM_API_KEY`, `CRYPTOCOM_API_SECRET` | Needed for `sandbox` and `live`. Set them in the host's secret store only |
| `GATEWAY_PAUSED` | `true` refuses new orders (kill switch) |
| `GATEWAY_MAX_QUANTITY` | Largest order in contracts (default 5000) |
| `PORT` | Default 8787 |

## What it does

- `POST /v1/orders` place, `POST /v1/orders/cancel`, `GET /v1/orders?account=…&id=…` read.
- Every request is signed (HMAC-SHA256 over timestamp, method, path and body) and expires after 60 seconds, so a captured request cannot be replayed later or changed.
- Orders are checked again here: instrument must look like a prediction contract, size is capped, price must be between 0 and 1.
- Calls to Crypto.com are paced under their 15-per-100ms limit and signed per their rule. The secret never appears in logs, responses or request bodies.

## Before any real money

1. Get **sandbox** keys from Crypto.com and run with `GATEWAY_MODE=sandbox`.
2. The method and field names in `packages/exchange/src/cryptocom/private-client.ts` follow the exchange's private API but have **not** been exercised against a real key. Confirm each (create, cancel, order detail, open orders) in the sandbox and fix any naming differences.
3. Deploy somewhere always-on with a fixed outbound IP (Fly.io, Railway or Render), give that IP to Crypto.com for the allowlist, and set a read-only key wherever only reading is needed.
4. In Convex set `GATEWAY_URL` and `GATEWAY_SHARED_SECRET`, run `npx convex run gateway:ping`, then switch order placement from simulated to the gateway (a separate change: orders become PENDING, then FILLED or REJECTED from the exchange, and the ledger settles from that).
