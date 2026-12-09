import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  DATA_SOURCES,
  DOCUMENT_TYPES,
  IDENTIFIER_KINDS,
  PROJECT_CATEGORIES,
  SCORE_RUN_STATUSES,
  SCORE_TYPES,
} from "@/core/constants/data-sources";

export const dataSourceEnum = pgEnum("data_source", DATA_SOURCES);
export const projectCategoryEnum = pgEnum("project_category", PROJECT_CATEGORIES);
export const identifierKindEnum = pgEnum("identifier_kind", IDENTIFIER_KINDS);
export const scoreTypeEnum = pgEnum("score_type", SCORE_TYPES);
export const documentTypeEnum = pgEnum("document_type", DOCUMENT_TYPES);
export const scoreRunStatusEnum = pgEnum("score_run_status", SCORE_RUN_STATUSES);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  symbol: text("symbol").notNull(),
  category: projectCategoryEnum("category").notNull(),
  marketCapRank: integer("market_cap_rank"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectIdentifiers = pgTable(
  "project_identifiers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    source: dataSourceEnum("source").notNull(),
    kind: identifierKindEnum("kind").notNull(),
    externalId: text("external_id").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("project_identifiers_unique").on(table.projectId, table.source, table.kind, table.externalId),
    index("project_identifiers_lookup").on(table.source, table.externalId),
  ],
);

export const rawSnapshots = pgTable(
  "raw_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: dataSourceEnum("source").notNull(),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
    endpoint: text("endpoint").notNull(),
    httpStatus: integer("http_status").notNull(),
    payload: jsonb("payload").notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("raw_snapshots_source_fetched").on(table.source, table.fetchedAt),
    index("raw_snapshots_project").on(table.projectId),
  ],
);

export const metricDefinitions = pgTable("metric_definitions", {
  key: text("key").primaryKey(),
  unit: text("unit").notNull(),
  source: dataSourceEnum("source").notNull(),
  description: text("description").notNull(),
});

export const metricValues = pgTable(
  "metric_values",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    metricKey: text("metric_key")
      .notNull()
      .references(() => metricDefinitions.key),
    value: doublePrecision("value").notNull(),
    observedAt: timestamp("observed_at", { withTimezone: true }).notNull(),
    snapshotId: uuid("snapshot_id").references(() => rawSnapshots.id, { onDelete: "set null" }),
  },
  (table) => [
    uniqueIndex("metric_values_unique").on(table.projectId, table.metricKey, table.observedAt),
    index("metric_values_metric_time").on(table.metricKey, table.observedAt),
  ],
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    type: documentTypeEnum("type").notNull(),
    source: dataSourceEnum("source").notNull(),
    url: text("url").notNull().unique(),
    title: text("title"),
    content: text("content").notNull(),
    contentHash: text("content_hash").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("documents_project_published").on(table.projectId, table.publishedAt)],
);

export const qualitativeAssessments = pgTable(
  "qualitative_assessments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    criterionKey: text("criterion_key").notNull(),
    score: real("score").notNull(),
    rationale: text("rationale").notNull(),
    evidenceUrls: text("evidence_urls")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    model: text("model").notNull(),
    promptVersion: text("prompt_version").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("qualitative_assessments_project_criterion").on(table.projectId, table.criterionKey)],
);

export const scoringModels = pgTable("scoring_models", {
  version: integer("version").primaryKey(),
  weights: jsonb("weights").notNull(),
  createdAt: createdAt(),
});

export const scoreRuns = pgTable("score_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  scoringModelVersion: integer("scoring_model_version")
    .notNull()
    .references(() => scoringModels.version),
  status: scoreRunStatusEnum("status").notNull().default("running"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const scores = pgTable(
  "scores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    runId: uuid("run_id")
      .notNull()
      .references(() => scoreRuns.id, { onDelete: "cascade" }),
    scoreType: scoreTypeEnum("score_type").notNull(),
    value: real("value").notNull(),
    confidence: real("confidence").notNull(),
    isProvisional: boolean("is_provisional").notNull(),
    appliedCap: real("applied_cap"),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("scores_unique").on(table.projectId, table.runId, table.scoreType)],
);

export const scoreComponents = pgTable(
  "score_components",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scoreId: uuid("score_id")
      .notNull()
      .references(() => scores.id, { onDelete: "cascade" }),
    pillar: text("pillar").notNull(),
    criterion: text("criterion").notNull(),
    rawValue: doublePrecision("raw_value"),
    normalizedValue: real("normalized_value"),
    weight: real("weight").notNull(),
    contribution: real("contribution").notNull(),
    source: text("source").notNull(),
    observedAt: timestamp("observed_at", { withTimezone: true }),
  },
  (table) => [index("score_components_score").on(table.scoreId)],
);
