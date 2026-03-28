# Campus Twin

This is a campus digital twin.

Campus Twin learns who a student is through conversation, builds a working twin, then lets that twin decide who matters next and prepare the first outreach step through Gmail drafts.

## Current MVP

- `Home`: product entry and navigation
- `Build`: train the twin through chat
- `Reach`: get the next recommended contact and take action
- `MiniMax`: real-model profile synthesis and recommendation generation
- `Gmail`: OAuth, connection status, and draft creation

## Core Product Flow

1. Open `/`
2. Go to `/build`
3. Train the twin through conversation
4. Go to `/reach`
5. Let the twin recommend who matters next
6. Click `Create Draft`
7. Open Gmail drafts

## Local Run

```bash
npm install
npm run setup:gmail
npm run dev -- --port 3000
```

Open `http://localhost:3000`.

## Model And Gmail

- Main provider: `minimax`
- Gmail mode: standard Google OAuth + Gmail draft flow
- Mock remains available as fallback, but the product path is real-model-first

Key files:

- [src/lib/providers/minimax-provider.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/providers/minimax-provider.ts)
- [src/lib/gmail.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/gmail.ts)
- [src/app/api/twin/build/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/twin/build/route.ts)
- [src/app/api/connections/recommend/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/connections/recommend/route.ts)
- [src/app/api/gmail/draft/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/draft/route.ts)

## Submission Files

- Brief source: [submission/product_brief.tex](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/submission/product_brief.tex)
- Brief PDF: [submission/product_brief.pdf](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/submission/product_brief.pdf)
- Final screenshots: [submission/assets](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/submission/assets)

## Verification

```bash
npm run lint
npm run typecheck
npm run build
```

## Supporting Notes

- [WORKLOG.md](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/WORKLOG.md)
- [MINIMAX_INTEGRATION_REPORT.md](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/MINIMAX_INTEGRATION_REPORT.md)
- [GMAIL_INTEGRATION_REPORT.md](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/GMAIL_INTEGRATION_REPORT.md)
