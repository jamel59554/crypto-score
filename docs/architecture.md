# Architecture — crypto-score

Document de référence, à mettre à jour après chaque création de feature.
Proposition détaillée validée le 9 décembre 2026 (stack, sources, scoring, modèle de données).

## Stack

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · PostgreSQL (Supabase) + Drizzle ORM ·
worker Node + pg-boss · Zod · API Claude pour l'analyse qualitative · Vitest.

## Modules prévus pour la V1 (MVP)

| Feature                | Responsabilité                                                                                                             | Statut |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------ |
| `projects`             | Catalogue des projets suivis, catégorie, correspondance des identifiants entre sources                                     | Prévu  |
| `ingestion`            | Un connecteur par source (CoinGecko, DefiLlama, GitHub, flux RSS, pages web). Stocke le brut en JSONB                      | Prévu  |
| `metrics`              | Transforme le brut en séries temporelles normalisées (`metric_values`)                                                     | Prévu  |
| `qualitative-analysis` | Pipeline LLM : documents → notes par critère selon une grille, avec preuves citées                                         | Prévu  |
| `scoring`              | Calcule Fiabilité et Avenir Radieux : percentiles par catégorie, poids versionnés, plafonds, confiance, détail par critère | Prévu  |
| `dashboard`            | Classement filtrable, fiche projet avec contributions et historique                                                        | Prévu  |
| `jobs`                 | Planification pg-boss : ingestion quotidienne, analyse LLM hebdomadaire, recalcul des scores                               | Prévu  |

Reporté en V2 : connecteur X/Twitter, données on-chain avancées, calendriers de déblocage, alertes.

## Interactions majeures entre features

```
projects ──(identifiants)──► ingestion ◄── jobs (planifie ingestion, analyse, recalcul)
sources externes ──────────► ingestion
ingestion ──(brut)──────────► metrics ──(métriques)──────────────► scoring ──► dashboard
ingestion ──(documents)─────► qualitative-analysis ──(notes + preuves)──► scoring
```

- `scoring` est le seul module qui combine chiffré et qualitatif.
- `dashboard` lit uniquement les résultats de `scoring` et le catalogue `projects`.
- Aucune feature ne lit directement les tables d'une autre : elle passe par l'`index.ts` public.

## Détail des features livrées

### `projects`

API publique (`@/features/projects`) : `upsertProject`, `addProjectIdentifiers`, `deactivateProjectsExcept`,
`listActiveProjects`, `listActiveIdentifiers`. Toutes reçoivent la base en paramètre (`Database`).

### `ingestion`

- `connectors/<source>/` : client HTTP + schémas Zod par source. Les schémas sont permissifs (`looseObject`) :
  un champ ajouté par l'API ne casse rien, un champ attendu manquant lève `ResponseValidationError`.
- `catalog/` : règles pures du périmètre — exclusions (stablecoins, wrapped, bridged, liquid staking, RWA),
  correspondance catégorie CoinGecko → catégorie interne (L2 prioritaire sur L1), liens DefiLlama par `gecko_id`,
  dépôts GitHub (URL de dépôt ou d'organisation ; pour une organisation, les 5 dépôts actifs les plus suivis).
- `services/` : `syncProjectCatalog` (top 100 CoinGecko → 50 projets retenus, projets sortis désactivés),
  `ingestCoingeckoMarkets`, `ingestDefillama` (protocoles, chaînes, frais, revenus), `ingestGithub`
  (dépôt, commits hebdo, contributeurs, releases). Chaque réponse est conservée dans `raw_snapshots` ;
  une erreur sur un projet est consignée dans le rapport sans interrompre la collecte.
- `runFullIngestion` enchaîne le tout ; `pnpm ingest:once` le lance à la main en attendant la feature `jobs`.

Dépendance : `ingestion → projects` (jamais l'inverse).

### Transverse (`core`, `utilities`)

- `core/http/http-client.ts` : GET JSON avec limiteur de débit par source, reprises sur 429/5xx (Retry-After),
  reprise optionnelle sur 202 (statistiques GitHub), validation Zod, conservation du brut.
- `core/db/schema.ts` : les 11 tables ; migration initiale dans `drizzle/`.
- `utilities/` : `backoff`, `github-url`, `sleep`.

## Modèle de données (V1)

`projects`, `project_identifiers`, `raw_snapshots`, `metric_definitions`, `metric_values`, `documents`,
`qualitative_assessments`, `scoring_models`, `score_runs`, `scores`, `score_components`.
Le schéma Drizzle vivra dans `src/core/db/schema.ts`.
