import { createHttpClient, type FetchFn, type HttpClient } from "@/core/http/http-client";
import type { SourceResponse } from "@/core/types/source-response";
import {
  githubCommitActivitySchema,
  githubContributorStatsSchema,
  githubReleasesSchema,
  githubRepoSchema,
  githubReposSchema,
  type GithubCommitActivity,
  type GithubContributorStats,
  type GithubReleases,
  type GithubRepo,
} from "./github-schemas";

export interface GithubClient {
  fetchRepo(fullName: string): Promise<SourceResponse<GithubRepo>>;
  fetchOrgRepos(org: string): Promise<SourceResponse<GithubRepo[]>>;
  fetchCommitActivity(fullName: string): Promise<SourceResponse<GithubCommitActivity>>;
  fetchContributorStats(fullName: string): Promise<SourceResponse<GithubContributorStats>>;
  fetchReleases(fullName: string): Promise<SourceResponse<GithubReleases>>;
}

export interface GithubClientOptions {
  readonly token?: string | undefined;
  readonly fetchFn?: FetchFn;
  readonly http?: HttpClient;
}

const BASE_URL = "https://api.github.com";

export function createGithubClient(options: GithubClientOptions = {}): GithubClient {
  const http =
    options.http ??
    createHttpClient({
      baseUrl: BASE_URL,
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      // Avec jeton : 5 000 req/h ≈ 1 req toutes les 0,72 s.
      minIntervalMs: options.token ? 750 : 60_000,
      maxRetries: 6,
      ...(options.fetchFn ? { fetchFn: options.fetchFn } : {}),
    });

  const repoPath = (fullName: string) => `/repos/${fullName.split("/").map(encodeURIComponent).join("/")}`;

  return {
    fetchRepo(fullName) {
      return http.getJson(repoPath(fullName), githubRepoSchema);
    },
    fetchOrgRepos(org) {
      return http.getJson(`/orgs/${encodeURIComponent(org)}/repos`, githubReposSchema, {
        query: { per_page: 100, sort: "pushed", type: "public" },
      });
    },
    fetchCommitActivity(fullName) {
      return http.getJson(`${repoPath(fullName)}/stats/commit_activity`, githubCommitActivitySchema, {
        retryOnAccepted: true,
      });
    },
    fetchContributorStats(fullName) {
      return http.getJson(`${repoPath(fullName)}/stats/contributors`, githubContributorStatsSchema, {
        retryOnAccepted: true,
      });
    },
    fetchReleases(fullName) {
      return http.getJson(`${repoPath(fullName)}/releases`, githubReleasesSchema, {
        query: { per_page: 100 },
      });
    },
  };
}
