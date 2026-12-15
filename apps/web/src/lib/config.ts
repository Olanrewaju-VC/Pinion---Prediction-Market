import { fxRate } from "@pinion/money";

/** Illustrative until a real FX source is chosen (PRD 6.9). */
export const FX = fxRate(process.env.FX_USD_NGN ?? "1500");
export const FEE_USD = process.env.FEE_USD_PER_CONTRACT ?? "0.02";
export const MIN_ORDER_NGN = process.env.MIN_ORDER_NGN ?? "100";
