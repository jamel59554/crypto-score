import type { ProjectCategory } from "@/core/constants/data-sources";

/** Règles appliquées dans l'ordre : la première qui correspond gagne (L2 avant L1). */
const CATEGORY_RULES: ReadonlyArray<{
  readonly category: ProjectCategory;
  readonly patterns: readonly RegExp[];
}> = [
  { category: "layer-2", patterns: [/layer 2/i, /\bl2\b/i, /rollup/i] },
  { category: "layer-1", patterns: [/layer 1/i, /\bl1\b/i, /smart contract platform/i] },
  {
    category: "defi",
    patterns: [
      /decentralized finance/i,
      /\bdefi\b/i,
      /decentralized exchange/i,
      /\bdex\b/i,
      /lending/i,
      /derivatives/i,
      /yield/i,
    ],
  },
  {
    category: "infrastructure",
    patterns: [
      /oracle/i,
      /infrastructure/i,
      /interoperability/i,
      /storage/i,
      /data availability/i,
      /zero knowledge/i,
      /depin/i,
    ],
  },
];

export function mapCoingeckoCategories(categories: readonly string[]): ProjectCategory {
  for (const rule of CATEGORY_RULES) {
    if (categories.some((category) => rule.patterns.some((pattern) => pattern.test(category)))) {
      return rule.category;
    }
  }
  return "other";
}
