import type { ModelGenerationRequest, ModelProvider, ProviderId } from "@/lib/providers/model-provider";
import { toTitleCase } from "@/lib/utils";

export class PlaceholderRemoteProvider implements ModelProvider {
  readonly info;

  constructor(private readonly providerId: Exclude<ProviderId, "mock" | "openai-compatible" | "minimax">) {
    this.info = {
      provider: providerId,
      label: `${toTitleCase(providerId)} Placeholder`,
      mode: "placeholder" as const,
      model: process.env.MODEL_NAME,
    };
  }

  async generateStructuredResponse(request: ModelGenerationRequest) {
    void request;
    throw new Error(
      `${this.providerId} provider is reserved in the architecture but not implemented yet. Use MODEL_PROVIDER=minimax, MODEL_PROVIDER=openai-compatible, or MODEL_PROVIDER=mock.`,
    );
  }
}
