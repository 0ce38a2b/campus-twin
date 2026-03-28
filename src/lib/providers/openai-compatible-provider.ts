import type { ModelGenerationRequest, ModelProvider } from "@/lib/providers/model-provider";

export class OpenAICompatibleProvider implements ModelProvider {
  readonly info;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(options?: { apiKey?: string; baseUrl?: string; model?: string }) {
    this.apiKey = options?.apiKey ?? process.env.OPENAI_COMPATIBLE_API_KEY ?? "";
    this.baseUrl = (options?.baseUrl ?? process.env.OPENAI_COMPATIBLE_BASE_URL ?? "https://api.openai.com/v1").replace(
      /\/$/,
      "",
    );
    this.model = options?.model ?? process.env.OPENAI_COMPATIBLE_MODEL ?? "gpt-4o-mini";

    this.info = {
      provider: "openai-compatible",
      label: "OpenAI-Compatible",
      mode: "remote" as const,
      model: this.model,
    };
  }

  async generateStructuredResponse(request: ModelGenerationRequest) {
    if (!this.apiKey) {
      throw new Error("OPENAI_COMPATIBLE_API_KEY is missing.");
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: request.temperature ?? 0.25,
        messages: [
          {
            role: "system",
            content: request.systemPrompt,
          },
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
      throw new Error(`Remote provider failed (${response.status}): ${errorText}`);
    }

    const payload = await response.json();
    return payload?.choices?.[0]?.message?.content ?? payload;
  }
}
