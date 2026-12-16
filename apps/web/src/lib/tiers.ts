/** Daily limits per KYC tier, from the KYC design. Illustrative until compliance confirms. */
export const TIERS = [
  { tier: 1, label: "Personal details", limitNgn: 50_000 },
  { tier: 2, label: "BVN or NIN + Selfie", limitNgn: 500_000 },
  { tier: 3, label: "Govt ID + Address", limitNgn: 5_000_000 },
] as const;

export const tierLimit = (tier: number) => TIERS.find((t) => t.tier === Math.max(1, tier))?.limitNgn ?? TIERS[0].limitNgn;
