import type {
  ConnectionRecommendationsResponse,
  RecommendConnectionsInput,
  TwinBuildInput,
  TwinBuildResponse,
  TwinProfile,
} from "@/lib/domain/email-twin";
import {
  connectionRecommendationsResponseSchema,
  twinBuildResponseSchema,
} from "@/lib/domain/email-twin";
import type { ProviderMeta } from "@/lib/domain/provider";
import {
  buildMockRecommendationsResponse,
  buildMockTwinBuildResponse,
  calculateAlignmentScore,
  computeMissingSignals,
} from "@/lib/email-twin/mock";
import { clamp } from "@/lib/utils";

function tryParseJson(value: string) {
  try {
    return JSON.parse(value);
  } catch {
    const fencedMatch = value.match(/```(?:json)?\s*([\s\S]*?)```/i);

    if (fencedMatch?.[1]) {
      try {
        return JSON.parse(fencedMatch[1]);
      } catch {
        return null;
      }
    }

    const firstBrace = value.indexOf("{");
    const lastBrace = value.lastIndexOf("}");

    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(value.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }

    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function maybeString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function maybeStringList(value: unknown, fallback: string[] = []) {
  if (!Array.isArray(value)) {
    return fallback;
  }

  const result = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);

  return result.length > 0 ? Array.from(new Set(result)) : fallback;
}

function maybeNumber(value: unknown, fallback: number) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return clamp(Math.round(value), 0, 100);
  }

  if (typeof value === "string") {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return clamp(Math.round(parsed), 0, 100);
    }
  }

  return fallback;
}

function mergeTwinProfile(candidate: unknown, fallback: TwinProfile, input: TwinBuildInput): TwinProfile {
  const record = asRecord(candidate);
  const merged: TwinProfile = {
    identitySummary: maybeString(record?.identitySummary, fallback.identitySummary),
    currentFocus: maybeStringList(record?.currentFocus, fallback.currentFocus).slice(0, 6),
    goals: maybeStringList(record?.goals, fallback.goals).slice(0, 6),
    interests: maybeStringList(record?.interests, fallback.interests).slice(0, 8),
    preferredTone: maybeString(record?.preferredTone, fallback.preferredTone),
    socialStyle: maybeString(record?.socialStyle, fallback.socialStyle),
    emailVoice: maybeString(record?.emailVoice, fallback.emailVoice),
    redFlagsToAvoid: maybeStringList(record?.redFlagsToAvoid, fallback.redFlagsToAvoid).slice(0, 6),
    connectionPreferences: maybeStringList(record?.connectionPreferences, fallback.connectionPreferences).slice(0, 6),
    alignmentScore: 0,
  };

  merged.alignmentScore = maybeNumber(record?.alignmentScore, calculateAlignmentScore(merged, input.messages));
  return merged;
}

export function normalizeTwinBuildResponse(
  candidate: unknown,
  input: TwinBuildInput,
  meta: Omit<ProviderMeta, "generatedAt"> & { generatedAt?: string },
): TwinBuildResponse {
  const fallback = buildMockTwinBuildResponse(input, { meta });
  const candidateObject =
    typeof candidate === "string" ? tryParseJson(candidate) : asRecord(candidate) ? candidate : null;
  const record = asRecord(candidateObject);

  if (!record) {
    return fallback;
  }

  const twinProfile = mergeTwinProfile(record.twinProfile, fallback.twinProfile, input);
  const normalized: TwinBuildResponse = {
    assistantMessage: maybeString(record.assistantMessage, fallback.assistantMessage),
    twinProfile,
    missingSignals: maybeStringList(record.missingSignals, computeMissingSignals(twinProfile)).slice(0, 6),
    suggestedPrompts: maybeStringList(record.suggestedPrompts, fallback.suggestedPrompts).slice(0, 4),
    meta: {
      ...meta,
      generatedAt: meta.generatedAt ?? new Date().toISOString(),
    },
  };

  const parsed = twinBuildResponseSchema.safeParse(normalized);
  return parsed.success ? parsed.data : fallback;
}

function normalizeDraftEmail(
  candidate: unknown,
  fallback: ConnectionRecommendationsResponse["recommendations"][number]["draftEmail"],
) {
  const record = asRecord(candidate);

  return {
    subject: maybeString(record?.subject, fallback.subject),
    body: maybeString(record?.body, fallback.body),
    softerVersion: maybeString(record?.softerVersion, fallback.softerVersion ?? fallback.body),
    bolderVersion: maybeString(record?.bolderVersion, fallback.bolderVersion ?? fallback.body),
  };
}

export function normalizeRecommendationsResponse(
  candidate: unknown,
  input: RecommendConnectionsInput,
  meta: Omit<ProviderMeta, "generatedAt"> & { generatedAt?: string },
): ConnectionRecommendationsResponse {
  const fallback = buildMockRecommendationsResponse(input, { meta });
  const candidateObject =
    typeof candidate === "string" ? tryParseJson(candidate) : asRecord(candidate) ? candidate : null;
  const record = asRecord(candidateObject);

  if (!record) {
    return fallback;
  }

  const normalizedRecommendations = Array.isArray(record.recommendations)
    ? record.recommendations
        .map((item, index) => {
          const fallbackItem = fallback.recommendations[index] ?? fallback.recommendations[0];
          const itemRecord = asRecord(item);

          if (!itemRecord) {
            return fallbackItem;
          }

          return {
            personName: maybeString(itemRecord.personName, fallbackItem.personName),
            personEmail: maybeString(itemRecord.personEmail, fallbackItem.personEmail ?? "") || undefined,
            personContext: maybeString(itemRecord.personContext, fallbackItem.personContext ?? "") || undefined,
            reasonToConnect: maybeString(itemRecord.reasonToConnect, fallbackItem.reasonToConnect),
            whyNow: maybeString(itemRecord.whyNow, fallbackItem.whyNow),
            openingAngle: maybeString(itemRecord.openingAngle, fallbackItem.openingAngle),
            expectedValue: maybeString(itemRecord.expectedValue, fallbackItem.expectedValue),
            draftEmail: normalizeDraftEmail(itemRecord.draftEmail, fallbackItem.draftEmail),
            followUpSuggestion:
              maybeString(itemRecord.followUpSuggestion, fallbackItem.followUpSuggestion ?? "") || undefined,
            source: maybeString(itemRecord.source, fallbackItem.source ?? "") || undefined,
          };
        })
        .slice(0, 3)
    : fallback.recommendations;

  const normalized: ConnectionRecommendationsResponse = {
    headline: maybeString(record.headline, fallback.headline),
    poolLabel: maybeString(record.poolLabel, fallback.poolLabel),
    recommendations:
      normalizedRecommendations.length > 0 ? normalizedRecommendations : fallback.recommendations,
    candidateCount: input.candidateContacts?.length ?? fallback.candidateCount,
    meta: {
      ...meta,
      generatedAt: meta.generatedAt ?? new Date().toISOString(),
    },
  };

  const parsed = connectionRecommendationsResponseSchema.safeParse(normalized);
  return parsed.success ? parsed.data : fallback;
}
