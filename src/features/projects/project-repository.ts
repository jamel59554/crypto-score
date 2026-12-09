import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { DataSource, IdentifierKind } from "@/core/constants/data-sources";
import type { Database } from "@/core/db/client";
import { projectIdentifiers, projects } from "@/core/db/schema";
import type { Project, ProjectIdentifier, ProjectIdentifierInput, ProjectInput } from "./project-types";

/** Crée ou met à jour un projet par son slug et le réactive. Retourne son id. */
export async function upsertProject(db: Database, input: ProjectInput): Promise<string> {
  const [row] = await db
    .insert(projects)
    .values({ ...input, isActive: true })
    .onConflictDoUpdate({
      target: projects.slug,
      set: {
        name: input.name,
        symbol: input.symbol,
        category: input.category,
        marketCapRank: input.marketCapRank,
        isActive: true,
        updatedAt: sql`now()`,
      },
    })
    .returning({ id: projects.id });
  if (!row) throw new Error(`Échec de l'enregistrement du projet ${input.slug}`);
  return row.id;
}

export async function addProjectIdentifiers(
  db: Database,
  projectId: string,
  identifiers: readonly ProjectIdentifierInput[],
): Promise<void> {
  if (identifiers.length === 0) return;
  await db
    .insert(projectIdentifiers)
    .values(identifiers.map((identifier) => ({ ...identifier, projectId })))
    .onConflictDoNothing();
}

/** Désactive les projets sortis du périmètre (on garde leur historique). */
export async function deactivateProjectsExcept(db: Database, activeSlugs: readonly string[]): Promise<void> {
  if (activeSlugs.length === 0) return;
  await db
    .update(projects)
    .set({ isActive: false, updatedAt: sql`now()` })
    .where(and(eq(projects.isActive, true), notInArray(projects.slug, [...activeSlugs])));
}

export async function listActiveProjects(db: Database): Promise<Project[]> {
  return db
    .select({
      id: projects.id,
      slug: projects.slug,
      name: projects.name,
      symbol: projects.symbol,
      category: projects.category,
      marketCapRank: projects.marketCapRank,
      isActive: projects.isActive,
    })
    .from(projects)
    .where(eq(projects.isActive, true))
    .orderBy(projects.marketCapRank);
}

/** Identifiants d'une source pour les projets actifs (ex. tous les dépôts GitHub). */
export async function listActiveIdentifiers(
  db: Database,
  source: DataSource,
  kinds?: readonly IdentifierKind[],
): Promise<ProjectIdentifier[]> {
  const conditions = [eq(projects.isActive, true), eq(projectIdentifiers.source, source)];
  if (kinds && kinds.length > 0) conditions.push(inArray(projectIdentifiers.kind, [...kinds]));
  return db
    .select({
      projectId: projectIdentifiers.projectId,
      source: projectIdentifiers.source,
      kind: projectIdentifiers.kind,
      externalId: projectIdentifiers.externalId,
    })
    .from(projectIdentifiers)
    .innerJoin(projects, eq(projects.id, projectIdentifiers.projectId))
    .where(and(...conditions));
}
