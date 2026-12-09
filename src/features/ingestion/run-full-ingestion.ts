import type { Database } from "@/core/db/client";
import type { IngestionClients } from "./create-ingestion-clients";
import type { IngestionReport } from "./ingestion-types";
import { ingestCoingeckoMarkets } from "./services/ingest-coingecko-markets";
import { ingestDefillama } from "./services/ingest-defillama";
import { ingestGithub } from "./services/ingest-github";
import { syncProjectCatalog } from "./services/sync-project-catalog";

/** Enchaîne périmètre puis collecte de toutes les sources chiffrées. */
export async function runFullIngestion(db: Database, clients: IngestionClients): Promise<IngestionReport[]> {
  const catalog = await syncProjectCatalog({
    db,
    coingecko: clients.coingecko,
    defillama: clients.defillama,
  });
  return [
    { source: catalog.source, snapshotsSaved: catalog.snapshotsSaved, errors: catalog.errors },
    await ingestCoingeckoMarkets({ db, coingecko: clients.coingecko }),
    await ingestDefillama({ db, defillama: clients.defillama }),
    await ingestGithub({ db, github: clients.github }),
  ];
}
