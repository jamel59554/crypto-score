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

## Modèle de données (V1)

`projects`, `project_identifiers`, `raw_snapshots`, `metric_definitions`, `metric_values`, `documents`,
`qualitative_assessments`, `scoring_models`, `score_runs`, `scores`, `score_components`.
Le schéma Drizzle vivra dans `src/core/db/schema.ts`.
