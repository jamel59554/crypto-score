import { z } from "zod";

const nullableNumber = z
  .number()
  .nullable()
  .optional()
  .transform((value) => value ?? null);

export const coingeckoMarketSchema = z.looseObject({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  current_price: nullableNumber,
  market_cap: nullableNumber,
  market_cap_rank: nullableNumber,
  fully_diluted_valuation: nullableNumber,
  total_volume: nullableNumber,
  circulating_supply: nullableNumber,
  total_supply: nullableNumber,
  max_supply: nullableNumber,
  last_updated: z.string().nullable().optional(),
});
export const coingeckoMarketsSchema = z.array(coingeckoMarketSchema);
export type CoingeckoMarket = z.infer<typeof coingeckoMarketSchema>;

export const coingeckoCoinDetailsSchema = z.looseObject({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  categories: z
    .array(z.string().nullable())
    .nullable()
    .optional()
    .transform((values) => (values ?? []).filter((value): value is string => value !== null)),
  genesis_date: z.string().nullable().optional(),
  links: z
    .looseObject({
      homepage: z.array(z.string()).optional(),
      whitepaper: z.string().nullable().optional(),
      repos_url: z.looseObject({ github: z.array(z.string()).optional() }).optional(),
    })
    .optional(),
});
export type CoingeckoCoinDetails = z.infer<typeof coingeckoCoinDetailsSchema>;
