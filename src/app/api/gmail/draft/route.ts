import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { gmailDraftRequestSchema } from "@/lib/domain/email-twin";
import {
  createGmailDraftRemote,
  GMAIL_REFRESH_TOKEN_COOKIE,
  getGmailEnvStatus,
  GmailIntegrationError,
  refreshGoogleAccessToken,
  resolveDraftRecipient,
} from "@/lib/gmail";

export async function POST(request: NextRequest) {
  try {
    const body = gmailDraftRequestSchema.parse(await request.json());
    const envStatus = getGmailEnvStatus();
    const refreshToken =
      request.cookies.get(GMAIL_REFRESH_TOKEN_COOKIE)?.value ?? process.env.GOOGLE_REFRESH_TOKEN;

    if (!envStatus.configured || !refreshToken) {
      return Response.json({
        status: "simulation",
        note: envStatus.configured
          ? "Google OAuth is configured, but no Gmail refresh token is connected yet. Complete browser authorization first, then create the draft again."
          : "Google OAuth is not fully configured, so this run returned a draft simulation instead of a real Gmail draft.",
        draftPreview: body,
        missingEnv: envStatus.missingEnv,
        effectiveTo: body.to,
      });
    }

    const { effectiveTo, overridden } = resolveDraftRecipient(body.to);
    const accessToken = await refreshGoogleAccessToken(refreshToken);
    const draft = await createGmailDraftRemote({
      ...body,
      to: effectiveTo,
      accessToken,
    });

    return Response.json({
      status: "created",
      note: overridden
        ? "Gmail draft created successfully. The demo recipient was replaced with TEST_RECIPIENT for a safer local draft flow."
        : "Gmail draft created successfully.",
      draftId: draft.id,
      messageId: draft.message?.id,
      effectiveTo,
      openUrl: "https://mail.google.com/mail/u/0/#drafts",
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        {
          error: "Invalid Gmail draft payload.",
          details: error.flatten(),
        },
        { status: 400 },
      );
    }

    const message = error instanceof Error ? error.message : "Unknown error";
    const step = error instanceof GmailIntegrationError ? error.step : undefined;
    const reason = error instanceof GmailIntegrationError ? error.reason : undefined;
    return Response.json(
      {
        status: "error",
        error: "Gmail draft creation failed.",
        details: step ? `${step}: ${message}` : message,
        note: reason ? `Google rejected the draft request with reason: ${reason}` : "Google rejected the draft request.",
      },
      { status: 500 },
    );
  }
}
