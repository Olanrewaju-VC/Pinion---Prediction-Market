import { describe, expect, it, vi } from "vitest";
import { createPublicClient, ExchangeError, BASE_URLS } from "./index";

const ok = (result: unknown) =>
  new Response(JSON.stringify({ id: -1, method: "x", code: 0, result }), { status: 200 });

describe("public client", () => {
  it("builds the URL: comma lists, skips undefined, booleans as strings", async () => {
    const f = vi.fn(async () => ok({ data: [] }));
    const c = createPublicClient({ baseUrl: BASE_URLS["live-public"], fetchImpl: f as unknown as typeof fetch });
    await c.getInstruments({ event_symbols: ["A", "B"], is_combo: false, PREDICT_CONTRACT_TYPE: undefined, limit: 1000 });
    const url = new URL((f.mock.calls[0] as unknown as [string])[0]);
    expect(url.origin + url.pathname).toBe("https://api.crypto.com/fcm/v1/public/get-instruments");
    expect(url.searchParams.get("event_symbols")).toBe("A,B");
    expect(url.searchParams.get("is_combo")).toBe("false");
    expect(url.searchParams.get("limit")).toBe("1000");
    expect(url.searchParams.has("PREDICT_CONTRACT_TYPE")).toBe(false);
  });

  it("turns a non-zero code into an ExchangeError (e.g. 40004 on get-tickers without names)", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ code: 40004, message: "instrument_name or instrument_names is required" })));
    const c = createPublicClient({ baseUrl: BASE_URLS.sandbox, fetchImpl: f as unknown as typeof fetch });
    await expect(c.getBook("")).rejects.toMatchObject({ name: "ExchangeError", code: 40004 });
  });

  it("retries once on 429 then succeeds", async () => {
    let n = 0;
    const f = vi.fn(async () => (n++ === 0 ? new Response("", { status: 429 }) : ok({ data: [], next_cursor: "c1" })));
    const c = createPublicClient({ baseUrl: BASE_URLS["live-public"], fetchImpl: f as unknown as typeof fetch });
    const r = await c.getEvents({ limit: 5 });
    expect(r.nextCursor).toBe("c1");
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("does not call the network for an empty ticker list", async () => {
    const f = vi.fn();
    const c = createPublicClient({ baseUrl: BASE_URLS["live-public"], fetchImpl: f as unknown as typeof fetch });
    expect(await c.getTickers([])).toEqual([]);
    expect(f).not.toHaveBeenCalled();
  });

  it("exposes ExchangeError", () => {
    expect(new ExchangeError("x", 1, "m")).toBeInstanceOf(Error);
  });
});
