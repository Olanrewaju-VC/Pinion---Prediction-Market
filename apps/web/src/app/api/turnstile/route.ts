import { NextResponse } from "next/server";

/** Verifies a Turnstile token with Cloudflare. The secret never leaves the server. */
export async function POST(req: Request) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  // No secret configured (local development): nothing to verify.
  if (!secret) return NextResponse.json({ ok: true, skipped: true });

  const { token } = (await req.json().catch(() => ({}))) as { token?: string };
  if (!token) return NextResponse.json({ ok: false }, { status: 400 });

  const body = new URLSearchParams({ secret, response: token });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) body.set("remoteip", ip);

  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const data = (await res.json()) as { success?: boolean };
  return NextResponse.json({ ok: data.success === true }, { status: data.success ? 200 : 403 });
}
