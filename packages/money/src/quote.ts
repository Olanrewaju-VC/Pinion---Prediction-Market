import { D, ROUND_DOWN, type DecimalValue } from "./decimal";
import { ceilKobo, floorKobo, type FxRate } from "./fx";

export const DEFAULT_FEE_USD_PER_CONTRACT = "0.02"; // PRD 6.2.2 (assumption: charged to the customer)
export const DEFAULT_MIN_ORDER_NGN = "100"; // PRD R-T11, orders only
export const DEFAULT_QTY_TICK = "0.01"; // verified on the live sandbox
export const DEFAULT_PAYOUT_USD = "1"; // PRD 6.2 (assumption: a winning contract pays $1)
export const HIGH_FEE_WARNING_PCT = 5; // PRD R-T12

export type QuoteIssueCode =
  | "INVALID_PRICE"
  | "INVALID_AMOUNT"
  | "BELOW_MIN_ORDER"
  | "ZERO_CONTRACTS"
  | "HIGH_FEE"
  | "NO_UPSIDE";

export type QuoteIssue = { code: QuoteIssueCode; message: string };

type Common = {
  /** Price of one contract in USD, between 0 and 1 exclusive. For a buy this is the best ask. */
  priceUsd: DecimalValue;
  rate: FxRate;
  feeUsdPerContract?: DecimalValue;
  qtyTick?: DecimalValue;
  minOrderNgn?: DecimalValue;
  payoutUsd?: DecimalValue;
};

export type QuoteBySpendInput = Common & { spendNgn: DecimalValue };
export type QuoteByContractsInput = Common & { contracts: DecimalValue };

export type Quote = {
  /** true when the order could be submitted (no error-level issues) */
  ok: boolean;
  errors: QuoteIssue[];
  warnings: QuoteIssue[];
  /** Number of contracts, always a multiple of the quantity tick */
  contracts: string;
  /** Per-contract figures in NGN, for display next to the probability */
  perContract: { priceNgn: string; feeNgn: string; payoutNgn: string };
  /** Cost of the contracts alone, NGN, rounded up to the kobo */
  stakeNgn: string;
  /** Fee, NGN */
  feeNgn: string;
  /** Everything the customer pays, NGN. Equals the maximum loss. */
  totalNgn: string;
  maxLossNgn: string;
  /** Paid out if the outcome happens, NGN, rounded down to the kobo */
  maxPayoutNgn: string;
  /** maxPayout - total. Can be zero or negative at very high prices. */
  profitIfRightNgn: string;
  /** Fee as a percentage of the stake (not of the total), e.g. 3.85 */
  feePctOfStake: string;
  /** price / payout, as a fraction between 0 and 1 */
  impliedProbability: string;
  /** For spend-based quotes: part of the entered amount that buys nothing (tick rounding) */
  unspentNgn: string;
};

const ZERO = "0";

function empty(errors: QuoteIssue[]): Quote {
  return {
    ok: false,
    errors,
    warnings: [],
    contracts: ZERO,
    perContract: { priceNgn: ZERO, feeNgn: ZERO, payoutNgn: ZERO },
    stakeNgn: ZERO,
    feeNgn: ZERO,
    totalNgn: ZERO,
    maxLossNgn: ZERO,
    maxPayoutNgn: ZERO,
    profitIfRightNgn: ZERO,
    feePctOfStake: ZERO,
    impliedProbability: ZERO,
    unspentNgn: ZERO,
  };
}

function priceError(priceUsd: DecimalValue): QuoteIssue | null {
  let p;
  try {
    p = new D(priceUsd);
  } catch {
    return { code: "INVALID_PRICE", message: "Price is not a number." };
  }
  if (!p.isFinite() || p.lte(0) || p.gte(1)) {
    return { code: "INVALID_PRICE", message: "Price must be between $0.01 and $0.99." };
  }
  return null;
}

/** Builds the full set of figures for a number of contracts. Pure and deterministic. */
export function quoteByContracts(input: QuoteByContractsInput): Quote {
  const fee = new D(input.feeUsdPerContract ?? DEFAULT_FEE_USD_PER_CONTRACT);
  const min = new D(input.minOrderNgn ?? DEFAULT_MIN_ORDER_NGN);
  const payoutUsd = new D(input.payoutUsd ?? DEFAULT_PAYOUT_USD);
  const tick = new D(input.qtyTick ?? DEFAULT_QTY_TICK);

  const pe = priceError(input.priceUsd);
  if (pe) return empty([pe]);
  const price = new D(input.priceUsd);

  let contracts: InstanceType<typeof D>;
  try {
    contracts = new D(input.contracts);
  } catch {
    return empty([{ code: "INVALID_AMOUNT", message: "Amount is not a number." }]);
  }
  if (!contracts.isFinite() || contracts.lte(0)) {
    return empty([{ code: "ZERO_CONTRACTS", message: "Enter an amount to buy at least one tick of a contract." }]);
  }
  // Always a whole number of ticks
  contracts = contracts.div(tick).toDecimalPlaces(0, ROUND_DOWN).times(tick);
  if (contracts.lte(0)) {
    return empty([{ code: "ZERO_CONTRACTS", message: "Amount is smaller than the smallest tradable size." }]);
  }

  const rate = new D(input.rate.ngnPerUsd);
  const total = ceilKobo(contracts.times(price.plus(fee)).times(rate));
  const stake = ceilKobo(contracts.times(price).times(rate));
  const feeNgn = total.minus(stake);
  const payout = floorKobo(contracts.times(payoutUsd).times(rate));
  const profit = payout.minus(total);
  const feePct = stake.isZero() ? new D(0) : feeNgn.div(stake).times(100);

  const errors: QuoteIssue[] = [];
  const warnings: QuoteIssue[] = [];
  if (total.lt(min)) {
    errors.push({ code: "BELOW_MIN_ORDER", message: `Minimum order is ₦${min.toFixed(0)}.` });
  }
  if (feePct.gt(HIGH_FEE_WARNING_PCT)) {
    warnings.push({
      code: "HIGH_FEE",
      message: `Fee is ${feePct.toDecimalPlaces(0).toString()}% of your stake.`,
    });
  }
  if (profit.lte(0)) {
    warnings.push({
      code: "NO_UPSIDE",
      message: "At this price you would not make a profit even if you are right.",
    });
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    contracts: contracts.toFixed(tick.decimalPlaces()),
    perContract: {
      priceNgn: price.times(rate).toFixed(2),
      feeNgn: fee.times(rate).toFixed(2),
      payoutNgn: payoutUsd.times(rate).toFixed(2),
    },
    stakeNgn: stake.toFixed(2),
    feeNgn: feeNgn.toFixed(2),
    totalNgn: total.toFixed(2),
    maxLossNgn: total.toFixed(2),
    maxPayoutNgn: payout.toFixed(2),
    profitIfRightNgn: profit.toFixed(2),
    feePctOfStake: feePct.toFixed(2),
    impliedProbability: price.div(payoutUsd).toFixed(4),
    unspentNgn: ZERO,
  };
}

/**
 * The customer types a Naira amount (fee included). We buy as many contracts as that amount covers,
 * rounded down to the tick, and report what is left over (PRD R-T11).
 */
export function quoteBySpend(input: QuoteBySpendInput): Quote {
  const fee = new D(input.feeUsdPerContract ?? DEFAULT_FEE_USD_PER_CONTRACT);
  const min = new D(input.minOrderNgn ?? DEFAULT_MIN_ORDER_NGN);
  const tick = new D(input.qtyTick ?? DEFAULT_QTY_TICK);

  const pe = priceError(input.priceUsd);
  if (pe) return empty([pe]);

  let spend: InstanceType<typeof D>;
  try {
    spend = new D(input.spendNgn);
  } catch {
    return empty([{ code: "INVALID_AMOUNT", message: "Amount is not a number." }]);
  }
  if (!spend.isFinite() || spend.lte(0)) {
    return empty([{ code: "INVALID_AMOUNT", message: "Enter an amount in Naira." }]);
  }
  if (spend.lt(min)) {
    return empty([{ code: "BELOW_MIN_ORDER", message: `Minimum order is ₦${min.toFixed(0)}.` }]);
  }

  const price = new D(input.priceUsd);
  const perContractNgn = price.plus(fee).times(input.rate.ngnPerUsd);
  const contracts = spend.div(perContractNgn).div(tick).toDecimalPlaces(0, ROUND_DOWN).times(tick);
  if (contracts.lte(0)) {
    return empty([{ code: "ZERO_CONTRACTS", message: "That amount is too small to buy any contracts at this price." }]);
  }

  // The ₦100 minimum applies to the amount the customer ENTERED (checked above), not to the total
  // after rounding down to the tick. Otherwise a ₦100 entry (0.12 contracts = ₦97.20) could never succeed.
  const q = quoteByContracts({ ...input, contracts, minOrderNgn: 0 });
  const unspent = spend.minus(q.totalNgn);
  return { ...q, unspentNgn: (unspent.isNegative() ? new D(0) : unspent).toFixed(2) };
}
