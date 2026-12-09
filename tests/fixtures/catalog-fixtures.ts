import type {
  CoingeckoCoinDetails,
  CoingeckoMarket,
  DefillamaChain,
  DefillamaProtocol,
} from "@/features/ingestion";

export const market = (
  id: string,
  rank: number,
  overrides: Partial<CoingeckoMarket> = {},
): CoingeckoMarket => ({
  id,
  symbol: id.slice(0, 3),
  name: id[0]?.toUpperCase() + id.slice(1),
  current_price: 1,
  market_cap: 1_000_000_000 / rank,
  market_cap_rank: rank,
  fully_diluted_valuation: null,
  total_volume: 10_000_000,
  circulating_supply: 100,
  total_supply: 200,
  max_supply: null,
  last_updated: "2026-12-09T00:00:00Z",
  ...overrides,
});

export const details = (id: string, categories: string[], github: string[] = []): CoingeckoCoinDetails => ({
  id,
  symbol: id.slice(0, 3),
  name: id,
  categories,
  genesis_date: null,
  links: { homepage: [], whitepaper: null, repos_url: { github } },
});

export const protocol = (slug: string, geckoId: string | null): DefillamaProtocol => ({
  slug,
  name: slug,
  gecko_id: geckoId,
  category: "Dexs",
  chains: ["Ethereum"],
  tvl: 1_000_000,
  change_7d: 0,
  audits: 2,
  audit_links: [],
  listedAt: null,
});

export const chain = (name: string, geckoId: string | null): DefillamaChain => ({
  name,
  gecko_id: geckoId,
  tvl: 5_000_000,
  tokenSymbol: null,
});
