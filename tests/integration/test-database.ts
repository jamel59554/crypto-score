import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import type { Database } from "@/core/db/client";
import * as schema from "@/core/db/schema";

export const testDatabaseUrl = process.env.TEST_DATABASE_URL;

/** Base de test : migrée puis vidée. Ne jamais pointer TEST_DATABASE_URL vers une base réelle. */
export async function createTestDatabase(url: string): Promise<{ db: Database; close: () => Promise<void> }> {
  const connection = postgres(url, { max: 1, onnotice: () => {} });
  const db = drizzle(connection, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  await db.execute(
    sql`TRUNCATE score_components, scores, score_runs, scoring_models, qualitative_assessments, documents, metric_values, metric_definitions, raw_snapshots, project_identifiers, projects CASCADE`,
  );
  return { db, close: () => connection.end() };
}
