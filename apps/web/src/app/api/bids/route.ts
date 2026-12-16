import { FX } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Current best buying price for a few instruments, so the browser can show what a position is worth now. */
export async function GET(req: Request) {
  const names = (new URL(req.url).searchParams.get("i") ?? "").split(",").filter((s) => /^NX\.F\.OPT\.[A-Z0-9.\-]+$/.test(s)).slice(0, 20);
  if (names.length === 0) return Response.json({ rate: FX.ngnPerUsd.toString(), bids: {} });
  try {
    const res = await fetch(`https://api.crypto.com/fcm/v1/public/get-tickers?instrument_names=${encodeURIComponent(names.join(","))}`, { cache: "no-store" });
    const json = (await res.json()) as { result?: { data: Array<{ i: string; b: string | null }> } };
    const bids: Record<string, number | null> = {};
    for (const d of json.result?.data ?? []) bids[d.i] = d.b ? Number(d.b) : null;
    return Response.json({ rate: FX.ngnPerUsd.toString(), bids });
  } catch {
    return Response.json({ rate: FX.ngnPerUsd.toString(), bids: {} }, { status: 502 });
  }
}
