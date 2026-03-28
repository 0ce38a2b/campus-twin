"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { gmailConnectionStateSchema, type GmailConnectionState } from "@/lib/domain/email-twin";

export function GmailStatusPill() {
  const [state, setState] = useState<GmailConnectionState | null>(null);

  useEffect(() => {
    let active = true;

    async function loadState() {
      try {
        const response = await fetch("/api/gmail/status", { cache: "no-store" });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error ?? "Failed to load Gmail status.");
        }

        const parsed = gmailConnectionStateSchema.parse(payload);

        if (active) {
          setState(parsed);
        }
      } catch {
        if (active) {
          setState(null);
        }
      }
    }

    void loadState();

    return () => {
      active = false;
    };
  }, []);

  if (!state?.connected) {
    return null;
  }

  return (
    <Link
      href="/reach"
      className="inline-flex items-center gap-2 border border-black bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-black"
    >
      <CheckCircle2 className="size-3.5" />
      Gmail Connected
    </Link>
  );
}
