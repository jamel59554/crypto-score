export const DATA_SOURCES = ["coingecko", "defillama", "github", "rss", "web", "x"] as const;
export type DataSource = (typeof DATA_SOURCES)[number];

export const PROJECT_CATEGORIES = ["layer-1", "layer-2", "defi", "infrastructure", "other"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const IDENTIFIER_KINDS = ["coin", "protocol", "chain", "repo", "org"] as const;
export type IdentifierKind = (typeof IDENTIFIER_KINDS)[number];

export const SCORE_TYPES = ["reliability", "bright_future"] as const;
export type ScoreType = (typeof SCORE_TYPES)[number];

export const DOCUMENT_TYPES = ["news", "tweet", "doc_page"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const SCORE_RUN_STATUSES = ["running", "succeeded", "failed"] as const;
export type ScoreRunStatus = (typeof SCORE_RUN_STATUSES)[number];
