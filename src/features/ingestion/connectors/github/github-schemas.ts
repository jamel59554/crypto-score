import { z } from "zod";

export const githubRepoSchema = z.looseObject({
  full_name: z.string(),
  stargazers_count: z.number(),
  forks_count: z.number(),
  open_issues_count: z.number(),
  archived: z.boolean(),
  fork: z.boolean(),
  created_at: z.string(),
  pushed_at: z.string().nullable(),
});
export const githubReposSchema = z.array(githubRepoSchema);
export type GithubRepo = z.infer<typeof githubRepoSchema>;

/** /stats/commit_activity : 52 semaines, la plus récente en dernier. */
export const githubCommitActivitySchema = z.array(
  z.looseObject({ week: z.number(), total: z.number(), days: z.array(z.number()) }),
);
export type GithubCommitActivity = z.infer<typeof githubCommitActivitySchema>;

/** /stats/contributors : historique hebdomadaire par auteur (100 principaux contributeurs). */
export const githubContributorStatsSchema = z.array(
  z.looseObject({
    total: z.number(),
    author: z.looseObject({ login: z.string() }).nullable(),
    weeks: z.array(z.looseObject({ w: z.number(), a: z.number(), d: z.number(), c: z.number() })),
  }),
);
export type GithubContributorStats = z.infer<typeof githubContributorStatsSchema>;

export const githubReleasesSchema = z.array(
  z.looseObject({
    tag_name: z.string(),
    draft: z.boolean(),
    prerelease: z.boolean(),
    published_at: z.string().nullable(),
  }),
);
export type GithubReleases = z.infer<typeof githubReleasesSchema>;
