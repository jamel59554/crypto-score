import type { GithubRepo } from "../connectors/github/github-schemas";

/** Pour une organisation GitHub, garde les dépôts actifs les plus suivis (ni forks, ni archivés). */
export function selectOrgRepos(repos: readonly GithubRepo[], limit: number): GithubRepo[] {
  return repos
    .filter((repo) => !repo.fork && !repo.archived)
    .toSorted((left, right) => right.stargazers_count - left.stargazers_count)
    .slice(0, limit);
}
