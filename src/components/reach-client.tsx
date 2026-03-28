"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2, MailPlus, Send } from "lucide-react";
import {
  connectionRecommendationsResponseSchema,
  gmailDraftResponseSchema,
  gmailConnectionStateSchema,
  twinProfileSchema,
  type ConnectionRecommendation,
  type ConnectionRecommendationsResponse,
  type GmailConnectionState,
  type GmailDraftResponse,
  type TwinProfile,
} from "@/lib/domain/email-twin";
import { emptyTwinProfile } from "@/lib/email-twin/mock";
import { demoCandidateContacts } from "@/lib/email-twin/sample-contacts";
import {
  EMAIL_TWIN_RECOMMENDATIONS_STORAGE_KEY,
  EMAIL_TWIN_SESSION_STORAGE_KEY,
} from "@/lib/storage";

type StoredTwinSession = {
  twinProfile?: unknown;
};

function parseTwinProfile(value: string | null): TwinProfile | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as StoredTwinSession;
    const result = twinProfileSchema.safeParse(parsed?.twinProfile);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function parseRecommendations(value: string | null): ConnectionRecommendationsResponse | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value);
    const result = connectionRecommendationsResponseSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function sentence(value: string, fallback: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return fallback;
  }

  const head = trimmed.split(/(?<=[.!?])\s+/)[0] ?? trimmed;
  return head.length > 120 ? `${head.slice(0, 117)}...` : head;
}

export function ReachClient() {
  const [twinProfile, setTwinProfile] = useState<TwinProfile>(emptyTwinProfile);
  const [hasTwin, setHasTwin] = useState(false);
  const [recommendations, setRecommendations] = useState<ConnectionRecommendationsResponse | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [gmailState, setGmailState] = useState<GmailConnectionState | null>(null);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
  const [isLoadingGmail, setIsLoadingGmail] = useState(true);
  const [isCreatingDraft, setIsCreatingDraft] = useState(false);
  const [isConnectingGmail, setIsConnectingGmail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<string | null>(null);
  const [draftOpenUrl, setDraftOpenUrl] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);

  const selectedRecommendation = recommendations?.recommendations[selectedIndex] ?? null;

  useEffect(() => {
    const storedProfile = parseTwinProfile(window.localStorage.getItem(EMAIL_TWIN_SESSION_STORAGE_KEY));
    const storedRecommendations = parseRecommendations(
      window.localStorage.getItem(EMAIL_TWIN_RECOMMENDATIONS_STORAGE_KEY),
    );

    if (storedProfile) {
      setTwinProfile(storedProfile);
      setHasTwin(true);
    }

    if (storedRecommendations) {
      setRecommendations(storedRecommendations);
    }

    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (!recommendations?.recommendations.length) {
      return;
    }

    if (selectedIndex >= recommendations.recommendations.length) {
      setSelectedIndex(0);
    }
  }, [recommendations, selectedIndex]);

  useEffect(() => {
    let active = true;

    async function loadGmailState() {
      try {
        setIsLoadingGmail(true);
        const response = await fetch("/api/gmail/status", { cache: "no-store" });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error ?? "Failed to load Gmail state.");
        }

        const parsed = gmailConnectionStateSchema.parse(payload);

        if (active) {
          setGmailState(parsed);
        }
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "Unknown Gmail state error";

        if (active) {
          setError((current) => current ?? message);
        }
      } finally {
        if (active) {
          setIsLoadingGmail(false);
        }
      }
    }

    void loadGmailState();

    return () => {
      active = false;
    };
  }, []);

  async function runRecommendations() {
    if (!hasTwin || isLoadingRecommendations) {
      return;
    }

    setIsLoadingRecommendations(true);
    setError(null);
    setDraftStatus(null);
    setDraftOpenUrl(null);

    try {
      const response = await fetch("/api/connections/recommend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          twinProfile,
          candidateContacts: demoCandidateContacts,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.details ?? payload?.error ?? "Recommendation request failed.");
      }

      const parsed = connectionRecommendationsResponseSchema.parse(payload);
      setRecommendations(parsed);
      setSelectedIndex(0);
      window.localStorage.setItem(EMAIL_TWIN_RECOMMENDATIONS_STORAGE_KEY, JSON.stringify(parsed));
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unknown recommendation error";
      setError(message);
    } finally {
      setIsLoadingRecommendations(false);
    }
  }

  async function startOAuth() {
    if (isConnectingGmail) {
      return;
    }

    try {
      setIsConnectingGmail(true);
      setError(null);

      const response = await fetch("/api/gmail/auth-url", { cache: "no-store" });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? "Unable to generate Gmail auth URL.");
      }

      if (!payload?.authUrl) {
        throw new Error("Gmail auth URL was missing.");
      }

      window.location.href = payload.authUrl;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unknown Gmail OAuth error";
      setError(message);
      setIsConnectingGmail(false);
    }
  }

  async function createDraft(recommendation: ConnectionRecommendation) {
    if (!recommendation.personEmail || isCreatingDraft) {
      return;
    }

    setIsCreatingDraft(true);
    setDraftStatus(null);
    setDraftOpenUrl(null);
    setError(null);

    try {
      const response = await fetch("/api/gmail/draft", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: recommendation.personEmail,
          subject: recommendation.draftEmail.subject,
          body: recommendation.draftEmail.body,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.details ?? payload?.error ?? "Gmail draft request failed.");
      }

      const parsed = gmailDraftResponseSchema.parse(payload) as GmailDraftResponse;
      setDraftOpenUrl(parsed.openUrl ?? null);
      setDraftStatus(parsed.effectiveTo ? `${parsed.note} Recipient: ${parsed.effectiveTo}` : parsed.note);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unknown Gmail draft error";
      setError(message);
    } finally {
      setIsCreatingDraft(false);
    }
  }

  if (!hasHydrated) {
    return (
      <section className="border-2 border-black bg-[var(--surface-strong)] px-5 py-6 text-sm text-black/56">
        Loading
      </section>
    );
  }

  if (!hasTwin) {
    return (
      <section className="border-2 border-black bg-[var(--surface-strong)]">
        <div className="border-b-2 border-black bg-[var(--yellow)] px-5 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.34em] text-black/72">Reach</div>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.08em] text-black sm:text-5xl">
            Build the twin first.
          </h1>
        </div>
        <div className="px-5 py-6">
          <Link
            href="/build"
            className="inline-flex items-center gap-2 border-2 border-black bg-black px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[var(--yellow)] transition hover:bg-[var(--yellow)] hover:text-black"
          >
            Build
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <section className="border-2 border-black bg-[var(--surface-strong)]">
        <div className="border-b-2 border-black bg-[var(--yellow)] px-5 py-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.34em] text-black/72">Reach</div>
              <h1 className="mt-2 text-4xl font-semibold tracking-[-0.08em] text-black sm:text-5xl">
                Let the twin make the move.
              </h1>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="border border-black bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-black">
                Alignment {twinProfile.alignmentScore}
              </div>
              <div className="border border-black bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-black">
                {isLoadingGmail ? "Checking Gmail" : gmailState?.connected ? "Gmail Connected" : "Gmail Off"}
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="space-y-5">
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-black/10 pb-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-black/42">Suggest stream</div>
                <button
                  type="button"
                  onClick={() => void runRecommendations()}
                  disabled={isLoadingRecommendations}
                  className="inline-flex items-center gap-2 border border-black bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-black transition hover:bg-[var(--yellow)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoadingRecommendations ? <Loader2 className="size-4 animate-spin" /> : null}
                  Refresh
                </button>
              </div>

              {recommendations?.recommendations.length ? (
                <>
                  <div className="flex flex-wrap gap-2">
                    {recommendations.recommendations.map((recommendation, index) => {
                      const active = index === selectedIndex;

                      return (
                        <button
                          key={`${recommendation.personName}-${index}`}
                          type="button"
                          onClick={() => {
                            setSelectedIndex(index);
                            setDraftStatus(null);
                            setDraftOpenUrl(null);
                            setError(null);
                          }}
                          className={`min-w-12 border-2 px-4 py-3 text-sm font-semibold uppercase tracking-[0.22em] transition ${
                            active
                              ? "border-black bg-black text-[var(--yellow)]"
                              : "border-black bg-white text-black hover:bg-[var(--yellow)]"
                          }`}
                        >
                          {index + 1}
                        </button>
                      );
                    })}
                  </div>

                  {selectedRecommendation ? (
                    <article className="border-2 border-black bg-white p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-black/46">
                            Pick {selectedIndex + 1}
                          </div>
                          <h2 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-black">
                            {selectedRecommendation.personName}
                          </h2>
                        </div>

                        {selectedRecommendation.source ? (
                          <div className="border border-black bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-black/52">
                            {selectedRecommendation.source}
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <div className="border border-black px-4 py-4 text-sm text-black/72">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-black/38">Why</div>
                          <div className="mt-2">
                            {sentence(selectedRecommendation.reasonToConnect, "Strong fit.")}
                          </div>
                        </div>
                        <div className="border border-black px-4 py-4 text-sm text-black/72">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-black/38">Angle</div>
                          <div className="mt-2">
                            {sentence(selectedRecommendation.openingAngle, "Start with a specific update.")}
                          </div>
                        </div>
                        <div className="border border-black px-4 py-4 text-sm text-black/72">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-black/38">Why now</div>
                          <div className="mt-2">{sentence(selectedRecommendation.whyNow, "Good timing.")}</div>
                        </div>
                        <div className="border border-black px-4 py-4 text-sm text-black/72">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-black/38">Value</div>
                          <div className="mt-2">
                            {sentence(selectedRecommendation.expectedValue, "Useful next step.")}
                          </div>
                        </div>
                      </div>

                      {selectedRecommendation.personContext ? (
                        <div className="mt-4 border border-black/20 bg-[var(--surface)] px-4 py-3 text-sm text-black/62">
                          {sentence(selectedRecommendation.personContext, selectedRecommendation.personName)}
                        </div>
                      ) : null}
                    </article>
                  ) : null}
                </>
              ) : (
                <div className="border-2 border-dashed border-black/30 px-4 py-16 text-center text-sm text-black/46">
                  Run Reach.
                </div>
              )}
            </section>

            <section className="border-2 border-black bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-black/42">Gmail</div>
                  <div className="mt-2 text-2xl font-semibold tracking-[-0.05em] text-black">
                    {isLoadingGmail
                      ? "Checking"
                      : gmailState?.connected
                        ? "Connected"
                        : "Not connected"}
                  </div>
                </div>

                {gmailState?.connected ? (
                  <a
                    href={draftOpenUrl ?? "https://mail.google.com/mail/u/0/#drafts"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 border border-black bg-white px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-black transition hover:bg-[var(--yellow)]"
                  >
                    <CheckCircle2 className="size-4" />
                    Open Gmail Drafts
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => void startOAuth()}
                    disabled={isConnectingGmail || gmailState?.mode === "blocked"}
                    className="inline-flex items-center gap-2 border-2 border-black bg-black px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--yellow)] transition hover:bg-[var(--yellow)] hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isConnectingGmail ? <Loader2 className="size-4 animate-spin" /> : <MailPlus className="size-4" />}
                    Connect Gmail
                  </button>
                )}
              </div>

              <div className="mt-4 text-sm leading-7 text-black/66">
                {gmailState?.accountEmail
                  ? gmailState.accountEmail
                  : gmailState?.note ?? "Connect Gmail to create real drafts."}
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedRecommendation) {
                      void createDraft(selectedRecommendation);
                    }
                  }}
                  disabled={!selectedRecommendation || isCreatingDraft}
                  className="inline-flex items-center gap-2 border-2 border-black bg-black px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--yellow)] transition hover:bg-[var(--yellow)] hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isCreatingDraft ? <Loader2 className="size-4 animate-spin" /> : <MailPlus className="size-4" />}
                  Create Draft
                </button>

                {(draftOpenUrl || gmailState?.connected) ? (
                  <a
                    href={draftOpenUrl ?? "https://mail.google.com/mail/u/0/#drafts"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 border border-black bg-white px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-black transition hover:bg-[var(--yellow)]"
                  >
                    <Send className="size-4" />
                    Open Gmail Drafts
                  </a>
                ) : null}
              </div>

              {draftStatus ? (
                <div className="mt-4 border border-black bg-[#fff7b8] px-4 py-3 text-sm text-black">{draftStatus}</div>
              ) : null}

              {error ? (
                <div className="mt-4 border border-black bg-[#ffe0d6] px-4 py-3 text-sm text-black">{error}</div>
              ) : null}
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
