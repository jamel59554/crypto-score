import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/core/db/client";
import { rawSnapshots } from "@/core/db/schema";
import type { SourceResponse } from "@/core/types/source-response";
import {
  githubRepoSchema,
  ingestGithub,
  syncProjectCatalog,
  type CoingeckoClient,
  type DefillamaClient,
  type GithubClient,
} from "@/features/ingestion";
import { listActiveIdentifiers, listActiveProjects } from "@/features/projects";
import { chain, details, market, protocol } from "../fixtures/catalog-fixtures";
import { createTestDatabase, testDatabaseUrl } from "./test-database";

const respond = <T>(data: T, endpoint: string): SourceResponse<T> => ({
  data,
  raw: data,
  endpoint,
  httpStatus: 200,
  fetchedAt: new Date("2026-12-09T12:00:00Z"),
});

const unused = (): never => {
  throw new Error("Appel inattendu");
};

describe.skipIf(!testDatabaseUrl)("ingestion (base PostgreSQL de test)", () => {
  let db: Database;
  let close: () => Promise<void>;

  beforeAll(async () => {
    ({ db, close } = await createTestDatabase(testDatabaseUrl ?? ""));
  });
  afterAll(async () => close());

  const coingecko = (
    coins: Record<string, string[]>,
    github: Record<string, string[]> = {},
  ): CoingeckoClient => ({
    fetchTopMarkets: async () =>
      respond(
        Object.keys(coins).map((id, index) => market(id, index + 1)),
        "/coins/markets",
      ),
    fetchMarketsByIds: unused,
    fetchCoinDetails: async (id) => respond(details(id, coins[id] ?? [], github[id] ?? []), `/coins/${id}`),
  });
  const defillama: DefillamaClient = {
    fetchProtocols: async () => respond([protocol("uniswap-v3", "uniswap")], "/protocols"),
    fetchChains: async () => respond([chain("Ethereum", "ethereum")], "/v2/chains"),
    fetchFeesOverview: unused,
  };

  it("construit le périmètre, exclut les stablecoins et respecte la limite", async () => {
    const result = await syncProjectCatalog(
      {
        db,
        coingecko: coingecko(
          {
            bitcoin: ["Layer 1 (L1)"],
            ethereum: ["Smart Contract Platform"],
            tether: ["Stablecoins"],
            uniswap: ["Decentralized Exchange (DEX)"],
            solana: ["Layer 1 (L1)"],
          },
          { ethereum: ["https://github.com/ethereum"], uniswap: ["https://github.com/Uniswap/v4-core"] },
        ),
        defillama,
      },
      { limit: 3 },
    );

    expect(result.errors).toEqual([]);
    const projects = await listActiveProjects(db);
    expect(projects.map((project) => [project.slug, project.category])).toEqual([
      ["bitcoin", "layer-1"],
      ["ethereum", "layer-1"],
      ["uniswap", "defi"],
    ]);
    const defillamaIds = await listActiveIdentifiers(db, "defillama");
    expect(defillamaIds.map((id) => id.externalId).sort()).toEqual(["Ethereum", "uniswap-v3"]);
    // 3 snapshots globaux + 1 détail par projet retenu
    expect(await db.$count(rawSnapshots)).toBe(6);
  });

  it("désactive un projet sorti du périmètre au passage suivant", async () => {
    await syncProjectCatalog(
      { db, coingecko: coingecko({ bitcoin: ["Layer 1 (L1)"], uniswap: ["DeFi"] }), defillama },
      { limit: 3 },
    );
    expect((await listActiveProjects(db)).map((project) => project.slug)).toEqual(["bitcoin", "uniswap"]);
  });

  it("collecte GitHub pour un dépôt et une organisation, erreurs isolées", async () => {
    await syncProjectCatalog(
      {
        db,
        coingecko: coingecko(
          { ethereum: ["Layer 1 (L1)"], uniswap: ["DeFi"] },
          { ethereum: ["https://github.com/ethereum"], uniswap: ["https://github.com/Uniswap/v4-core"] },
        ),
        defillama,
      },
      { limit: 2 },
    );
    const before = await db.$count(rawSnapshots);
    const repo = (fullName: string) =>
      githubRepoSchema.parse({
        full_name: fullName,
        stargazers_count: 10,
        forks_count: 1,
        open_issues_count: 0,
        archived: false,
        fork: false,
        created_at: "2020-01-01T00:00:00Z",
        pushed_at: "2026-12-01T00:00:00Z",
      });
    const github: GithubClient = {
      fetchRepo: async (fullName) => respond(repo(fullName), `/repos/${fullName}`),
      fetchOrgRepos: async () =>
        respond([repo("ethereum/go-ethereum"), repo("ethereum/solidity")], "/orgs/ethereum/repos"),
      fetchCommitActivity: async (fullName) => respond([], `/repos/${fullName}/stats/commit_activity`),
      fetchContributorStats: async (fullName) => {
        if (fullName === "ethereum/solidity") throw new Error("HTTP 500");
        return respond([], `/repos/${fullName}/stats/contributors`);
      },
      fetchReleases: async (fullName) => respond([], `/repos/${fullName}/releases`),
    };

    const report = await ingestGithub({ db, github }, { reposPerOrg: 2 });
    expect(report.errors).toEqual(["ethereum/solidity : Error: HTTP 500"]);
    // 1 liste d'organisation + 3 dépôts × 4 appels − 1 échec
    expect(report.snapshotsSaved).toBe(12);
    expect((await db.$count(rawSnapshots)) - before).toBe(12);
  });
});
