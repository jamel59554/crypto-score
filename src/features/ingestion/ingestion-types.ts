import type { DataSource } from "@/core/constants/data-sources";

export interface IngestionReport {
  readonly source: DataSource;
  readonly snapshotsSaved: number;
  readonly errors: readonly string[];
}

export function describeError(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}
