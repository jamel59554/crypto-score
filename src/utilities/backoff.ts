/** Délai exponentiel plafonné : 500 ms, 1 s, 2 s, 4 s… */
export function exponentialBackoffMs(attempt: number, baseMs = 500, maxMs = 30_000): number {
  return Math.min(maxMs, baseMs * 2 ** attempt);
}

/** Interprète un en-tête Retry-After (secondes ou date HTTP). Retourne undefined si absent ou illisible. */
export function parseRetryAfterMs(header: string | null, now: Date = new Date()): number | undefined {
  if (header === null || header.trim() === "") return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  if (Number.isNaN(date)) return undefined;
  return Math.max(0, date - now.getTime());
}
