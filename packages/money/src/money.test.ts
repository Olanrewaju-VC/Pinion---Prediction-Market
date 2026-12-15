import { describe, expect, it } from "vitest";
import { fxRate, quoteByContracts, quoteBySpend, formatNgn, formatCompactNgn, formatPct } from "./index";

const rate = fxRate(1500, "test");

describe("quoteByContracts", () => {
  it("matches the worked example in the PRD (2 contracts at $0.52)", () => {
    const q = quoteByContracts({ priceUsd: "0.52", contracts: "2", rate });
    expect(q.ok).toBe(true);
    expect(q.perContract.priceNgn).toBe("780.00");
    expect(q.stakeNgn).toBe("1560.00");
    expect(q.feeNgn).toBe("60.00");
    expect(q.totalNgn).toBe("1620.00");
    expect(q.maxLossNgn).toBe("1620.00");
    expect(q.maxPayoutNgn).toBe("3000.00");
    expect(q.profitIfRightNgn).toBe("1380.00");
    expect(q.feePctOfStake).toBe("3.85");
    expect(q.impliedProbability).toBe("0.5200");
    expect(q.warnings).toEqual([]);
  });

  it("warns when the fee is above 5% of the stake (cheap longshot)", () => {
    const q = quoteByContracts({ priceUsd: "0.05", contracts: "10", rate });
    expect(q.feePctOfStake).toBe("40.00");
    expect(q.warnings.map((w) => w.code)).toContain("HIGH_FEE");
  });

  it("warns when there is no profit even if right (price + fee >= payout)", () => {
    const q = quoteByContracts({ priceUsd: "0.99", contracts: "1", rate });
    expect(q.warnings.map((w) => w.code)).toContain("NO_UPSIDE");
    expect(Number(q.profitIfRightNgn)).toBeLessThanOrEqual(0);
  });

  it("rejects prices outside (0,1)", () => {
    for (const p of ["0", "1", "-0.1", "1.2", "abc"]) {
      const q = quoteByContracts({ priceUsd: p, contracts: "1", rate });
      expect(q.ok).toBe(false);
      expect(q.errors[0]?.code).toBe("INVALID_PRICE");
    }
  });

  it("rounds contracts down to the 0.01 tick", () => {
    const q = quoteByContracts({ priceUsd: "0.50", contracts: "1.239", rate });
    expect(q.contracts).toBe("1.23");
  });

  it("flags an order below the minimum", () => {
    const q = quoteByContracts({ priceUsd: "0.50", contracts: "0.05", rate });
    expect(q.ok).toBe(false);
    expect(q.errors[0]?.code).toBe("BELOW_MIN_ORDER");
  });
});

describe("quoteBySpend", () => {
  it("₦100 buys 0.12 contracts at $0.52 and never exceeds the amount entered", () => {
    const q = quoteBySpend({ priceUsd: "0.52", spendNgn: "100", rate });
    expect(q.ok).toBe(true);
    expect(q.contracts).toBe("0.12");
    expect(q.totalNgn).toBe("97.20");
    expect(q.unspentNgn).toBe("2.80");
    expect(Number(q.totalNgn)).toBeLessThanOrEqual(100);
  });

  it("rejects less than ₦100", () => {
    const q = quoteBySpend({ priceUsd: "0.52", spendNgn: "99.99", rate });
    expect(q.ok).toBe(false);
    expect(q.errors[0]?.code).toBe("BELOW_MIN_ORDER");
  });

  it("total never exceeds the spend for a range of prices and amounts", () => {
    for (const price of ["0.01", "0.07", "0.33", "0.5", "0.52", "0.66", "0.93", "0.99"]) {
      for (const spend of ["100", "101.01", "250", "999.99", "5000", "123456.78"]) {
        const q = quoteBySpend({ priceUsd: price, spendNgn: spend, rate: fxRate("1487.35") });
        if (q.ok) expect(Number(q.totalNgn)).toBeLessThanOrEqual(Number(spend));
      }
    }
  });

  it("is deterministic with decimal math (no float drift)", () => {
    const a = quoteBySpend({ priceUsd: "0.1", spendNgn: "300", rate: fxRate("1500.3") });
    const b = quoteBySpend({ priceUsd: "0.1", spendNgn: "300", rate: fxRate("1500.3") });
    expect(a).toEqual(b);
  });
});

describe("format", () => {
  it("formats naira", () => {
    expect(formatNgn(780)).toBe("₦780");
    expect(formatNgn("97.2")).toBe("₦97.20");
    expect(formatNgn(24580, { fixed: true })).toBe("₦24,580.00");
    expect(formatNgn(1500)).toBe("₦1,500");
    expect(formatNgn(-180)).toBe("−₦180");
    expect(formatNgn(420, { sign: true })).toBe("+₦420");
  });
  it("formats compact volumes and probabilities", () => {
    expect(formatCompactNgn(1_420_000)).toBe("₦1.42M");
    expect(formatCompactNgn(890_000)).toBe("₦890K");
    expect(formatCompactNgn(640)).toBe("₦640");
    expect(formatPct("0.52")).toBe("52%");
  });
});
