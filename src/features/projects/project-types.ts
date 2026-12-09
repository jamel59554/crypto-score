import type { DataSource, IdentifierKind, ProjectCategory } from "@/core/constants/data-sources";

export interface ProjectInput {
  readonly slug: string;
  readonly name: string;
  readonly symbol: string;
  readonly category: ProjectCategory;
  readonly marketCapRank: number | null;
}

export interface ProjectIdentifierInput {
  readonly source: DataSource;
  readonly kind: IdentifierKind;
  readonly externalId: string;
}

export interface Project extends ProjectInput {
  readonly id: string;
  readonly isActive: boolean;
}

export interface ProjectIdentifier extends ProjectIdentifierInput {
  readonly projectId: string;
}
