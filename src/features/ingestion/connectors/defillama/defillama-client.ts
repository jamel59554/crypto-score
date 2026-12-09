import { createHttpClient, type FetchFn, type HttpClient } from "@/core/http/http-client";
import type { SourceResponse } from "@/core/types/source-response";
import {
  defillamaChainsSchema,
  defillamaOverviewSchema,
  defillamaProtocolsSchema,
  type DefillamaChain,
  type DefillamaOverviewEntry,
  type DefillamaProtocol,
} from "./defillama-schemas";

export type DefillamaOverviewMetric = "dailyFees" | "dailyRevenue";

export interface DefillamaClient {
  fetchProtocols(): Promise<SourceResponse<DefillamaProtocol[]>>;
  fetchChains(): Promise<SourceResponse<DefillamaChain[]>>;
  fetchFeesOverview(
    metric: DefillamaOverviewMetric,
  ): Promise<SourceResponse<{ protocols: DefillamaOverviewEntry[] }>>;
}

export interface DefillamaClientOptions {
  readonly fetchFn?: FetchFn;
  readonly http?: HttpClient;
}

const BASE_URL = "https://api.llama.fi";

export function createDefillamaClient(options: DefillamaClientOptions = {}): DefillamaClient {
  const http =
    options.http ??
    createHttpClient({
      baseUrl: BASE_URL,
      minIntervalMs: 1_000,
      ...(options.fetchFn ? { fetchFn: options.fetchFn } : {}),
    });

  return {
    fetchProtocols() {
      return http.getJson("/protocols", defillamaProtocolsSchema);
    },
    fetchChains() {
      return http.getJson("/v2/chains", defillamaChainsSchema);
    },
    fetchFeesOverview(metric) {
      return http.getJson("/overview/fees", defillamaOverviewSchema, {
        query: { excludeTotalDataChart: true, excludeTotalDataChartBreakdown: true, dataType: metric },
      });
    },
  };
}
