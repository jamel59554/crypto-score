import { describe, expect, it } from "vitest";
import { githubTargetToExternalId, parseGithubUrl } from "@/utilities/github-url";

describe("parseGithubUrl", () => {
  it("reconnaît un dépôt", () => {
    expect(parseGithubUrl("https://github.com/bitcoin/bitcoin")).toEqual({
      kind: "repo",
      owner: "bitcoin",
      repo: "bitcoin",
    });
    expect(parseGithubUrl("https://github.com/solana-labs/solana.git/")).toEqual({
      kind: "repo",
      owner: "solana-labs",
      repo: "solana",
    });
  });
  it("reconnaît une organisation", () => {
    expect(parseGithubUrl("https://github.com/ethereum")).toEqual({ kind: "org", owner: "ethereum" });
  });
  it("rejette les autres hôtes et les URL invalides", () => {
    expect(parseGithubUrl("https://gitlab.com/foo/bar")).toBeUndefined();
    expect(parseGithubUrl("pas une url")).toBeUndefined();
    expect(parseGithubUrl("https://github.com/")).toBeUndefined();
  });
  it("produit l'identifiant externe", () => {
    expect(githubTargetToExternalId({ kind: "repo", owner: "a", repo: "b" })).toBe("a/b");
    expect(githubTargetToExternalId({ kind: "org", owner: "a" })).toBe("a");
  });
});
