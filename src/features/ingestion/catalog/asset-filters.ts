/** Catégories CoinGecko exclues du périmètre : actifs qui ne sont pas des projets à part entière. */
const EXCLUDED_CATEGORY_PATTERNS: readonly RegExp[] = [
  /stablecoin/i,
  /wrapped/i,
  /bridged/i,
  /liquid staking/i,
  /liquid restaking/i,
  /tokenized/i,
  /real world assets/i,
];

export function isExcludedAsset(categories: readonly string[]): boolean {
  return categories.some((category) => EXCLUDED_CATEGORY_PATTERNS.some((pattern) => pattern.test(category)));
}
