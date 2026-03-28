import { Buffer } from "node:buffer";

export const GMAIL_OAUTH_STATE_COOKIE = "email-twin-gmail-oauth-state";
export const GMAIL_REFRESH_TOKEN_COOKIE = "email-twin-gmail-refresh-token";

type GoogleTokenResponse = {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
  id_token?: string;
  error?: string;
  error_description?: string;
};

type GoogleApiErrorEnvelope = {
  error?: {
    code?: number;
    message?: string;
    status?: string;
    errors?: Array<{
      message?: string;
      reason?: string;
    }>;
  };
};

type GmailProfileResponse = {
  emailAddress?: string;
  messagesTotal?: number;
  threadsTotal?: number;
  historyId?: string;
  error?: GoogleApiErrorEnvelope["error"];
};

type GmailDraftResponse = {
  id?: string;
  message?: {
    id?: string;
  };
  error?: GoogleApiErrorEnvelope["error"];
};

export class GmailIntegrationError extends Error {
  constructor(
    readonly step: string,
    message: string,
    readonly reason?: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "GmailIntegrationError";
  }
}

function cleanEnvValue(value: string | undefined) {
  return value?.trim() ?? "";
}

export function getAppPort() {
  return cleanEnvValue(process.env.APP_PORT) || "3000";
}

export function getAppBaseUrl() {
  return cleanEnvValue(process.env.APP_BASE_URL) || `http://localhost:${getAppPort()}`;
}

export function getGoogleRedirectUri() {
  return cleanEnvValue(process.env.GOOGLE_REDIRECT_URI) || `${getAppBaseUrl()}/api/auth/google/callback`;
}

export function getGmailMode() {
  return cleanEnvValue(process.env.GMAIL_MODE) || "draft-first";
}

export function getTestRecipient() {
  return cleanEnvValue(process.env.TEST_RECIPIENT) || cleanEnvValue(process.env.GMAIL_TEST_ACCOUNT) || "";
}

export function getGmailEnvStatus() {
  const missingEnv: string[] = [];

  if (!process.env.GOOGLE_CLIENT_ID) {
    missingEnv.push("GOOGLE_CLIENT_ID");
  }

  if (!process.env.GOOGLE_CLIENT_SECRET) {
    missingEnv.push("GOOGLE_CLIENT_SECRET");
  }

  return {
    configured: missingEnv.length === 0,
    missingEnv,
    redirectUri: getGoogleRedirectUri(),
    appBaseUrl: getAppBaseUrl(),
    appPort: getAppPort(),
    gmailMode: getGmailMode(),
    testRecipient: getTestRecipient() || undefined,
  };
}

export function shouldUseSecureCookies(requestUrl: string) {
  const url = new URL(requestUrl);
  const hostname = url.hostname.toLowerCase();

  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return false;
  }

  return url.protocol === "https:";
}

export function buildCookieOptions(requestUrl: string, maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: shouldUseSecureCookies(requestUrl),
    path: "/",
    maxAge,
  };
}

export function buildGoogleAuthUrl(state: string) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID ?? "");
  url.searchParams.set("redirect_uri", getGoogleRedirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", ["openid", "email", "https://www.googleapis.com/auth/gmail.compose"].join(" "));
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);

  return url.toString();
}

function toIntegrationError(step: string, status: number, payload: GoogleApiErrorEnvelope | GoogleTokenResponse | unknown) {
  if (payload && typeof payload === "object") {
    const tokenPayload = payload as GoogleTokenResponse;

    if (typeof tokenPayload.error === "string") {
      return new GmailIntegrationError(
        step,
        tokenPayload.error_description ?? tokenPayload.error,
        tokenPayload.error,
        status,
      );
    }

    const apiPayload = payload as GoogleApiErrorEnvelope;
    const message = apiPayload.error?.message ?? "Google API request failed.";
    const reason = apiPayload.error?.errors?.[0]?.reason ?? apiPayload.error?.status;
    return new GmailIntegrationError(step, message, reason, status);
  }

  return new GmailIntegrationError(step, "Unknown Google integration error.", undefined, status);
}

export async function exchangeCodeForGoogleTokens(code: string) {
  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: getGoogleRedirectUri(),
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });

    const payload = (await response.json()) as GoogleTokenResponse;

    if (!response.ok || payload.error) {
      throw toIntegrationError("token_exchange", response.status, payload);
    }

    return payload;
  } catch (error) {
    if (error instanceof GmailIntegrationError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : "Google token exchange network error.";
    throw new GmailIntegrationError("token_exchange", message, "network_error");
  }
}

export async function refreshGoogleAccessToken(refreshToken: string) {
  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
      cache: "no-store",
    });

    const payload = (await response.json()) as GoogleTokenResponse;

    if (!response.ok || payload.error || !payload.access_token) {
      throw toIntegrationError("token_refresh", response.status, payload);
    }

    return payload.access_token;
  } catch (error) {
    if (error instanceof GmailIntegrationError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : "Google token refresh network error.";
    throw new GmailIntegrationError("token_refresh", message, "network_error");
  }
}

export async function fetchGmailProfile(accessToken: string) {
  try {
    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    const payload = (await response.json()) as GmailProfileResponse;

    if (!response.ok || payload.error || !payload.emailAddress) {
      throw toIntegrationError("gmail_profile", response.status, payload);
    }

    return payload;
  } catch (error) {
    if (error instanceof GmailIntegrationError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : "Gmail profile request network error.";
    throw new GmailIntegrationError("gmail_profile", message, "network_error");
  }
}

function toBase64Url(input: string) {
  return Buffer.from(input, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function buildMimeMessage(to: string, subject: string, body: string) {
  return [`To: ${to}`, "Content-Type: text/plain; charset=utf-8", `Subject: ${subject}`, "", body].join("\r\n");
}

export function resolveDraftRecipient(inputTo: string) {
  const normalized = inputTo.trim();
  const testRecipient = getTestRecipient();

  if (testRecipient && /@example\.com$/i.test(normalized)) {
    return {
      effectiveTo: testRecipient,
      overridden: true,
    };
  }

  return {
    effectiveTo: normalized,
    overridden: false,
  };
}

export async function createGmailDraftRemote(input: {
  to: string;
  subject: string;
  body: string;
  accessToken: string;
}) {
  try {
    const mimeMessage = buildMimeMessage(input.to, input.subject, input.body);
    const raw = toBase64Url(mimeMessage);

    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/drafts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${input.accessToken}`,
      },
      body: JSON.stringify({
        message: {
          raw,
        },
      }),
      cache: "no-store",
    });

    const payload = (await response.json()) as GmailDraftResponse;

    if (!response.ok || payload.error) {
      throw toIntegrationError("draft_create", response.status, payload);
    }

    return payload;
  } catch (error) {
    if (error instanceof GmailIntegrationError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : "Gmail draft creation network error.";
    throw new GmailIntegrationError("draft_create", message, "network_error");
  }
}
