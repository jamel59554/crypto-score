import type { Database } from "@/core/db/client";
import { listActiveIdentifiers } from "@/features/projects";
import type { CoingeckoClient } from "../connectors/coingecko/coingecko-client";
import { describeError, type IngestionReport } from "../ingestion-types";
import { saveSnapshot } from "./snapshot-store";

const CHUNK_SIZE = 100;

/** Données de marché (prix, capitalisation, offre, volume) des projets actifs. */
export async function ingestCoingeckoMarkets(deps: {
  readonly db: Database;
  readonly coingecko: CoingeckoClient;
}): Promise<IngestionReport> {
  const coinIds = (await listActiveIdentifiers(deps.db, "coingecko", ["coin"])).map((id) => id.externalId);
  const errors: string[] = [];
  let snapshotsSaved = 0;
  for (let start = 0; start < coinIds.length; start += CHUNK_SIZE) {
    const chunk = coinIds.slice(start, start + CHUNK_SIZE);
    try {
      await saveSnapshot(deps.db, "coingecko", await deps.coingecko.fetchMarketsByIds(chunk));
      snapshotsSaved += 1;
    } catch (error) {
      errors.push(`marchés ${start}-${start + chunk.length} : ${describeError(error)}`);
    }
  }
  return { source: "coingecko", snapshotsSaved, errors };
}
