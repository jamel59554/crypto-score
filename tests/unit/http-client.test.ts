import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createHttpClient, HttpError, ResponseValidationError, type FetchFn } from "@/core/http/http-client";

const schema = z.object({ ok: z.boolean() });

function sequenceFetch(responses: Response[]): FetchFn & { calls: string[] } {
  const calls: string[] = [];
  const fn = vi.fn(async (input: string) => {
    calls.push(input);
    const next = responses.shift();
    if (!next) throw new Error("Pas de réponse prévue");
    return next;
  });
  return Object.assign(fn, { calls });
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

describe("createHttpClient", () => {
  const noWait = async () => {};

  it("construit l'URL avec les paramètres et valide la réponse", async () => {
    const fetchFn = sequenceFetch([json({ ok: true, extra: 1 })]);
    const client = createHttpClient({ baseUrl: "https://api.example.com/v3", fetchFn, sleepFn: noWait });
    const result = await client.getJson("/coins", schema, { query: { page: 2 } });
    expect(fetchFn.calls[0]).toBe("https://api.example.com/v3/coins?page=2");
    expect(result.data).toEqual({ ok: true });
    expect(result.raw).toEqual({ ok: true, extra: 1 });
    expect(result.endpoint).toBe("/v3/coins?page=2");
  });

  it("réessaie après un 429 en respectant Retry-After", async () => {
    const waits: number[] = [];
    const fetchFn = sequenceFetch([json({}, 429, { "retry-after": "2" }), json({ ok: true })]);
    const client = createHttpClient({
      baseUrl: "https://api.example.com",
      fetchFn,
      sleepFn: async (ms) => {
        waits.push(ms);
      },
    });
    await expect(client.getJson("/x", schema)).resolves.toMatchObject({ data: { ok: true } });
    expect(waits).toEqual([2000]);
  });

  it("réessaie sur 202 uniquement si demandé", async () => {
    const client = createHttpClient({
      baseUrl: "https://api.example.com",
      fetchFn: sequenceFetch([json({}, 202), json({ ok: true })]),
      sleepFn: noWait,
    });
    await expect(client.getJson("/stats", schema, { retryOnAccepted: true })).resolves.toMatchObject({
      httpStatus: 200,
    });

    const strict = createHttpClient({
      baseUrl: "https://api.example.com",
      fetchFn: sequenceFetch([json({}, 202)]),
      sleepFn: noWait,
    });
    await expect(strict.getJson("/stats", schema)).rejects.toBeInstanceOf(HttpError);
  });

  it("abandonne après le nombre maximal de tentatives", async () => {
    const client = createHttpClient({
      baseUrl: "https://api.example.com",
      fetchFn: sequenceFetch([json({}, 503), json({}, 503)]),
      sleepFn: noWait,
      maxRetries: 1,
    });
    await expect(client.getJson("/x", schema)).rejects.toMatchObject({ status: 503 });
  });

  it("signale une réponse au format inattendu en gardant le brut", async () => {
    const client = createHttpClient({
      baseUrl: "https://api.example.com",
      fetchFn: sequenceFetch([json({ ok: "oui" })]),
      sleepFn: noWait,
    });
    const error = await client.getJson("/x", schema).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ResponseValidationError);
    expect((error as ResponseValidationError).raw).toEqual({ ok: "oui" });
  });
});
