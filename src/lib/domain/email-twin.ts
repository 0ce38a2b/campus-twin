import { z } from "zod";
import { providerMetaSchema } from "@/lib/domain/provider";

const shortText = z.string().trim().min(1).max(220);
const mediumText = z.string().trim().min(1).max(420);
const longText = z.string().trim().min(1).max(1200);

export const twinChatMessageSchema = z.object({
  role: z.enum(["assistant", "user"]),
  content: z.string().trim().min(1).max(2400),
  createdAt: z.string().optional(),
});

export const twinProfileSchema = z.object({
  identitySummary: mediumText,
  currentFocus: z.array(shortText).max(6),
  goals: z.array(shortText).max(6),
  interests: z.array(shortText).max(8),
  preferredTone: shortText,
  socialStyle: mediumText,
  emailVoice: mediumText,
  redFlagsToAvoid: z.array(shortText).max(6),
  connectionPreferences: z.array(shortText).max(6),
  alignmentScore: z.number().min(0).max(100),
});

export const candidateContactSchema = z.object({
  id: z.string().min(1).max(80),
  personName: shortText,
  email: z.string().email().optional(),
  title: shortText.optional(),
  organization: shortText.optional(),
  personContext: mediumText.optional(),
  relationshipNote: mediumText.optional(),
  tags: z.array(shortText).max(8).default([]),
  source: shortText.optional(),
});

export const draftEmailSchema = z.object({
  subject: shortText,
  body: longText,
  softerVersion: longText.optional(),
  bolderVersion: longText.optional(),
});

export const connectionRecommendationSchema = z.object({
  personName: shortText,
  personEmail: z.string().email().optional(),
  personContext: mediumText.optional(),
  reasonToConnect: mediumText,
  whyNow: mediumText,
  openingAngle: mediumText,
  expectedValue: mediumText,
  draftEmail: draftEmailSchema,
  followUpSuggestion: mediumText.optional(),
  source: shortText.optional(),
});

export const twinBuildInputSchema = z.object({
  messages: z.array(twinChatMessageSchema).min(1).max(24),
  existingProfile: twinProfileSchema.partial().optional(),
});

export const twinBuildResponseSchema = z.object({
  assistantMessage: mediumText,
  twinProfile: twinProfileSchema,
  missingSignals: z.array(shortText).max(6),
  suggestedPrompts: z.array(shortText).max(4),
  meta: providerMetaSchema.optional(),
});

export const recommendConnectionsInputSchema = z.object({
  twinProfile: twinProfileSchema,
  candidateContacts: z.array(candidateContactSchema).min(3).max(24).optional(),
});

export const connectionRecommendationsResponseSchema = z.object({
  headline: mediumText,
  poolLabel: shortText,
  recommendations: z.array(connectionRecommendationSchema).min(1).max(3),
  candidateCount: z.number().min(1).max(100),
  meta: providerMetaSchema.optional(),
});

export const gmailDraftRequestSchema = z.object({
  to: z.string().email(),
  subject: shortText,
  body: longText,
});

export const gmailConnectionStateSchema = z.object({
  configured: z.boolean(),
  connected: z.boolean(),
  mode: z.enum([
    "blocked",
    "oauth_ready",
    "session_connected",
    "env_refresh_token",
    "simulation",
    "connection_error",
  ]),
  missingEnv: z.array(shortText),
  connectUrl: z.string().url().optional(),
  note: mediumText,
  redirectUri: z.string().url(),
  appBaseUrl: z.string().url(),
  gmailMode: shortText,
  accountEmail: z.string().email().optional(),
  messagesTotal: z.number().min(0).optional(),
  threadsTotal: z.number().min(0).optional(),
  historyId: shortText.optional(),
  errorStep: shortText.optional(),
  errorReason: mediumText.optional(),
  testRecipient: z.string().email().optional(),
});

export const gmailDraftResponseSchema = z.object({
  status: z.enum(["created", "simulation", "error"]),
  note: mediumText,
  draftId: shortText.optional(),
  messageId: shortText.optional(),
  openUrl: z.string().url().optional(),
  effectiveTo: z.string().email().optional(),
  draftPreview: gmailDraftRequestSchema.optional(),
  missingEnv: z.array(shortText).optional(),
  error: mediumText.optional(),
  details: mediumText.optional(),
});

export type TwinChatMessage = z.infer<typeof twinChatMessageSchema>;
export type TwinProfile = z.infer<typeof twinProfileSchema>;
export type CandidateContact = z.infer<typeof candidateContactSchema>;
export type ConnectionRecommendation = z.infer<typeof connectionRecommendationSchema>;
export type TwinBuildInput = z.infer<typeof twinBuildInputSchema>;
export type TwinBuildResponse = z.infer<typeof twinBuildResponseSchema>;
export type RecommendConnectionsInput = z.infer<typeof recommendConnectionsInputSchema>;
export type ConnectionRecommendationsResponse = z.infer<typeof connectionRecommendationsResponseSchema>;
export type GmailConnectionState = z.infer<typeof gmailConnectionStateSchema>;
export type GmailDraftResponse = z.infer<typeof gmailDraftResponseSchema>;
