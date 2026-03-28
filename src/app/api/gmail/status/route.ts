import { NextRequest } from "next/server";
import {
  buildGoogleAuthUrl,
  fetchGmailProfile,
  GMAIL_REFRESH_TOKEN_COOKIE,
  getGmailEnvStatus,
  GmailIntegrationError,
  refreshGoogleAccessToken,
} from "@/lib/gmail";

export async function GET(request: NextRequest) {
  const envStatus = getGmailEnvStatus();
  const sessionToken = request.cookies.get(GMAIL_REFRESH_TOKEN_COOKIE)?.value;
  const envRefreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  const refreshToken = envRefreshToken || sessionToken;
  const mode = envRefreshToken ? "env_refresh_token" : "session_connected";

  if (!envStatus.configured) {
    return Response.json({
      configured: false,
      connected: false,
      mode: "blocked",
      missingEnv: envStatus.missingEnv,
      redirectUri: envStatus.redirectUri,
      appBaseUrl: envStatus.appBaseUrl,
      gmailMode: envStatus.gmailMode,
      testRecipient: envStatus.testRecipient,
      note: "Google OAuth credentials are missing, so Gmail is currently in simulation mode.",
    });
  }

  if (!refreshToken) {
    return Response.json({
      configured: true,
      connected: false,
      mode: "oauth_ready",
      missingEnv: [],
      connectUrl: buildGoogleAuthUrl(crypto.randomUUID()),
      redirectUri: envStatus.redirectUri,
      appBaseUrl: envStatus.appBaseUrl,
      gmailMode: envStatus.gmailMode,
      testRecipient: envStatus.testRecipient,
      note: "OAuth is configured, but no Gmail session is connected yet.",
    });
  }

  try {
    const accessToken = await refreshGoogleAccessToken(refreshToken);
    const profile = await fetchGmailProfile(accessToken);

    return Response.json({
      configured: true,
      connected: true,
      mode,
      missingEnv: [],
      connectUrl: buildGoogleAuthUrl(crypto.randomUUID()),
      redirectUri: envStatus.redirectUri,
      appBaseUrl: envStatus.appBaseUrl,
      gmailMode: envStatus.gmailMode,
      testRecipient: envStatus.testRecipient,
      accountEmail: profile.emailAddress,
      messagesTotal: profile.messagesTotal,
      threadsTotal: profile.threadsTotal,
      historyId: profile.historyId,
      note:
        mode === "env_refresh_token"
          ? "Gmail is connected through the configured refresh token."
          : "Gmail is connected for this browser session.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Gmail connection error.";
    const reason = error instanceof GmailIntegrationError ? error.reason : undefined;
    const step = error instanceof GmailIntegrationError ? error.step : undefined;

    return Response.json({
      configured: true,
      connected: false,
      mode: "connection_error",
      missingEnv: [],
      connectUrl: buildGoogleAuthUrl(crypto.randomUUID()),
      redirectUri: envStatus.redirectUri,
      appBaseUrl: envStatus.appBaseUrl,
      gmailMode: envStatus.gmailMode,
      testRecipient: envStatus.testRecipient,
      errorStep: step,
      errorReason: reason ?? message,
      note: `Google OAuth credentials are present, but Gmail connection validation failed at ${step ?? "unknown"}: ${message}`,
    });
  }
}
