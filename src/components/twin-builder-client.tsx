"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import {
  twinBuildResponseSchema,
  type TwinBuildResponse,
  type TwinChatMessage,
  type TwinProfile,
} from "@/lib/domain/email-twin";
import { emptyTwinProfile } from "@/lib/email-twin/mock";
import { EMAIL_TWIN_SESSION_STORAGE_KEY } from "@/lib/storage";

type TwinSessionState = {
  messages: TwinChatMessage[];
  twinProfile: TwinProfile;
  missingSignals: string[];
  suggestedPrompts: string[];
};

const starterAssistantMessage =
  "I am your campus twin. Tell me what you are building, who matters, and how you like to write.";

const demoBrief =
  "I am a student builder working on AI products and hackathon projects. Right now I want to meet product-minded operators, researchers who can sharpen my thinking, and people who are good at connecting ideas to real users. I hate vague networking emails. My style is warm, concise, and thoughtful. I want conversations that can compound into mentorship, collaboration, or introductions.";

function createInitialSession(): TwinSessionState {
  return {
    messages: [
      {
        role: "assistant",
        content: starterAssistantMessage,
      },
    ],
    twinProfile: emptyTwinProfile(),
    missingSignals: ["Current focus", "Who to reach"],
    suggestedPrompts: ["What are you building right now?", "Who do you want around you?"],
  };
}

function parseStoredSession(value: string | null): TwinSessionState | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as TwinSessionState;
    return parsed?.messages?.length ? parsed : null;
  } catch {
    return null;
  }
}

export function TwinBuilderClient() {
  const [session, setSession] = useState<TwinSessionState>(createInitialSession);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    const stored = parseStoredSession(window.localStorage.getItem(EMAIL_TWIN_SESSION_STORAGE_KEY));

    if (stored) {
      setSession(stored);
    }

    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    window.localStorage.setItem(EMAIL_TWIN_SESSION_STORAGE_KEY, JSON.stringify(session));
  }, [hasHydrated, session]);

  async function runTwinBuild(userMessage: string) {
    const trimmed = userMessage.trim();

    if (!trimmed || isLoading) {
      return;
    }

    const nextMessages: TwinChatMessage[] = [
      ...session.messages,
      {
        role: "user",
        content: trimmed,
      },
    ];

    setSession((current) => ({
      ...current,
      messages: nextMessages,
    }));
    setDraft("");
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/twin/build", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: nextMessages,
          existingProfile: session.twinProfile,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.details ?? payload?.error ?? "Twin build request failed.");
      }

      const parsed = twinBuildResponseSchema.parse(payload) as TwinBuildResponse;

      setSession({
        messages: [
          ...nextMessages,
          {
            role: "assistant",
            content: parsed.assistantMessage,
          },
        ],
        twinProfile: parsed.twinProfile,
        missingSignals: parsed.missingSignals,
        suggestedPrompts: parsed.suggestedPrompts,
      });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unknown twin build error";
      setError(message);
      setSession((current) => ({
        ...current,
        messages: current.messages.slice(0, -1),
      }));
      setDraft(trimmed);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <section className="border-2 border-black bg-[var(--surface-strong)]">
        <div className="border-b-2 border-black bg-[var(--yellow)] px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.34em] text-black/72">Build</div>
              <h1 className="text-3xl font-semibold tracking-[-0.07em] text-black sm:text-4xl">Train your twin.</h1>
            </div>

            <div className="border border-black bg-white px-3 py-2 text-sm font-semibold uppercase tracking-[0.18em] text-black">
              {session.twinProfile.alignmentScore}%
            </div>
          </div>
        </div>

        <section className="px-4 py-5 sm:px-5">
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-black/10 pb-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-black/42">Chat</div>
              <button
                type="button"
                onClick={() => void runTwinBuild(demoBrief)}
                className="border border-black bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-black transition hover:bg-[var(--yellow)]"
              >
                Demo
              </button>
            </div>

            <div className="space-y-3">
              <div className="max-h-[35rem] space-y-3 overflow-auto pr-1">
                {session.messages.map((message, index) => (
                  <article
                    key={`${message.role}-${index}`}
                    className={`max-w-[92%] border border-black px-4 py-4 text-sm leading-7 ${
                      message.role === "assistant"
                        ? "mr-auto bg-white text-black"
                        : "ml-auto bg-[var(--yellow)] text-black"
                    }`}
                  >
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-black/46">
                      {message.role === "assistant" ? "Twin" : "You"}
                    </div>
                    <div>{message.content}</div>
                  </article>
                ))}

                {isLoading ? (
                  <div className="mr-auto flex max-w-[92%] items-center gap-3 border border-black bg-white px-4 py-4 text-sm text-black/56">
                    <Loader2 className="size-4 animate-spin" />
                    Thinking
                  </div>
                ) : null}
              </div>

              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="What are you building? Who do you want to meet?"
                className="min-h-32 w-full border-2 border-black bg-[#fffdf6] px-4 py-4 text-sm text-black placeholder:text-black/32"
              />

              <div className="flex flex-wrap gap-2">
                {session.suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setDraft(prompt)}
                    className="border border-black bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-black/62 transition hover:bg-[var(--yellow)] hover:text-black"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {error ? (
                <div className="border border-black bg-[#ffe0d6] px-4 py-3 text-sm text-black">{error}</div>
              ) : null}

              <div className="flex justify-end border-t border-black/10 pt-4">
                <button
                  type="button"
                  onClick={() => void runTwinBuild(draft)}
                  disabled={isLoading || !draft.trim()}
                  className="inline-flex items-center gap-2 border-2 border-black bg-black px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[var(--yellow)] transition hover:bg-[var(--yellow)] hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </section>
    </div>
  );
}
