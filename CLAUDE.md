# CLAUDE.md — Guide de survie de crypto-score

Plateforme d'analyse fondamentale et technologique des cryptomonnaies. Chaque projet reçoit deux notes sur 10 :
**Fiabilité** (solidité actuelle) et **Avenir Radieux** (perspectives à 3–5 ans).

## Règle d'or

**Mise à jour impérative de `docs/architecture.md` après chaque création de feature.**

## Architecture (Architecture Relationnelle)

- `src/app/` : routes Next.js (pages + API). Minces : elles délèguent aux features.
- `src/core/` : logique transverse — config validée (Zod), client DB + schéma Drizzle, client HTTP, types de base, constantes, sécurité (limiteur de débit).
- `src/features/<domaine>/` : une feature autonome par domaine. API publique uniquement via `index.ts`.
- `src/utilities/` : fonctions pures et helpers techniques, sans effet de bord ni accès DB.
- `docs/` : documentation technique (`architecture.md`, `scoring-methodology.md`).
- `config/scoring-model.v<N>.json` : pondérations versionnées. Ne jamais modifier une version publiée : en créer une nouvelle.

Dépendances autorisées : `app → features → core | utilities`. `core` et `utilities` n'importent jamais une feature.
Une feature n'importe une autre feature que via `@/features/<nom>` (son `index.ts`). ESLint fait respecter ces règles.

## Conventions

- Fichiers et dossiers en kebab-case.
- TypeScript strict, **zéro `any`** (utiliser `unknown` + validation Zod).
- Exports nommés uniquement (export par défaut toléré seulement là où Next.js l'exige).
- Toute réponse d'API externe est validée par Zod avant stockage ; la réponse brute est conservée (`raw_snapshots`).
- Tout score doit rester traçable : version du modèle, composants par critère, sources et dates.
- Les notes produites par LLM citent leurs preuves (URL) et ne pèsent jamais plus de 35 % d'un score.

## Scripts

| Commande                               | Rôle                                    |
| -------------------------------------- | --------------------------------------- |
| `pnpm dev`                             | Serveur de développement Next.js        |
| `pnpm build`                           | Build de production                     |
| `pnpm lint`                            | ESLint (règles d'architecture incluses) |
| `pnpm typecheck`                       | Vérification TypeScript                 |
| `pnpm test`                            | Tests Vitest                            |
| `pnpm format`                          | Prettier                                |
| `pnpm db:generate` / `pnpm db:migrate` | Migrations Drizzle                      |
| `pnpm ingest:once`                     | Collecte complète manuelle              |

Variables d'environnement : voir `.env.example`.

Tests d'intégration : ils s'exécutent seulement si `TEST_DATABASE_URL` pointe vers une base PostgreSQL jetable
(elle est vidée à chaque passage).
