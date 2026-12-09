import type { z } from "zod";
import { createRateLimiter, type RateLimiter } from "@/core/security/rate-limiter";
import type { SourceResponse } from "@/core/types/source-response";
import { exponentialBackoffMs, parseRetryAfterMs } from "@/utilities/backoff";
import { sleep } from "@/utilities/sleep";

export type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export interface HttpClientOptions {
  readonly baseUrl: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly minIntervalMs?: number;
  readonly maxRetries?: number;
  readonly timeoutMs?: number;
  readonly fetchFn?: FetchFn;
  readonly sleepFn?: (ms: number) => Promise<void>;
}

export interface GetJsonOptions {
  readonly query?: Readonly<Record<string, string | number | boolean>>;
  /** GitHub renvoie 202 pendant le calcul des statistiques : on réessaie. */
  readonly retryOnAccepted?: boolean;
}

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly endpoint: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export class ResponseValidationError extends Error {
  constructor(
    message: string,
    readonly endpoint: string,
    readonly raw: unknown,
  ) {
    super(message);
    this.name = "ResponseValidationError";
  }
}

export interface HttpClient {
  getJson<TSchema extends z.ZodType>(
    path: string,
    schema: TSchema,
    options?: GetJsonOptions,
  ): Promise<SourceResponse<z.infer<TSchema>>>;
}

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

export function createHttpClient(options: HttpClientOptions): HttpClient {
  const fetchFn: FetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
  const wait = options.sleepFn ?? sleep;
  const maxRetries = options.maxRetries ?? 4;
  const timeoutMs = options.timeoutMs ?? 30_000;
  const limiter: RateLimiter = createRateLimiter(options.minIntervalMs ?? 0);

  return {
    async getJson(path, schema, getOptions = {}) {
      const url = new URL(
        path.replace(/^\//, ""),
        options.baseUrl.endsWith("/") ? options.baseUrl : `${options.baseUrl}/`,
      );
      for (const [key, value] of Object.entries(getOptions.query ?? {})) {
        url.searchParams.set(key, String(value));
      }
      const endpoint = `${url.pathname}${url.search}`;

      for (let attempt = 0; ; attempt += 1) {
        await limiter.acquire();
        const response = await fetchFn(url.toString(), {
          headers: { Accept: "application/json", ...options.headers },
          signal: AbortSignal.timeout(timeoutMs),
        });

        const shouldRetry =
          RETRYABLE_STATUSES.has(response.status) ||
          (getOptions.retryOnAccepted === true && response.status === 202);
        if (shouldRetry && attempt < maxRetries) {
          const retryAfter = parseRetryAfterMs(response.headers.get("retry-after"));
          await wait(retryAfter ?? exponentialBackoffMs(attempt));
          continue;
        }
        if (!response.ok || response.status === 202) {
          throw new HttpError(`HTTP ${response.status} sur ${endpoint}`, response.status, endpoint);
        }

        const raw: unknown = await response.json();
        const parsed = schema.safeParse(raw);
        if (!parsed.success) {
          throw new ResponseValidationError(
            `Réponse inattendue sur ${endpoint} : ${parsed.error.message}`,
            endpoint,
            raw,
          );
        }
        return { data: parsed.data, raw, endpoint, httpStatus: response.status, fetchedAt: new Date() };
      }
    },
  };
}
