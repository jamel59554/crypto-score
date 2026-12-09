import type { Database } from "@/core/db/client";
import { addProjectIdentifiers, deactivateProjectsExcept, upsertProject } from "@/features/projects";
import { isExcludedAsset } from "../catalog/asset-filters";
import { buildCatalogEntry, buildDefillamaIndex, type CatalogEntry } from "../catalog/build-catalog-entry";
import type { CoingeckoClient } from "../connectors/coingecko/coingecko-client";
import type { DefillamaClient } from "../connectors/defillama/defillama-client";
import { describeError, type IngestionReport } from "../ingestion-types";
import { saveSnapshot } from "./snapshot-store";

export interface SyncCatalogDeps {
  readonly db: Database;
  readonly coingecko: CoingeckoClient;
  readonly defillama: DefillamaClient;
}

export interface SyncCatalogOptions {
  /** Nombre de projets retenus (V1 : 50). */
  readonly limit?: number;
  /** Taille du vivier de départ, pour compenser les exclusions (stablecoins, wrapped…). */
  readonly candidatePool?: number;
}

export interface SyncCatalogResult extends IngestionReport {
  readonly entries: readonly CatalogEntry[];
}

/** Construit le périmètre : top capitalisation, exclusions, catégorie, identifiants croisés. */
export async function syncProjectCatalog(
  deps: SyncCatalogDeps,
  options: SyncCatalogOptions = {},
): Promise<SyncCatalogResult> {
  const limit = options.limit ?? 50;
  const errors: string[] = [];
  let snapshotsSaved = 0;

  const markets = await deps.coingecko.fetchTopMarkets(options.candidatePool ?? 100);
  await saveSnapshot(deps.db, "coingecko", markets);
  const [protocols, chains] = await Promise.all([
    deps.defillama.fetchProtocols(),
    deps.defillama.fetchChains(),
  ]);
  await saveSnapshot(deps.db, "defillama", protocols);
  await saveSnapshot(deps.db, "defillama", chains);
  snapshotsSaved += 3;
  const defillamaIndex = buildDefillamaIndex(protocols.data, chains.data);

  const entries: CatalogEntry[] = [];
  for (const market of markets.data) {
    if (entries.length >= limit) break;
    try {
      const details = await deps.coingecko.fetchCoinDetails(market.id);
      if (isExcludedAsset(details.data.categories)) continue;
      const entry = buildCatalogEntry(market, details.data, defillamaIndex);
      const projectId = await upsertProject(deps.db, entry.project);
      await addProjectIdentifiers(deps.db, projectId, entry.identifiers);
      await saveSnapshot(deps.db, "coingecko", details, projectId);
      snapshotsSaved += 1;
      entries.push(entry);
    } catch (error) {
      errors.push(`${market.id} : ${describeError(error)}`);
    }
  }

  await deactivateProjectsExcept(
    deps.db,
    entries.map((entry) => entry.project.slug),
  );
  return { source: "coingecko", snapshotsSaved, errors, entries };
}
