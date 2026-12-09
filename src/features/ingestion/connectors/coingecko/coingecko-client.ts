import { createHttpClient, type FetchFn, type HttpClient } from "@/core/http/http-client";
import type { SourceResponse } from "@/core/types/source-response";
import {
  coingeckoCoinDetailsSchema,
  coingeckoMarketsSchema,
  type CoingeckoCoinDetails,
  type CoingeckoMarket,
} from "./coingecko-schemas";

export interface CoingeckoClient {
  fetchTopMarkets(limit: number): Promise<SourceResponse<CoingeckoMarket[]>>;
  fetchMarketsByIds(ids: readonly string[]): Promise<SourceResponse<CoingeckoMarket[]>>;
  fetchCoinDetails(coinId: string): Promise<SourceResponse<CoingeckoCoinDetails>>;
}

export interface CoingeckoClientOptions {
  readonly apiKey?: string | undefined;
  readonly fetchFn?: FetchFn;
  readonly http?: HttpClient;
}

const BASE_URL = "https://api.coingecko.com/api/v3";

export function createCoingeckoClient(options: CoingeckoClientOptions = {}): CoingeckoClient {
  const http =
    options.http ??
    createHttpClient({
      baseUrl: BASE_URL,
      headers: options.apiKey ? { "x-cg-demo-api-key": options.apiKey } : {},
      // Démo : 100 req/min annoncées ; sans clé : ~5 req/min.
      minIntervalMs: options.apiKey ? 2_500 : 13_000,
      ...(options.fetchFn ? { fetchFn: options.fetchFn } : {}),
    });

  return {
    fetchTopMarkets(limit) {
      return http.getJson("/coins/markets", coingeckoMarketsSchema, {
        query: { vs_currency: "usd", order: "market_cap_desc", per_page: Math.min(limit, 250), page: 1 },
      });
    },
    fetchMarketsByIds(ids) {
      return http.getJson("/coins/markets", coingeckoMarketsSchema, {
        query: { vs_currency: "usd", ids: ids.join(","), per_page: 250, page: 1 },
      });
    },
    fetchCoinDetails(coinId) {
      return http.getJson(`/coins/${encodeURIComponent(coinId)}`, coingeckoCoinDetailsSchema, {
        query: {
          localization: false,
          tickers: false,
          market_data: false,
          community_data: false,
          developer_data: false,
          sparkline: false,
        },
      });
    },
  };
}
