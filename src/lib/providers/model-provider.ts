import type { ProviderMeta } from "@/lib/domain/provider";

export type ProviderId =
  | "mock"
  | "openai-compatible"
  | "anthropic"
  | "gemini"
  | "minimax"
  | "local";

export type ModelTask = "build_twin" | "recommend_connections";

export type ProviderInfo = Omit<ProviderMeta, "generatedAt" | "fallbackReason">;

export type ModelGenerationRequest = {
  task: ModelTask;
  systemPrompt: string;
  userPrompt: string;
  payload?: unknown;
  temperature?: number;
  maxTokens?: number;
};

export interface ModelProvider {
  readonly info: ProviderInfo;
  generateStructuredResponse(request: ModelGenerationRequest): Promise<unknown>;
}
