import type { ModelGenerationRequest, ModelProvider } from "@/lib/providers/model-provider";

type AnthropicTextBlock = {
  type?: string;
  text?: string;
};

type AnthropicMessagesResponse = {
  content?: AnthropicTextBlock[];
};

function joinTextBlocks(payload: AnthropicMessagesResponse) {
  if (!Array.isArray(payload.content)) {
    return "";
  }

  return payload.content
    .filter((block) => block?.type === "text" && typeof block.text === "string")
    .map((block) => block.text?.trim() ?? "")
    .filter(Boolean)
    .join("\n")
    .trim();
}

export class MiniMaxProvider implements ModelProvider {
  readonly info;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly anthropicVersion: string;

  constructor(options?: {
    apiKey?: string;
    baseUrl?: string;
    model?: string;
    anthropicVersion?: string;
  }) {
    this.apiKey = options?.apiKey ?? process.env.ANTHROPIC_API_KEY ?? process.env.MINIMAX_API_KEY ?? "";
    this.baseUrl = (
      options?.baseUrl ??
      process.env.ANTHROPIC_BASE_URL ??
      process.env.MINIMAX_BASE_URL ??
      "https://api.minimaxi.com/anthropic"
    ).replace(/\/$/, "");
    this.model =
      options?.model ??
      process.env.ANTHROPIC_MODEL ??
      process.env.MINIMAX_MODEL ??
      process.env.MODEL_NAME ??
      "MiniMax-M2.7";
    this.anthropicVersion =
      options?.anthropicVersion ?? process.env.ANTHROPIC_VERSION ?? "2023-06-01";

    this.info = {
      provider: "minimax",
      label: "MiniMax Token Plan",
      mode: "remote" as const,
      model: this.model,
    };
  }

  async generateStructuredResponse(request: ModelGenerationRequest) {
    if (!this.apiKey) {
      throw new Error("ANTHROPIC_API_KEY or MINIMAX_API_KEY is missing.");
    }

    const response = await fetch(`${this.baseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": this.anthropicVersion,
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: request.maxTokens ?? 1800,
        temperature: request.temperature ?? 0.2,
        system: request.systemPrompt,
        messages: [
          {
            role: "user",
            content: request.userPrompt,
          },
        ],
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`MiniMax provider failed (${response.status}): ${errorText}`);
    }

    const payload = (await response.json()) as AnthropicMessagesResponse;
    return joinTextBlocks(payload) || payload;
  }
}
