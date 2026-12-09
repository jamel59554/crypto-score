import { getEnv } from "@/core/config/env";
import { createCoingeckoClient, type CoingeckoClient } from "./connectors/coingecko/coingecko-client";
import { createDefillamaClient, type DefillamaClient } from "./connectors/defillama/defillama-client";
import { createGithubClient, type GithubClient } from "./connectors/github/github-client";

export interface IngestionClients {
  readonly coingecko: CoingeckoClient;
  readonly defillama: DefillamaClient;
  readonly github: GithubClient;
}

/** Instancie les connecteurs avec les clés de l'environnement. */
export function createIngestionClients(): IngestionClients {
  const env = getEnv();
  return {
    coingecko: createCoingeckoClient({ apiKey: env.COINGECKO_API_KEY }),
    defillama: createDefillamaClient(),
    github: createGithubClient({ token: env.GITHUB_TOKEN }),
  };
}
