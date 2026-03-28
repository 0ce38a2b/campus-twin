import {
  recommendConnectionsInputSchema,
  twinBuildInputSchema,
  type ConnectionRecommendationsResponse,
  type RecommendConnectionsInput,
  type TwinBuildResponse,
} from "@/lib/domain/email-twin";
import { buildMockRecommendationsResponse, buildMockTwinBuildResponse } from "@/lib/email-twin/mock";
import { normalizeRecommendationsResponse, normalizeTwinBuildResponse } from "@/lib/email-twin/normalize";
import { buildConnectionsPrompt, buildTwinPrompt } from "@/lib/email-twin/prompts";
import { demoCandidateContacts } from "@/lib/email-twin/sample-contacts";
import { getModelProvider } from "@/lib/providers/provider-factory";

export async function buildTwin(input: unknown): Promise<TwinBuildResponse> {
  const parsedInput = twinBuildInputSchema.parse(input);
  const provider = getModelProvider();

  if (provider.info.provider === "mock") {
    return buildMockTwinBuildResponse(parsedInput, { meta: provider.info });
  }

  try {
    const { systemPrompt, userPrompt } = buildTwinPrompt(parsedInput);
    const rawResult = await provider.generateStructuredResponse({
      task: "build_twin",
      systemPrompt,
      userPrompt,
      payload: parsedInput,
      temperature: 0.25,
      maxTokens: 1600,
    });

    return normalizeTwinBuildResponse(rawResult, parsedInput, provider.info);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown provider error";

    return buildMockTwinBuildResponse(parsedInput, {
      meta: {
        ...provider.info,
        mode: "fallback",
        fallbackReason: message,
      },
    });
  }
}

export async function recommendConnections(input: unknown): Promise<ConnectionRecommendationsResponse> {
  const parsedInput = recommendConnectionsInputSchema.parse(input);
  const normalizedInput: RecommendConnectionsInput = {
    ...parsedInput,
    candidateContacts:
      parsedInput.candidateContacts && parsedInput.candidateContacts.length > 0
        ? parsedInput.candidateContacts
        : demoCandidateContacts,
  };
  const provider = getModelProvider();

  if (provider.info.provider === "mock") {
    return buildMockRecommendationsResponse(normalizedInput, { meta: provider.info });
  }

  try {
    const { systemPrompt, userPrompt } = buildConnectionsPrompt(
      normalizedInput,
      normalizedInput.candidateContacts ?? demoCandidateContacts,
    );
    const rawResult = await provider.generateStructuredResponse({
      task: "recommend_connections",
      systemPrompt,
      userPrompt,
      payload: normalizedInput,
      temperature: 0.3,
      maxTokens: 2200,
    });

    return normalizeRecommendationsResponse(rawResult, normalizedInput, provider.info);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown provider error";

    return buildMockRecommendationsResponse(normalizedInput, {
      meta: {
        ...provider.info,
        mode: "fallback",
        fallbackReason: message,
      },
    });
  }
}
