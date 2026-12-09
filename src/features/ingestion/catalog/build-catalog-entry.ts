import type { ProjectIdentifierInput, ProjectInput } from "@/features/projects";
import { githubTargetToExternalId, parseGithubUrl } from "@/utilities/github-url";
import type { CoingeckoCoinDetails, CoingeckoMarket } from "../connectors/coingecko/coingecko-schemas";
import type { DefillamaChain, DefillamaProtocol } from "../connectors/defillama/defillama-schemas";
import { mapCoingeckoCategories } from "./category-mapping";

export interface DefillamaIndex {
  readonly protocolsByGeckoId: ReadonlyMap<string, readonly string[]>;
  readonly chainsByGeckoId: ReadonlyMap<string, readonly string[]>;
}

export interface CatalogEntry {
  readonly project: ProjectInput;
  readonly identifiers: readonly ProjectIdentifierInput[];
}

/** Indexe DefiLlama par identifiant CoinGecko pour relier protocoles et chaînes aux projets. */
export function buildDefillamaIndex(
  protocols: readonly DefillamaProtocol[],
  chains: readonly DefillamaChain[],
): DefillamaIndex {
  const group = <T>(items: readonly T[], key: (item: T) => string | null, value: (item: T) => string) => {
    const map = new Map<string, string[]>();
    for (const item of items) {
      const id = key(item);
      if (id === null) continue;
      map.set(id, [...(map.get(id) ?? []), value(item)]);
    }
    return map;
  };
  return {
    protocolsByGeckoId: group(
      protocols,
      (protocol) => protocol.gecko_id,
      (protocol) => protocol.slug,
    ),
    chainsByGeckoId: group(
      chains,
      (chain) => chain.gecko_id,
      (chain) => chain.name,
    ),
  };
}

export function buildCatalogEntry(
  market: CoingeckoMarket,
  details: CoingeckoCoinDetails,
  defillama: DefillamaIndex,
): CatalogEntry {
  const githubIds = new Set<string>();
  const githubIdentifiers: ProjectIdentifierInput[] = [];
  for (const url of details.links?.repos_url?.github ?? []) {
    const target = parseGithubUrl(url);
    if (!target) continue;
    const externalId = githubTargetToExternalId(target);
    if (githubIds.has(externalId.toLowerCase())) continue;
    githubIds.add(externalId.toLowerCase());
    githubIdentifiers.push({ source: "github", kind: target.kind, externalId });
  }

  const identifiers: ProjectIdentifierInput[] = [
    { source: "coingecko", kind: "coin", externalId: market.id },
    ...(defillama.protocolsByGeckoId.get(market.id) ?? []).map((slug): ProjectIdentifierInput => ({
      source: "defillama",
      kind: "protocol",
      externalId: slug,
    })),
    ...(defillama.chainsByGeckoId.get(market.id) ?? []).map((name): ProjectIdentifierInput => ({
      source: "defillama",
      kind: "chain",
      externalId: name,
    })),
    ...githubIdentifiers,
  ];

  return {
    project: {
      slug: market.id,
      name: market.name,
      symbol: market.symbol.toUpperCase(),
      category: mapCoingeckoCategories(details.categories),
      marketCapRank: market.market_cap_rank,
    },
    identifiers,
  };
}
