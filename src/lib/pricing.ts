// Single source of truth for pricing (used by the pricing page, calculator, FAQ text).
// Volume discount: the discounted rate applies to EVERY store once you reach the tier.
export const BASE_PRICE = 500; // ₹ per store per month

export const TIERS = [
  { min: 1, max: 1, off: 0 },
  { min: 2, max: 4, off: 10 },
  { min: 5, max: 9, off: 15 },
  { min: 10, max: Infinity, off: 20 },
] as const;

export function priceFor(stores: number) {
  const n = Math.max(1, Math.floor(stores));
  const tier = TIERS.find((t) => n >= t.min && n <= t.max)!;
  const per = Math.round((BASE_PRICE * (100 - tier.off)) / 100);
  return { tier, per, total: per * n, saved: (BASE_PRICE - per) * n, base: BASE_PRICE * n };
}

export const tierPrice = (off: number) => Math.round((BASE_PRICE * (100 - off)) / 100);
export const inr = (n: number) => new Intl.NumberFormat("en-IN").format(n);
export const tierLabel = (t: (typeof TIERS)[number]) => (t.max === Infinity ? `${t.min}+` : t.min === t.max ? `${t.min}` : `${t.min}–${t.max}`);
