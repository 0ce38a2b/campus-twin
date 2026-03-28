import { MockProvider } from "@/lib/providers/mock-provider";
import { MiniMaxProvider } from "@/lib/providers/minimax-provider";
import { OpenAICompatibleProvider } from "@/lib/providers/openai-compatible-provider";
import { PlaceholderRemoteProvider } from "@/lib/providers/placeholder-remote-provider";
import type { ModelProvider, ProviderId } from "@/lib/providers/model-provider";

function resolveProviderId(): ProviderId {
  const selected = (process.env.MODEL_PROVIDER ?? "mock").trim().toLowerCase() as ProviderId;

  switch (selected) {
    case "mock":
    case "openai-compatible":
    case "anthropic":
    case "gemini":
    case "minimax":
    case "local":
      return selected;
    default:
      return "mock";
  }
}

export function getModelProvider(): ModelProvider {
  const providerId = resolveProviderId();

  switch (providerId) {
    case "mock":
      return new MockProvider();
    case "openai-compatible":
      return new OpenAICompatibleProvider();
    case "minimax":
      return new MiniMaxProvider();
    case "anthropic":
    case "gemini":
    case "local":
      return new PlaceholderRemoteProvider(providerId);
  }
}
