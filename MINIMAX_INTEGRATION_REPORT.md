# MiniMax Integration Report

## 当前状态

MiniMax Token Plan 仍然是 Email Twin 的真实模型主线。

当前配置方式：

```env
MODEL_PROVIDER=minimax
ANTHROPIC_BASE_URL=https://api.minimaxi.com/anthropic
ANTHROPIC_MODEL=MiniMax-M2.7
ANTHROPIC_API_KEY=your_token_plan_key
ANTHROPIC_VERSION=2023-06-01
```

## 已完成的接入

- 读取本地 Token Plan key 并写入 `.env.local`
- 保持 `.env.local` 和 `Token_Plan_Key.txt` 被忽略
- 使用 Anthropic-compatible `POST /v1/messages`
- 通过 `MiniMaxProvider` 接入当前 provider abstraction

实现文件：

- [src/lib/providers/minimax-provider.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/providers/minimax-provider.ts)

## 当前实际承载的任务

MiniMax 当前承载的真实任务是：

- `build_twin`
- `recommend_connections`

也就是说：

- Twin chat 的 profile synthesis 走 MiniMax
- 连接推荐结果走 MiniMax
- 邮件正文与版本差异由推荐结果一起生成

## 当前回退策略

如果 MiniMax 请求失败或结构不稳定：

- 服务层会保留 provider meta
- 本地 normalize 会先尝试恢复结构
- 真失败时才回退到 mock/fallback 结果

这可以避免页面直接崩掉。

## 当前建议

明天继续做这三件事：

1. 用更多真实用户画像压测 `build_twin`
2. 用更多联系人池组合压测 `recommend_connections`
3. 如果 Gmail data ingestion 接上，再重新观察推荐质量是否需要改 prompt
