import { D, ROUND_UP, ROUND_DOWN, type DecimalValue } from "./decimal";

/**
 * USD/NGN rate. Every order and ledger entry stores the rate id it used (PRD R-C1, R-C6).
 * The rate source is still to be chosen by finance; until then the web app uses a configured,
 * illustrative rate.
 */
export type FxRate = {
  id: string;
  /** Naira per 1 US dollar, as a decimal string, e.g. "1500" */
  ngnPerUsd: string;
};

export function fxRate(ngnPerUsd: DecimalValue, id = "config"): FxRate {
  return { id, ngnPerUsd: new D(ngnPerUsd).toString() };
}

/** USD -> NGN, exact (no rounding). Round only at the point of charging or paying. */
export function usdToNgn(usd: DecimalValue, rate: FxRate) {
  return new D(usd).times(rate.ngnPerUsd);
}

/** Round money up to the next kobo. Used for amounts the customer pays (PRD R-C5). */
export function ceilKobo(ngn: DecimalValue) {
  return new D(ngn).toDecimalPlaces(2, ROUND_UP);
}

/** Round money down to the kobo. Used for amounts the customer receives (PRD R-C5). */
export function floorKobo(ngn: DecimalValue) {
  return new D(ngn).toDecimalPlaces(2, ROUND_DOWN);
}
