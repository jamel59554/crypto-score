import type { Database } from "@/core/db/client";
import { listActiveIdentifiers, type ProjectIdentifier } from "@/features/projects";
import { selectOrgRepos } from "../catalog/select-org-repos";
import type { GithubClient } from "../connectors/github/github-client";
import { describeError, type IngestionReport } from "../ingestion-types";
import { saveSnapshot } from "./snapshot-store";

export interface IngestGithubOptions {
  /** Dépôts retenus quand le projet ne déclare qu'une organisation. */
  readonly reposPerOrg?: number;
}

/** Activité de développement : métadonnées, commits hebdo, contributeurs, releases. */
export async function ingestGithub(
  deps: { readonly db: Database; readonly github: GithubClient },
  options: IngestGithubOptions = {},
): Promise<IngestionReport> {
  const reposPerOrg = options.reposPerOrg ?? 5;
  const identifiers = await listActiveIdentifiers(deps.db, "github", ["repo", "org"]);
  const errors: string[] = [];
  let snapshotsSaved = 0;

  const resolveRepos = async (identifier: ProjectIdentifier): Promise<string[]> => {
    if (identifier.kind === "repo") return [identifier.externalId];
    const orgRepos = await deps.github.fetchOrgRepos(identifier.externalId);
    await saveSnapshot(deps.db, "github", orgRepos, identifier.projectId);
    snapshotsSaved += 1;
    return selectOrgRepos(orgRepos.data, reposPerOrg).map((repo) => repo.full_name);
  };

  for (const identifier of identifiers) {
    let repos: string[];
    try {
      repos = await resolveRepos(identifier);
    } catch (error) {
      errors.push(`${identifier.externalId} : ${describeError(error)}`);
      continue;
    }
    for (const fullName of repos) {
      const calls = [
        () => deps.github.fetchRepo(fullName),
        () => deps.github.fetchCommitActivity(fullName),
        () => deps.github.fetchContributorStats(fullName),
        () => deps.github.fetchReleases(fullName),
      ];
      for (const call of calls) {
        try {
          await saveSnapshot(deps.db, "github", await call(), identifier.projectId);
          snapshotsSaved += 1;
        } catch (error) {
          errors.push(`${fullName} : ${describeError(error)}`);
        }
      }
    }
  }
  return { source: "github", snapshotsSaved, errors };
}
