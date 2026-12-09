export type GithubTarget =
  | { readonly kind: "repo"; readonly owner: string; readonly repo: string }
  | { readonly kind: "org"; readonly owner: string };

const NAME_PATTERN = /^[A-Za-z0-9_.-]+$/;

/** Transforme une URL GitHub (dépôt ou organisation) en cible exploitable. Retourne undefined sinon. */
export function parseGithubUrl(url: string): GithubTarget | undefined {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return undefined;
  }
  if (parsed.hostname !== "github.com" && parsed.hostname !== "www.github.com") return undefined;
  const [owner, rawRepo] = parsed.pathname.split("/").filter((part) => part.length > 0);
  if (owner === undefined || !NAME_PATTERN.test(owner)) return undefined;
  if (rawRepo === undefined) return { kind: "org", owner };
  const repo = rawRepo.replace(/\.git$/, "");
  if (!NAME_PATTERN.test(repo)) return undefined;
  return { kind: "repo", owner, repo };
}

export function githubTargetToExternalId(target: GithubTarget): string {
  return target.kind === "repo" ? `${target.owner}/${target.repo}` : target.owner;
}
