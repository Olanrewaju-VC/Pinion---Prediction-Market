import { createHmac, timingSafeEqual } from "node:crypto";

/** The signature Convex attaches: HMAC-SHA256 over `timestamp.METHOD.path.body`, keyed with the shared secret. */
export function signInbound(secret: string, ts: number, method: string, path: string, body: string): string {
  return createHmac("sha256", secret).update(`${ts}.${method}.${path}.${body}`).digest("hex");
}

export function verifyInbound(
  secret: string,
  req: { ts: string | undefined; sig: string | undefined; method: string; path: string; body: string },
  now = Date.now(),
  skewMs = 60_000,
): boolean {
  const ts = Number(req.ts);
  if (!Number.isFinite(ts) || Math.abs(now - ts) > skewMs || !req.sig) return false;
  const want = Buffer.from(signInbound(secret, ts, req.method, req.path, req.body), "hex");
  let got: Buffer;
  try {
    got = Buffer.from(req.sig, "hex");
  } catch {
    return false;
  }
  return got.length === want.length && timingSafeEqual(got, want);
}
