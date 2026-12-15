import Decimal from "decimal.js";

// One configured Decimal for the whole codebase. Never use JS floats for money.
const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

export { D };
export type DecimalValue = Decimal.Value;
export type DecimalInstance = InstanceType<typeof D>;
export const ROUND_UP = Decimal.ROUND_UP;
export const ROUND_DOWN = Decimal.ROUND_DOWN;
