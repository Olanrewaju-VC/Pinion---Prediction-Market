import { D, type DecimalValue } from "./decimal";

function group(intPart: string) {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Naira formatting. By default whole-naira amounts have no decimals ("₦780") and amounts with
 * kobo keep them ("₦97.20"). Use { fixed: true } for balances ("₦24,580.00").
 */
export function formatNgn(value: DecimalValue, opts: { fixed?: boolean; sign?: boolean } = {}) {
  const v = new D(value);
  const neg = v.isNegative();
  const abs = v.abs().toDecimalPlaces(2);
  const hasKobo = !abs.isInteger();
  const [i = "0", f = ""] = abs.toFixed(opts.fixed || hasKobo ? 2 : 0).split(".");
  const body = `₦${group(i)}${f ? "." + f : ""}`;
  if (neg) return `−${body}`;
  return opts.sign && !abs.isZero() ? `+${body}` : body;
}

/** "₦1.42M", "₦890K", "₦640". For volumes. */
export function formatCompactNgn(value: DecimalValue) {
  const v = new D(value).abs();
  if (v.gte(1e9)) return `₦${v.div(1e9).toFixed(2)}B`;
  if (v.gte(1e6)) return `₦${v.div(1e6).toFixed(2)}M`;
  if (v.gte(1e4)) return `₦${v.div(1e3).toFixed(0)}K`;
  return formatNgn(v);
}

/** Probability as a fraction (0.52) to "52%". */
export function formatPct(fraction: DecimalValue) {
  return `${new D(fraction).times(100).toDecimalPlaces(0).toString()}%`;
}

/** Contracts always shown to 2 decimals ("2.00", "0.12"), matching the 0.01 quantity tick. */
export function formatContracts(value: DecimalValue) {
  return new D(value).toFixed(2);
}
