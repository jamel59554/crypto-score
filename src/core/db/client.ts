import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnv } from "@/core/config/env";
import * as schema from "@/core/db/schema";

export type Database = PostgresJsDatabase<typeof schema>;

let cachedDb: Database | undefined;

/** Client Drizzle partagé, créé à la première utilisation. */
export function getDb(): Database {
  if (cachedDb) return cachedDb;
  const connection = postgres(getEnv().DATABASE_URL, { max: 10, prepare: false });
  cachedDb = drizzle(connection, { schema });
  return cachedDb;
}
