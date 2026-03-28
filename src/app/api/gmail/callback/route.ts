import { NextRequest, NextResponse } from "next/server";
import {
  buildCookieOptions,
  exchangeCodeForGoogleTokens,
  GMAIL_OAUTH_STATE_COOKIE,
  GMAIL_REFRESH_TOKEN_COOKIE,
  getGmailEnvStatus,
  GmailIntegrationError,
} from "@/lib/gmail";

export async function GET(request: NextRequest) {
  const envStatus = getGmailEnvStatus();
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = request.cookies.get(GMAIL_OAUTH_STATE_COOKIE)?.value;

  if (!envStatus.configured) {
    return NextResponse.redirect(new URL("/reach?status=missing-config", request.url));
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(new URL("/reach?status=oauth-state-error", request.url));
  }

  try {
    const tokens = await exchangeCodeForGoogleTokens(code);

    if (!tokens.refresh_token) {
      return NextResponse.redirect(new URL("/reach?status=no-refresh-token", request.url));
    }

    const response = NextResponse.redirect(new URL("/reach?status=connected", request.url));

    response.cookies.set(GMAIL_REFRESH_TOKEN_COOKIE, tokens.refresh_token, buildCookieOptions(request.url, 60 * 60 * 24 * 30));

    response.cookies.set(GMAIL_OAUTH_STATE_COOKIE, "", buildCookieOptions(request.url, 0));

    return response;
  } catch (error) {
    const step = error instanceof GmailIntegrationError ? error.step : "unknown";
    const reason = error instanceof GmailIntegrationError ? error.reason ?? "unknown" : "unknown";
    const target = new URL("/reach?status=oauth-failed", request.url);
    target.searchParams.set("step", step);
    target.searchParams.set("reason", reason);
    return NextResponse.redirect(target);
  }
}
