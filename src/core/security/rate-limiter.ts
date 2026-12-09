import { sleep } from "@/utilities/sleep";

/** Espace les appels d'au moins `minIntervalMs` (un limiteur par source externe). */
export interface RateLimiter {
  acquire(): Promise<void>;
}

export function createRateLimiter(minIntervalMs: number, now: () => number = Date.now): RateLimiter {
  let nextSlot = 0;
  return {
    async acquire() {
      const current = now();
      const slot = Math.max(current, nextSlot);
      nextSlot = slot + minIntervalMs;
      const wait = slot - current;
      if (wait > 0) await sleep(wait);
    },
  };
}
