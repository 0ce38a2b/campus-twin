import type {
  CandidateContact,
  ConnectionRecommendation,
  ConnectionRecommendationsResponse,
  RecommendConnectionsInput,
  TwinBuildInput,
  TwinBuildResponse,
  TwinChatMessage,
  TwinProfile,
} from "@/lib/domain/email-twin";
import type { ProviderMeta } from "@/lib/domain/provider";
import { demoCandidateContacts } from "@/lib/email-twin/sample-contacts";
import { clamp } from "@/lib/utils";

function getUserMessages(messages: TwinChatMessage[]) {
  return messages.filter((message) => message.role === "user").map((message) => message.content.trim());
}

function dedupe(items: string[]) {
  return Array.from(new Set(items.filter(Boolean)));
}

function detectTopicSignals(text: string) {
  const lower = text.toLowerCase();
  const signals: string[] = [];

  if (/(ai|model|llm|hackathon|product)/.test(lower)) {
    signals.push("AI product building");
  }

  if (/(startup|founder|build|launch)/.test(lower)) {
    signals.push("building something new");
  }

  if (/(research|professor|lab|study)/.test(lower)) {
    signals.push("research-informed work");
  }

  if (/(design|story|writing|creative)/.test(lower)) {
    signals.push("clear storytelling");
  }

  if (/(community|people|network|connect)/.test(lower)) {
    signals.push("intentional relationship building");
  }

  return signals;
}

export function emptyTwinProfile(): TwinProfile {
  return {
    identitySummary: "Still forming. The twin needs a few more grounded details about the user.",
    currentFocus: [],
    goals: [],
    interests: [],
    preferredTone: "Clear and thoughtful",
    socialStyle: "Selective, intentional, and more comfortable with meaningful outreach than broad networking.",
    emailVoice: "Concise, warm, and direct without sounding performative.",
    redFlagsToAvoid: [],
    connectionPreferences: [],
    alignmentScore: 18,
  };
}

export function calculateAlignmentScore(profile: TwinProfile, messages: TwinChatMessage[]) {
  const signalBuckets = [
    profile.identitySummary ? 12 : 0,
    profile.currentFocus.length > 0 ? 10 : 0,
    profile.goals.length > 0 ? 10 : 0,
    profile.interests.length > 0 ? 8 : 0,
    profile.preferredTone ? 8 : 0,
    profile.socialStyle ? 8 : 0,
    profile.emailVoice ? 8 : 0,
    profile.redFlagsToAvoid.length > 0 ? 6 : 0,
    profile.connectionPreferences.length > 0 ? 10 : 0,
    Math.min(getUserMessages(messages).length * 6, 20),
  ];

  return clamp(signalBuckets.reduce((sum, score) => sum + score, 0), 18, 96);
}

export function computeMissingSignals(profile: TwinProfile) {
  const missing: string[] = [];

  if (profile.currentFocus.length === 0) {
    missing.push("What the user is actively working on right now");
  }

  if (profile.goals.length === 0) {
    missing.push("What outcomes the user wants over the next few months");
  }

  if (profile.connectionPreferences.length === 0) {
    missing.push("What kinds of people the user actually wants to meet");
  }

  if (profile.redFlagsToAvoid.length === 0) {
    missing.push("What kinds of outreach styles or asks the user dislikes");
  }

  return missing.slice(0, 4);
}

export function buildMockTwinBuildResponse(
  input: TwinBuildInput,
  options?: { meta?: Omit<ProviderMeta, "generatedAt"> & { generatedAt?: string } },
): TwinBuildResponse {
  const userMessages = getUserMessages(input.messages);
  const joined = userMessages.join(" ");
  const detectedSignals = dedupe(userMessages.flatMap(detectTopicSignals));
  const baseProfile = emptyTwinProfile();

  const profile: TwinProfile = {
    identitySummary:
      userMessages.length > 0
        ? `A thoughtful builder who is trying to turn broad ambition into the right conversations. Current notes suggest someone focused on ${detectedSignals[0] ?? "clarifying direction"} and wanting outreach to feel useful, not random.`
        : baseProfile.identitySummary,
    currentFocus: dedupe([detectedSignals[0], detectedSignals[1], joined.includes("email") ? "sharpening outreach" : "clarifying next moves"]).slice(0, 3),
    goals: dedupe([
      joined.toLowerCase().includes("intern") ? "find relevant internship or operator opportunities" : "",
      joined.toLowerCase().includes("startup") ? "build momentum around an early-stage idea" : "",
      "meet people who can unlock better context, introductions, or collaboration",
    ]).slice(0, 3),
    interests: dedupe([...detectedSignals, "useful conversations over shallow networking"]).slice(0, 5),
    preferredTone: joined.includes("formal") ? "Professional and polished" : "Warm, sharp, and natural",
    socialStyle: "Prefers meaningful, context-rich introductions over cold volume. Responds best when there is a clear reason to connect.",
    emailVoice: "Short, thoughtful, and specific. Friendly without sounding needy.",
    redFlagsToAvoid: dedupe([
      "vague networking asks",
      "too much self-promotion",
      joined.toLowerCase().includes("spam") ? "spammy follow-ups" : "",
    ]).slice(0, 4),
    connectionPreferences: dedupe([
      "people with relevant context, not just prestige",
      detectedSignals.includes("AI product building") ? "operators who understand applied AI" : "",
      detectedSignals.includes("research-informed work") ? "people who bridge research and practice" : "",
      "people who can create compounding relationships over time",
    ]).slice(0, 4),
    alignmentScore: 0,
  };

  profile.alignmentScore = calculateAlignmentScore(profile, input.messages);
  const missingSignals = computeMissingSignals(profile);
  const assistantMessage =
    missingSignals.length > 0
      ? `Your twin has a decent outline, but one thing is still blurry: ${missingSignals[0]}. Tell me about that next, with one concrete example.`
      : "Your twin is coherent enough to start making connection decisions. If you want it sharper, add one more note about the kinds of people you want in your orbit.";

  return {
    assistantMessage,
    twinProfile: profile,
    missingSignals,
    suggestedPrompts: [
      "What am I actively trying to unlock this month?",
      "What kind of people energize me after a conversation?",
      "What makes an outreach email feel wrong for me?",
    ].slice(0, missingSignals.length > 0 ? 3 : 2),
    meta: options?.meta
      ? {
          ...options.meta,
          generatedAt: options.meta.generatedAt ?? new Date().toISOString(),
        }
      : undefined,
  };
}

function scoreContact(contact: CandidateContact, input: RecommendConnectionsInput) {
  const profileText = [
    input.twinProfile.identitySummary,
    ...input.twinProfile.currentFocus,
    ...input.twinProfile.goals,
    ...input.twinProfile.interests,
    ...input.twinProfile.connectionPreferences,
  ]
    .join(" ")
    .toLowerCase();

  return (contact.tags ?? []).reduce(
    (sum, tag) => sum + (profileText.includes(tag.toLowerCase().split(" ")[0]) ? 8 : 2),
    0,
  );
}

function buildFallbackDraft(contact: CandidateContact, profile: TwinProfile) {
  const focus = profile.currentFocus[0] ?? profile.goals[0] ?? "a new direction I am shaping";
  const reason = contact.tags[0] ?? "this area";
  const subject = `Quick note on ${focus}`;
  const body = `Hi ${contact.personName.split(" ")[0]},\n\nI have been thinking seriously about ${focus}, and your work around ${reason} came back to mind. We met through ${contact.source ?? "a previous connection pool"} and I remember your perspective feeling unusually useful.\n\nI would love to share a short update on what I am building toward and ask one or two specific questions if you are open to it.\n\nBest,\n[Your Name]`;
  const softerVersion = `Hi ${contact.personName.split(" ")[0]},\n\nI hope you are doing well. I have been revisiting ${focus} recently, and your work around ${reason} felt especially relevant. If you are open, I would love to send a short update and get your perspective.\n\nBest,\n[Your Name]`;
  const bolderVersion = `Hi ${contact.personName.split(" ")[0]},\n\nI am actively moving on ${focus} and think a conversation with you could be unusually high-signal right now. You sit close to ${reason}, which is exactly the lens I need. If you are open, I would love to trade notes or ask a few sharp questions.\n\nBest,\n[Your Name]`;

  return { subject, body, softerVersion, bolderVersion };
}

function buildFallbackRecommendation(contact: CandidateContact, profile: TwinProfile): ConnectionRecommendation {
  const focus = profile.currentFocus[0] ?? profile.goals[0] ?? "your current direction";

  return {
    personName: contact.personName,
    personEmail: contact.email,
    personContext: contact.personContext,
    reasonToConnect: `${contact.personName} sits close to ${focus} and can add context, introductions, or taste that your current profile says you value.`,
    whyNow: `Your twin sees a timing match: you are not looking for random networking, you are looking for leverage around ${focus}. This is one of the few people in the pool who can actually move that forward.`,
    openingAngle: `Lead with the specific update or question that touches ${contact.tags[0] ?? "their work"}. Do not send a broad “would love to connect” note.`,
    expectedValue: `Best case, this turns into sharper context, a more credible next step, or one warm introduction that compounds later.`,
    draftEmail: buildFallbackDraft(contact, profile),
    followUpSuggestion: "If there is no reply after 5-7 days, follow up with one concrete update instead of a generic bump.",
    source: contact.source ?? "Demo relationship pool",
  };
}

export function buildMockRecommendationsResponse(
  input: RecommendConnectionsInput,
  options?: { meta?: Omit<ProviderMeta, "generatedAt"> & { generatedAt?: string } },
): ConnectionRecommendationsResponse {
  const contacts = input.candidateContacts?.length ? input.candidateContacts : demoCandidateContacts;
  const topContacts = [...contacts]
    .sort((left, right) => scoreContact(right, input) - scoreContact(left, input))
    .slice(0, 3);

  return {
    headline: "Your twin recommends who matters next.",
    poolLabel: contacts === demoCandidateContacts ? "Demo relationship pool" : "Imported connection pool",
    recommendations: topContacts.map((contact) => buildFallbackRecommendation(contact, input.twinProfile)),
    candidateCount: contacts.length,
    meta: options?.meta
      ? {
          ...options.meta,
          generatedAt: options.meta.generatedAt ?? new Date().toISOString(),
        }
      : undefined,
  };
}
