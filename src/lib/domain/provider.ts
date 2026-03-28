import { z } from "zod";

export const providerModeSchema = z.enum(["mock", "remote", "fallback", "placeholder"]);

export const providerMetaSchema = z.object({
  provider: z.string().min(1).max(80),
  label: z.string().min(1).max(80),
  mode: providerModeSchema,
  model: z.string().max(120).optional(),
  generatedAt: z.string().datetime(),
  fallbackReason: z.string().max(320).optional(),
});

export type ProviderMode = z.infer<typeof providerModeSchema>;
export type ProviderMeta = z.infer<typeof providerMetaSchema>;
