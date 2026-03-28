"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Loader2,
  MailPlus,
  RefreshCcw,
  Send,
} from "lucide-react";
import {
  connectionRecommendationsResponseSchema,
  gmailDraftResponseSchema,
  gmailConnectionStateSchema,
  twinProfileSchema,
  type ConnectionRecommendationsResponse,
  type GmailDraftResponse,
  type GmailConnectionState,
  type ConnectionRecommendation,
  type TwinProfile,
} from "@/lib/domain/email-twin";
import { demoCandidateContacts } from "@/lib/email-twin/sample-contacts";
import { emptyTwinProfile } from "@/lib/email-twin/mock";
import {
  EMAIL_TWIN_RECOMMENDATIONS_STORAGE_KEY,
  EMAIL_TWIN_SESSION_STORAGE_KEY,
} from "@/lib/storage";

type DraftMode = "base" | "softer" | "bolder";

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

function sourceLabel(payload: ConnectionRecommendationsResponse | null) {
  if (!payload?.meta) {
    return "No run yet";
  }

  return payload.meta.mode === "remote" ? payload.meta.label : `${payload.meta.label} ${payload.meta.mode}`;
}

function summarize(value: string, fallback: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return fallback;
  }

  const sentence = trimmed.split(/(?<=[.!?])\s+/)[0] ?? trimmed;
  return sentence.length > 120 ? `${sentence.slice(0, 117)}...` : sentence;
}

function getDraftBody(recommendation: ConnectionRecommendation, mode: DraftMode) {
  if (mode === "softer") {
    return recommendation.draftEmail.softerVersion ?? recommendation.draftEmail.body;
  }

  if (mode === "bolder") {
    return recommendation.draftEmail.bolderVersion ?? recommendation.draftEmail.body;
  }

  return recommendation.draftEmail.body;
}

export function ConnectionsClient() {
  const [twinProfile, setTwinProfile] = useState<TwinProfile>(emptyTwinProfile);
  const [hasTwin, setHasTwin] = useState(false);
  const [recommendations, setRecommendations] = useState<ConnectionRecommendationsResponse | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [draftMode, setDraftMode] = useState<DraftMode>("base");
  const [gmailState, setGmailState] = useState<GmailConnectionState | null>(null);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
  const [isLoadingGmail, setIsLoadingGmail] = useState(true);
  const [isCreatingDraft, setIsCreatingDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<string | null>(null);
  const [draftOpenUrl, setDraftOpenUrl] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);

  const selectedRecommendation = recommendations?.recommendations[selectedIndex] ?? null;
  const draftBody = selectedRecommendation ? getDraftBody(selectedRecommendation, draftMode) : "";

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
    setCopyStatus(null);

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
      setDraftMode("base");
      window.localStorage.setItem(EMAIL_TWIN_RECOMMENDATIONS_STORAGE_KEY, JSON.stringify(parsed));
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unknown recommendation error";
      setError(message);
    } finally {
      setIsLoadingRecommendations(false);
    }
  }

  async function copyDraft() {
    if (!selectedRecommendation) {
      return;
    }

    const payload = [`Subject: ${selectedRecommendation.draftEmail.subject}`, "", draftBody].join("\n");

    try {
      await navigator.clipboard.writeText(payload);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Copy failed");
    }
  }

  async function submitDraft(recommendation: ConnectionRecommendation, mode: DraftMode) {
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
          body: getDraftBody(recommendation, mode),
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
      <section className="rounded-[34px] border border-[#12192c]/8 bg-[var(--surface)] p-8 shadow-[0_24px_70px_rgba(18,25,44,0.08)]">
        <div className="flex items-center gap-3 text-sm text-[#12192c]/56">
          <Loader2 className="size-4 animate-spin text-[#2954ff]" />
          Loading
        </div>
      </section>
    );
  }

  if (!hasTwin) {
    return (
      <section className="rounded-[36px] border border-[#12192c]/8 bg-[var(--surface-strong)] p-8 shadow-[0_24px_70px_rgba(18,25,44,0.08)] md:p-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#2954ff]">Connections</div>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.06em] text-[#12192c]">Train the twin first.</h1>
          </div>
          <Link
            href="/build"
            className="inline-flex items-center gap-2 rounded-full bg-[#11182d] px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5"
          >
            Build Twin
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.04fr_0.96fr]">
      <section className="space-y-4">
        <div className="rounded-[34px] border border-[#12192c]/8 bg-[var(--surface-strong)] p-6 shadow-[0_24px_70px_rgba(18,25,44,0.08)] md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#2954ff]">Connections</div>
              <h1 className="mt-2 text-3xl font-semibold tracking-[-0.06em] text-[#12192c]">
                Let your twin choose.
              </h1>
            </div>
            <div className="rounded-full border border-[#12192c]/8 bg-white px-4 py-2 text-xs font-medium text-[#12192c]/52">
              Alignment {twinProfile.alignmentScore}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void runRecommendations()}
              disabled={isLoadingRecommendations}
              className="inline-flex items-center gap-2 rounded-full bg-[#11182d] px-5 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoadingRecommendations ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Choosing
                </>
              ) : (
                <>
                  <RefreshCcw className="size-4" />
                  Refresh Picks
                </>
              )}
            </button>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#12192c]/8 bg-white px-4 py-3 text-xs font-medium uppercase tracking-[0.24em] text-[#12192c]/44">
              {sourceLabel(recommendations)}
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#12192c]/8 bg-white px-4 py-3 text-xs font-medium uppercase tracking-[0.24em] text-[#12192c]/44">
              {isLoadingGmail
                ? "Checking Gmail"
                : gmailState?.connected
                  ? "Gmail connected"
                  : "Gmail not connected"}
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-[22px] border border-[#ff9f72]/30 bg-[#fff2eb] px-4 py-3 text-sm text-[#91451b]">
            {error}
          </div>
        ) : null}

        <div className="space-y-3">
          {recommendations ? (
            recommendations.recommendations.map((recommendation, index) => {
              const active = index === selectedIndex;

              return (
                <article
                  key={`${recommendation.personName}-${index}`}
                  className={`rounded-[30px] border p-5 transition ${
                    active
                      ? "border-[#2954ff]/20 bg-[#f4f7ff] shadow-[0_18px_50px_rgba(41,84,255,0.08)]"
                      : "border-[#12192c]/8 bg-[var(--surface)]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#2954ff]">
                        Recommendation {index + 1}
                      </div>
                      <h2 className="mt-2 text-2xl font-semibold tracking-[-0.05em] text-[#12192c]">
                        {recommendation.personName}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedIndex(index);
                        setDraftMode("base");
                        void submitDraft(recommendation, "base");
                      }}
                      disabled={isCreatingDraft}
                      className="inline-flex items-center gap-2 rounded-full bg-[#11182d] px-4 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isCreatingDraft && active ? <Loader2 className="size-4 animate-spin" /> : <MailPlus className="size-4" />}
                      Create Draft
                    </button>
                  </div>

                  <div className="mt-4 space-y-3 text-sm leading-7 text-[#12192c]/68">
                    <div>
                      <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#12192c]/34">
                        Why
                      </span>
                      {summarize(recommendation.reasonToConnect, "Strong fit right now.")}
                    </div>
                    <div>
                      <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#12192c]/34">
                        Angle
                      </span>
                      {summarize(recommendation.openingAngle, "Open with a specific update.")}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedIndex(index);
                        setDraftMode("base");
                        setDraftStatus(null);
                        setDraftOpenUrl(null);
                        setCopyStatus(null);
                      }}
                      className={`rounded-full px-3 py-2 text-xs font-medium transition ${
                        active
                          ? "bg-white text-[#12192c]"
                          : "border border-[#12192c]/8 bg-white/78 text-[#12192c]/56 hover:text-[#2954ff]"
                      }`}
                    >
                      View draft
                    </button>
                    {recommendation.personContext ? (
                      <span className="rounded-full border border-[#12192c]/8 px-3 py-2 text-xs font-medium text-[#12192c]/48">
                        {summarize(recommendation.personContext, recommendation.personName)}
                      </span>
                    ) : null}
                  </div>
                </article>
              );
            })
          ) : (
            <div className="rounded-[30px] border border-dashed border-[#12192c]/10 bg-[var(--surface)] px-5 py-12 text-center text-sm text-[#12192c]/48">
              Run the twin once.
            </div>
          )}
        </div>
      </section>

      <aside className="space-y-4">
        <div className="rounded-[34px] border border-[#12192c]/8 bg-[var(--surface-strong)] p-6 shadow-[0_24px_70px_rgba(18,25,44,0.08)] md:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#2954ff]">Draft</div>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.05em] text-[#12192c]">
                {selectedRecommendation ? selectedRecommendation.personName : "Select a contact"}
              </h2>
            </div>
            {selectedRecommendation?.source ? (
              <div className="rounded-full border border-[#12192c]/8 bg-white px-3 py-1.5 text-[11px] font-medium text-[#12192c]/46">
                {selectedRecommendation.source}
              </div>
            ) : null}
          </div>

          {selectedRecommendation ? (
            <>
              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  { id: "base", label: "Primary" },
                  { id: "softer", label: "Softer" },
                  { id: "bolder", label: "Bolder" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDraftMode(item.id as DraftMode)}
                    className={`rounded-full px-3 py-2 text-xs font-medium transition ${
                      draftMode === item.id
                        ? "bg-[#11182d] text-white"
                        : "border border-[#12192c]/8 bg-white text-[#12192c]/54 hover:text-[#2954ff]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 rounded-[28px] border border-[#12192c]/8 bg-[#f7f9fe] p-5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#12192c]/34">Subject</div>
                <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-[#12192c]">
                  {selectedRecommendation.draftEmail.subject}
                </div>
                <div className="mt-5 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#12192c]/34">Body</div>
                <div className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[#12192c]/74">{draftBody}</div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[22px] border border-[#12192c]/8 bg-white px-4 py-4 text-sm text-[#12192c]/64">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#12192c]/34">Why now</div>
                  <div className="mt-2">{summarize(selectedRecommendation.whyNow, "Good timing.")}</div>
                </div>
                <div className="rounded-[22px] border border-[#12192c]/8 bg-white px-4 py-4 text-sm text-[#12192c]/64">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#12192c]/34">Value</div>
                  <div className="mt-2">{summarize(selectedRecommendation.expectedValue, "Useful next step.")}</div>
                </div>
              </div>

              {draftStatus ? (
                <div className="mt-4 rounded-[20px] border border-[#7cf29a]/30 bg-[#ebfff1] px-4 py-3 text-sm text-[#146536]">
                  {draftStatus}
                </div>
              ) : null}

              {copyStatus ? (
                <div className="mt-4 rounded-[20px] border border-[#2954ff]/20 bg-[#eef3ff] px-4 py-3 text-sm text-[#2954ff]">
                  {copyStatus}
                </div>
              ) : null}

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void copyDraft()}
                  className="inline-flex items-center gap-2 rounded-full border border-[#12192c]/8 bg-white px-4 py-3 text-sm font-medium text-[#12192c]/64 transition hover:text-[#2954ff]"
                >
                  <Copy className="size-4" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => void submitDraft(selectedRecommendation, draftMode)}
                  disabled={isCreatingDraft}
                  className="inline-flex items-center gap-2 rounded-full bg-[#11182d] px-5 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isCreatingDraft ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Creating
                    </>
                  ) : (
                    <>
                      <MailPlus className="size-4" />
                      Create Draft
                    </>
                  )}
                </button>
                {draftOpenUrl ? (
                  <a
                    href={draftOpenUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#7cf29a]/30 bg-[#ebfff1] px-4 py-3 text-sm font-medium text-[#146536]"
                  >
                    <CheckCircle2 className="size-4" />
                    Open Gmail Drafts
                  </a>
                ) : (
                  <Link
                    href="/gmail"
                    className="inline-flex items-center gap-2 rounded-full border border-[#12192c]/8 bg-white px-4 py-3 text-sm font-medium text-[#12192c]/64 transition hover:text-[#2954ff]"
                  >
                    <Send className="size-4" />
                    Gmail
                  </Link>
                )}
              </div>
            </>
          ) : (
            <div className="mt-6 rounded-[28px] border border-dashed border-[#12192c]/10 bg-[#f7f9fe] px-5 py-12 text-center text-sm text-[#12192c]/48">
              Select a recommendation.
            </div>
          )}
        </div>

        <div className="rounded-[30px] border border-[#12192c]/8 bg-[var(--surface)] px-5 py-5 text-sm text-[#12192c]/62 shadow-[0_18px_50px_rgba(18,25,44,0.06)]">
          {isLoadingGmail ? (
            "Checking Gmail"
          ) : gmailState?.connected ? (
            <>Connected{gmailState.accountEmail ? ` · ${gmailState.accountEmail}` : ""}</>
          ) : (
            <>Connect Gmail to create real drafts.</>
          )}
        </div>
      </aside>
    </div>
  );
}
