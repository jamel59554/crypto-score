import { getDb } from "@/core/db/client";
import { createIngestionClients } from "../create-ingestion-clients";
import { runFullIngestion } from "../run-full-ingestion";

/** Lance une collecte complète à la main : `pnpm ingest:once`. Les jobs planifiés viendront avec la feature jobs. */
async function main(): Promise<void> {
  const reports = await runFullIngestion(getDb(), createIngestionClients());
  for (const report of reports) {
    console.log(`${report.source} : ${report.snapshotsSaved} snapshots, ${report.errors.length} erreurs`);
    for (const error of report.errors) console.log(`  - ${error}`);
  }
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
