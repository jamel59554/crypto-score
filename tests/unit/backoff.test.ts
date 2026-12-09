import { describe, expect, it } from "vitest";
import { exponentialBackoffMs, parseRetryAfterMs } from "@/utilities/backoff";

describe("exponentialBackoffMs", () => {
  it("double à chaque tentative et reste plafonné", () => {
    expect([0, 1, 2, 3].map((attempt) => exponentialBackoffMs(attempt))).toEqual([500, 1000, 2000, 4000]);
    expect(exponentialBackoffMs(20)).toBe(30_000);
  });
});

describe("parseRetryAfterMs", () => {
  it("lit des secondes", () => expect(parseRetryAfterMs("3")).toBe(3000));
  it("lit une date HTTP", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    expect(parseRetryAfterMs("Wed, 09 Dec 2026 12:00:10 GMT", now)).toBe(10_000);
  });
  it("ignore une valeur absente ou illisible", () => {
    expect(parseRetryAfterMs(null)).toBeUndefined();
    expect(parseRetryAfterMs("bientôt")).toBeUndefined();
  });
});
