import { describe, expect, it } from "vitest";
import {
  buildCatalogEntry,
  buildDefillamaIndex,
  githubRepoSchema,
  isExcludedAsset,
  mapCoingeckoCategories,
  selectOrgRepos,
} from "@/features/ingestion";
import { chain, details, market, protocol } from "../fixtures/catalog-fixtures";

describe("isExcludedAsset", () => {
  it("exclut stablecoins, tokens wrapped et liquid staking", () => {
    expect(isExcludedAsset(["Stablecoins", "USD Stablecoin"])).toBe(true);
    expect(isExcludedAsset(["Wrapped-Tokens"])).toBe(true);
    expect(isExcludedAsset(["Liquid Staking Tokens"])).toBe(true);
  });
  it("garde les projets", () => {
    expect(isExcludedAsset(["Smart Contract Platform", "Layer 1 (L1)"])).toBe(false);
  });
});

describe("mapCoingeckoCategories", () => {
  it("donne la priorité au L2 sur le L1", () => {
    expect(mapCoingeckoCategories(["Smart Contract Platform", "Layer 2 (L2)"])).toBe("layer-2");
  });
  it("reconnaît L1, DeFi et infrastructure", () => {
    expect(mapCoingeckoCategories(["Layer 1 (L1)"])).toBe("layer-1");
    expect(mapCoingeckoCategories(["Decentralized Exchange (DEX)"])).toBe("defi");
    expect(mapCoingeckoCategories(["Oracle"])).toBe("infrastructure");
  });
  it("retombe sur other", () => expect(mapCoingeckoCategories(["Meme"])).toBe("other"));
});

describe("buildCatalogEntry", () => {
  const index = buildDefillamaIndex(
    [protocol("uniswap-v3", "uniswap"), protocol("uniswap-v4", "uniswap"), protocol("orphan", null)],
    [chain("Ethereum", "ethereum")],
  );

  it("relie CoinGecko, DefiLlama et GitHub sans doublon", () => {
    const entry = buildCatalogEntry(
      market("uniswap", 20),
      details(
        "uniswap",
        ["Decentralized Exchange (DEX)"],
        [
          "https://github.com/Uniswap/v4-core",
          "https://github.com/uniswap/v4-core",
          "https://github.com/Uniswap",
          "https://gitlab.com/ignored/repo",
        ],
      ),
      index,
    );
    expect(entry.project).toEqual({
      slug: "uniswap",
      name: "Uniswap",
      symbol: "UNI",
      category: "defi",
      marketCapRank: 20,
    });
    expect(entry.identifiers).toEqual([
      { source: "coingecko", kind: "coin", externalId: "uniswap" },
      { source: "defillama", kind: "protocol", externalId: "uniswap-v3" },
      { source: "defillama", kind: "protocol", externalId: "uniswap-v4" },
      { source: "github", kind: "repo", externalId: "Uniswap/v4-core" },
      { source: "github", kind: "org", externalId: "Uniswap" },
    ]);
  });

  it("relie une chaîne DefiLlama à son token natif", () => {
    const entry = buildCatalogEntry(market("ethereum", 2), details("ethereum", ["Layer 1 (L1)"]), index);
    expect(entry.identifiers).toContainEqual({ source: "defillama", kind: "chain", externalId: "Ethereum" });
  });
});

describe("selectOrgRepos", () => {
  const repo = (name: string, stars: number, flags: { fork?: boolean; archived?: boolean } = {}) =>
    githubRepoSchema.parse({
      full_name: `org/${name}`,
      stargazers_count: stars,
      forks_count: 0,
      open_issues_count: 0,
      archived: flags.archived ?? false,
      fork: flags.fork ?? false,
      created_at: "2020-01-01T00:00:00Z",
      pushed_at: "2026-12-01T00:00:00Z",
    });

  it("garde les dépôts actifs les plus suivis", () => {
    const selected = selectOrgRepos(
      [
        repo("a", 10),
        repo("b", 500, { fork: true }),
        repo("c", 300),
        repo("d", 900, { archived: true }),
        repo("e", 50),
      ],
      2,
    );
    expect(selected.map((item) => item.full_name)).toEqual(["org/c", "org/e"]);
  });
});
