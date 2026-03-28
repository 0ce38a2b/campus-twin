# Email Twin

A digital twin that learns who you are through chat, then decides who you should connect with next and helps initiate the email.

## Product Flow

`Email Twin` is intentionally split into two stages:

1. `Build My Twin`
   The system chats with the user and synthesizes a structured `TwinProfile`.
2. `Twin Recommends`
   The twin selects the next meaningful contact, explains why, and drafts the outreach email.

The product is not a generic chatbot and not a manual “tell me who to email” tool.

## Current MVP

- Landing page with the 2-step product story
- `Build My Twin` workspace
- `Twin Recommends` workspace
- MiniMax-backed structured profile synthesis
- MiniMax-backed connection recommendations
- Gmail integration layer for OAuth and draft creation

## Gmail Integration

This repo now includes a real Gmail integration path:

- `Connect Gmail`
- Google OAuth callback handling
- Gmail connection status
- Gmail account profile lookup
- Gmail draft creation endpoint
- Draft creation entry connected to the current Email Twin recommendation flow

Core files:

- [src/lib/gmail.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/gmail.ts)
- [src/app/api/gmail/auth-url/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/auth-url/route.ts)
- [src/app/api/gmail/status/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/status/route.ts)
- [src/app/api/gmail/draft/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/draft/route.ts)
- [src/app/api/gmail/callback/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/callback/route.ts)
- [src/app/api/auth/google/callback/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/auth/google/callback/route.ts)

## Gmail Setup

### 1. Sync local Gmail config

Put your Google OAuth values into `gmail_setup.txt`, then run:

```bash
npm run setup:gmail
```

This script:

- reads `gmail_setup.txt`
- removes extra spaces and angle brackets
- fills sensible defaults
- writes the normalized values into `.env.local`

The following keys are supported:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`
- `GMAIL_TEST_ACCOUNT`
- `APP_BASE_URL`
- `APP_PORT`
- `GMAIL_MODE`
- `TEST_RECIPIENT`

Defaults:

- `APP_PORT=3000`
- `APP_BASE_URL=http://localhost:3000`
- `GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback`
- `GMAIL_MODE=draft-first`

### 2. Start the app

```bash
npm install
npm run dev -- --port 3000
```

Open:

```text
http://localhost:3000
```

### 3. Gmail runtime flow

1. Open `/gmail`
2. Click `Connect Gmail`
3. Complete Google OAuth
4. Return to the app
5. Open `/connections`
6. Generate a recommendation
7. Click `Create Gmail draft`

## Current Verification Status

The Gmail integration has reached the real authorization stage.

Verified in this environment:

- the app can generate a real Google OAuth URL
- the app can store the OAuth state cookie
- the callback route is wired correctly
- the server can reach Google token and Gmail API endpoints
- the app can diagnose OAuth callback failures precisely
- the current product flow can reach `Create Gmail draft`

What is still missing is the normal human step:

- a real browser-based Google authorization using the Gmail account

See the detailed Chinese report:

- [GMAIL_INTEGRATION_REPORT.md](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/GMAIL_INTEGRATION_REPORT.md)

## Providers

The current mainline model provider is `minimax`.

MiniMax Token Plan is wired through the Anthropic-compatible endpoint.

Mock is still available as a fallback, but the main product path remains real-model-first.

## Demo Path

1. Open `/`
2. Go to `/build`
3. Use `Load demo brief`
4. Improve the twin profile
5. Go to `/connections`
6. Let the twin recommend the next contact
7. Review the email draft
8. Click `Create Gmail draft`
9. If Gmail is not fully connected yet, go to `/gmail` and continue OAuth setup

## Quality Checks

```bash
npm run lint
npm run typecheck
npm run build
```

## Internal Notes

- [WORKLOG.md](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/WORKLOG.md)
- [OVERNIGHT_REPORT.md](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/OVERNIGHT_REPORT.md)
- [provider_integration_guide.md](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/provider_integration_guide.md)
- [MINIMAX_INTEGRATION_REPORT.md](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/MINIMAX_INTEGRATION_REPORT.md)
- [GMAIL_INTEGRATION_REPORT.md](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/GMAIL_INTEGRATION_REPORT.md)
