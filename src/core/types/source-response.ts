/** Réponse d'une API externe : la donnée validée et le brut conservé pour raw_snapshots. */
export interface SourceResponse<TData> {
  readonly data: TData;
  readonly raw: unknown;
  readonly endpoint: string;
  readonly httpStatus: number;
  readonly fetchedAt: Date;
}
