import { createHmac } from "node:crypto";

export type Params = Record<string, unknown>;

/**
 * Crypto.com's signing rule: sort the parameter names, then join each name with its value (nested objects and
 * arrays are flattened the same way). No separators.
 */
export function paramsToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(paramsToString).join("");
  if (typeof value === "object") {
    return Object.keys(value as Params)
      .sort()
      .map((k) => k + paramsToString((value as Params)[k]))
      .join("");
  }
  return String(value);
}

/** HMAC-SHA256 hex of `method + id + apiKey + sortedParams + nonce`, keyed with the API secret. */
export function sign(req: { method: string; id: number; apiKey: string; params: Params; nonce: number }, secret: string): string {
  const payload = `${req.method}${req.id}${req.apiKey}${paramsToString(req.params)}${req.nonce}`;
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function buildSignedBody(method: string, params: Params, apiKey: string, secret: string, now = Date.now(), id = now) {
  const base = { id, method, api_key: apiKey, params, nonce: now };
  return { ...base, sig: sign({ method, id, apiKey, params, nonce: now }, secret) };
}
