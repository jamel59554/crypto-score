import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  COINGECKO_API_KEY: z.string().min(1).optional(),
  GITHUB_TOKEN: z.string().min(1).optional(),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  X_BEARER_TOKEN: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | undefined;

/** Lit et valide les variables d'environnement une seule fois. Lève une erreur explicite si invalides. */
export function getEnv(source: Record<string, string | undefined> = process.env): Env {
  if (cachedEnv) return cachedEnv;
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const parsed = envSchema.safeParse(cleaned);
  if (!parsed.success) {
    throw new Error(`Variables d'environnement invalides :\n${z.prettifyError(parsed.error)}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = undefined;
}
