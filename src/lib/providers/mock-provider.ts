import type { ModelGenerationRequest, ModelProvider } from "@/lib/providers/model-provider";

export class MockProvider implements ModelProvider {
  readonly info = {
    provider: "mock",
    label: "Mock Provider",
    mode: "mock" as const,
    model: "email-twin-fallback-engine",
  };

  async generateStructuredResponse(request: ModelGenerationRequest) {
    return {
      task: request.task,
      message: "Mock provider delegates to Email Twin fallback services.",
    };
  }
}
