"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, MailPlus, Send } from "lucide-react";
import { gmailConnectionStateSchema, type GmailConnectionState } from "@/lib/domain/email-twin";

function statusCopy(status: string | null, reason: string | null, step: string | null) {
  switch (status) {
    case "connected":
      return { title: "Connected", body: "Gmail is ready." };
    case "missing-config":
      return { title: "Missing config", body: "Add Google OAuth credentials." };
    case "oauth-state-error":
      return { title: "State mismatch", body: "Start the Gmail flow again." };
    case "oauth-failed":
      return {
        title: "OAuth failed",
        body: step ? `${step}${reason ? ` · ${reason}` : ""}` : "Authorization failed.",
      };
    case "no-refresh-token":
      return { title: "No refresh token", body: "Reconnect with consent enabled." };
    default:
      return null;
  }
}

export function GmailPageClient() {
  const searchParams = useSearchParams();
  const [gmailState, setGmailState] = useState<GmailConnectionState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const statusNote = statusCopy(searchParams.get("status"), searchParams.get("reason"), searchParams.get("step"));

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        setIsLoading(true);
        const response = await fetch("/api/gmail/status", { cache: "no-store" });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error ?? "Failed to load Gmail status.");
        }

        const parsed = gmailConnectionStateSchema.parse(payload);

        if (active) {
          setGmailState(parsed);
        }
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "Unknown Gmail status error";

        if (active) {
          setError(message);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadStatus();

    return () => {
      active = false;
    };
  }, []);

  async function startOAuth() {
    if (isConnecting) {
      return;
    }

    try {
      setIsConnecting(true);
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
      setIsConnecting(false);
    }
  }

  const connected = gmailState?.connected;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="rounded-[40px] border border-[#12192c]/8 bg-[var(--surface-strong)] px-6 py-10 shadow-[0_24px_70px_rgba(18,25,44,0.08)] md:px-10 md:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.34em] text-[#2954ff]">Gmail</div>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.08em] text-[#12192c] md:text-5xl">
              {isLoading ? "Checking..." : connected ? "Connected" : "Not connected"}
            </h1>
          </div>
          <div
            className={`rounded-full px-4 py-2 text-xs font-medium ${
              connected
                ? "border border-[#7cf29a]/30 bg-[#ebfff1] text-[#146536]"
                : "border border-[#12192c]/8 bg-white text-[#12192c]/52"
            }`}
          >
            {isLoading ? "Loading" : gmailState?.mode ?? "Unknown"}
          </div>
        </div>

        <div className="mt-5 space-y-3 text-sm text-[#12192c]/62">
          {gmailState?.accountEmail ? <div>{gmailState.accountEmail}</div> : null}
          {!gmailState?.accountEmail && !isLoading ? (
            <div>{gmailState?.note ?? "Connect Gmail to create drafts."}</div>
          ) : null}
          {gmailState?.testRecipient ? <div>Draft recipient: {gmailState.testRecipient}</div> : null}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          {connected ? (
            <a
              href="https://mail.google.com/mail/u/0/#drafts"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#11182d] px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5"
            >
              <Send className="size-4" />
              Open Gmail Drafts
            </a>
          ) : (
            <button
              type="button"
              onClick={() => void startOAuth()}
              disabled={isLoading || isConnecting || gmailState?.mode === "blocked"}
              className="inline-flex items-center gap-2 rounded-full bg-[#11182d] px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Connecting
                </>
              ) : (
                <>
                  <MailPlus className="size-4" />
                  Connect Gmail
                </>
              )}
            </button>
          )}

          <Link
            href="/connections"
            className="inline-flex items-center gap-2 rounded-full border border-[#12192c]/8 bg-white px-6 py-3 text-sm font-medium text-[#12192c]/64 transition hover:text-[#2954ff]"
          >
            Back to Connections
          </Link>
        </div>
      </section>

      {statusNote ? (
        <div className="rounded-[24px] border border-[#7cf29a]/24 bg-[#ebfff1] px-4 py-4 text-sm text-[#146536]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4" />
            <span className="font-medium">{statusNote.title}</span>
          </div>
          <div className="mt-2">{statusNote.body}</div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-[24px] border border-[#ff9f72]/30 bg-[#fff2eb] px-4 py-4 text-sm text-[#91451b]">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4" />
            <span className="font-medium">Error</span>
          </div>
          <div className="mt-2">{error}</div>
        </div>
      ) : null}

      {(gmailState?.errorStep || gmailState?.errorReason || gmailState?.missingEnv.length) && !connected ? (
        <div className="rounded-[24px] border border-[#12192c]/8 bg-[var(--surface)] px-4 py-4 text-sm text-[#12192c]/58">
          {gmailState?.missingEnv.length ? <div>Missing: {gmailState.missingEnv.join(", ")}</div> : null}
          {gmailState?.errorStep ? <div>Step: {gmailState.errorStep}</div> : null}
          {gmailState?.errorReason ? <div>Reason: {gmailState.errorReason}</div> : null}
        </div>
      ) : null}
    </div>
  );
}
