CREATE TYPE "public"."data_source" AS ENUM('coingecko', 'defillama', 'github', 'rss', 'web', 'x');--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('news', 'tweet', 'doc_page');--> statement-breakpoint
CREATE TYPE "public"."identifier_kind" AS ENUM('coin', 'protocol', 'chain', 'repo', 'org');--> statement-breakpoint
CREATE TYPE "public"."project_category" AS ENUM('layer-1', 'layer-2', 'defi', 'infrastructure', 'other');--> statement-breakpoint
CREATE TYPE "public"."score_run_status" AS ENUM('running', 'succeeded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."score_type" AS ENUM('reliability', 'bright_future');--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"type" "document_type" NOT NULL,
	"source" "data_source" NOT NULL,
	"url" text NOT NULL,
	"title" text,
	"content" text NOT NULL,
	"content_hash" text NOT NULL,
	"published_at" timestamp with time zone,
	"fetched_at" timestamp with time zone NOT NULL,
	CONSTRAINT "documents_url_unique" UNIQUE("url")
);
--> statement-breakpoint
CREATE TABLE "metric_definitions" (
	"key" text PRIMARY KEY NOT NULL,
	"unit" text NOT NULL,
	"source" "data_source" NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "metric_values" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"metric_key" text NOT NULL,
	"value" double precision NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"snapshot_id" uuid
);
--> statement-breakpoint
CREATE TABLE "project_identifiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"source" "data_source" NOT NULL,
	"kind" "identifier_kind" NOT NULL,
	"external_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"symbol" text NOT NULL,
	"category" "project_category" NOT NULL,
	"market_cap_rank" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "qualitative_assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"criterion_key" text NOT NULL,
	"score" real NOT NULL,
	"rationale" text NOT NULL,
	"evidence_urls" text[] DEFAULT '{}'::text[] NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "raw_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" "data_source" NOT NULL,
	"project_id" uuid,
	"endpoint" text NOT NULL,
	"http_status" integer NOT NULL,
	"payload" jsonb NOT NULL,
	"fetched_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "score_components" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"score_id" uuid NOT NULL,
	"pillar" text NOT NULL,
	"criterion" text NOT NULL,
	"raw_value" double precision,
	"normalized_value" real,
	"weight" real NOT NULL,
	"contribution" real NOT NULL,
	"source" text NOT NULL,
	"observed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "score_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scoring_model_version" integer NOT NULL,
	"status" "score_run_status" DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"run_id" uuid NOT NULL,
	"score_type" "score_type" NOT NULL,
	"value" real NOT NULL,
	"confidence" real NOT NULL,
	"is_provisional" boolean NOT NULL,
	"applied_cap" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scoring_models" (
	"version" integer PRIMARY KEY NOT NULL,
	"weights" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metric_values" ADD CONSTRAINT "metric_values_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metric_values" ADD CONSTRAINT "metric_values_metric_key_metric_definitions_key_fk" FOREIGN KEY ("metric_key") REFERENCES "public"."metric_definitions"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metric_values" ADD CONSTRAINT "metric_values_snapshot_id_raw_snapshots_id_fk" FOREIGN KEY ("snapshot_id") REFERENCES "public"."raw_snapshots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_identifiers" ADD CONSTRAINT "project_identifiers_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qualitative_assessments" ADD CONSTRAINT "qualitative_assessments_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raw_snapshots" ADD CONSTRAINT "raw_snapshots_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_components" ADD CONSTRAINT "score_components_score_id_scores_id_fk" FOREIGN KEY ("score_id") REFERENCES "public"."scores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_runs" ADD CONSTRAINT "score_runs_scoring_model_version_scoring_models_version_fk" FOREIGN KEY ("scoring_model_version") REFERENCES "public"."scoring_models"("version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_run_id_score_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."score_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "documents_project_published" ON "documents" USING btree ("project_id","published_at");--> statement-breakpoint
CREATE UNIQUE INDEX "metric_values_unique" ON "metric_values" USING btree ("project_id","metric_key","observed_at");--> statement-breakpoint
CREATE INDEX "metric_values_metric_time" ON "metric_values" USING btree ("metric_key","observed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "project_identifiers_unique" ON "project_identifiers" USING btree ("project_id","source","kind","external_id");--> statement-breakpoint
CREATE INDEX "project_identifiers_lookup" ON "project_identifiers" USING btree ("source","external_id");--> statement-breakpoint
CREATE INDEX "qualitative_assessments_project_criterion" ON "qualitative_assessments" USING btree ("project_id","criterion_key");--> statement-breakpoint
CREATE INDEX "raw_snapshots_source_fetched" ON "raw_snapshots" USING btree ("source","fetched_at");--> statement-breakpoint
CREATE INDEX "raw_snapshots_project" ON "raw_snapshots" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "score_components_score" ON "score_components" USING btree ("score_id");--> statement-breakpoint
CREATE UNIQUE INDEX "scores_unique" ON "scores" USING btree ("project_id","run_id","score_type");