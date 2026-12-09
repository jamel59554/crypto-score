import type { DataSource } from "@/core/constants/data-sources";
import type { Database } from "@/core/db/client";
import { rawSnapshots } from "@/core/db/schema";
import type { SourceResponse } from "@/core/types/source-response";

/** Conserve la réponse brute d'une API (règle : tout score doit rester recalculable). */
export async function saveSnapshot(
  db: Database,
  source: DataSource,
  response: SourceResponse<unknown>,
  projectId: string | null = null,
): Promise<string> {
  const [row] = await db
    .insert(rawSnapshots)
    .values({
      source,
      projectId,
      endpoint: response.endpoint,
      httpStatus: response.httpStatus,
      payload: response.raw,
      fetchedAt: response.fetchedAt,
    })
    .returning({ id: rawSnapshots.id });
  if (!row) throw new Error(`Échec de l'enregistrement du snapshot ${source} ${response.endpoint}`);
  return row.id;
}
