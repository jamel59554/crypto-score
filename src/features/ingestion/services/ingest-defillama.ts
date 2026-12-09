import type { Database } from "@/core/db/client";
import type { DefillamaClient } from "../connectors/defillama/defillama-client";
import { describeError, type IngestionReport } from "../ingestion-types";
import { saveSnapshot } from "./snapshot-store";

/** TVL (protocoles et chaînes), frais et revenus : endpoints globaux, filtrés plus tard par metrics. */
export async function ingestDefillama(deps: {
  readonly db: Database;
  readonly defillama: DefillamaClient;
}): Promise<IngestionReport> {
  const calls = [
    () => deps.defillama.fetchProtocols(),
    () => deps.defillama.fetchChains(),
    () => deps.defillama.fetchFeesOverview("dailyFees"),
    () => deps.defillama.fetchFeesOverview("dailyRevenue"),
  ];
  const errors: string[] = [];
  let snapshotsSaved = 0;
  for (const call of calls) {
    try {
      await saveSnapshot(deps.db, "defillama", await call());
      snapshotsSaved += 1;
    } catch (error) {
      errors.push(describeError(error));
    }
  }
  return { source: "defillama", snapshotsSaved, errors };
}
