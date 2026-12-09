import { z } from "zod";

const optionalNumber = z
  .number()
  .nullable()
  .optional()
  .transform((value) => value ?? null);

export const defillamaProtocolSchema = z.looseObject({
  slug: z.string(),
  name: z.string(),
  gecko_id: z
    .string()
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  category: z.string().nullable().optional(),
  chains: z.array(z.string()).optional().default([]),
  tvl: optionalNumber,
  change_7d: optionalNumber,
  audits: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((value) => (value === null || value === undefined ? null : Number(value))),
  audit_links: z.array(z.string()).optional().default([]),
  listedAt: optionalNumber,
});
export const defillamaProtocolsSchema = z.array(defillamaProtocolSchema);
export type DefillamaProtocol = z.infer<typeof defillamaProtocolSchema>;

export const defillamaChainSchema = z.looseObject({
  name: z.string(),
  gecko_id: z
    .string()
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  tvl: optionalNumber,
  tokenSymbol: z.string().nullable().optional(),
});
export const defillamaChainsSchema = z.array(defillamaChainSchema);
export type DefillamaChain = z.infer<typeof defillamaChainSchema>;

export const defillamaOverviewEntrySchema = z.looseObject({
  name: z.string(),
  slug: z.string().optional(),
  defillamaId: z.union([z.string(), z.number()]).optional(),
  total24h: optionalNumber,
  total30d: optionalNumber,
  total1y: optionalNumber,
});
export const defillamaOverviewSchema = z.looseObject({
  protocols: z.array(defillamaOverviewEntrySchema),
});
export type DefillamaOverviewEntry = z.infer<typeof defillamaOverviewEntrySchema>;
