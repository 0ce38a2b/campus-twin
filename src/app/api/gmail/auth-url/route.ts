import { NextResponse } from "next/server";
import {
  buildCookieOptions,
  buildGoogleAuthUrl,
  GMAIL_OAUTH_STATE_COOKIE,
  getGmailEnvStatus,
} from "@/lib/gmail";

export async function GET(request: Request) {
  const envStatus = getGmailEnvStatus();

  if (!envStatus.configured) {
    return Response.json(
      {
        error: "Google OAuth is not configured.",
        missingEnv: envStatus.missingEnv,
      },
      { status: 400 },
    );
  }

  const state = crypto.randomUUID();
  const response = NextResponse.json({
    authUrl: buildGoogleAuthUrl(state),
  });

  response.cookies.set(GMAIL_OAUTH_STATE_COOKIE, state, buildCookieOptions(request.url, 60 * 10));

  return response;
}
