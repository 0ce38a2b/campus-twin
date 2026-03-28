# MiniMax Integration Report

## Current Status

MiniMax Token Plan remains the real model path for Campus Twin.

Current configuration pattern:

```env
MODEL_PROVIDER=minimax
ANTHROPIC_BASE_URL=https://api.minimaxi.com/anthropic
ANTHROPIC_MODEL=MiniMax-M2.7
ANTHROPIC_API_KEY=your_token_plan_key
ANTHROPIC_VERSION=2023-06-01
```

## What MiniMax Powers

- `Build`: twin profile synthesis
- `Reach`: connection recommendation generation
- outreach email generation inside each recommendation

## Core File

- [src/lib/providers/minimax-provider.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/providers/minimax-provider.ts)

## Fallback Strategy

If a remote MiniMax call fails or returns unstable structure:

- provider metadata is preserved
- normalization runs first
- fallback only happens after structure recovery fails

That keeps the Campus Twin UI stable instead of crashing the page.
