# Provider Integration Guide

## 当前抽象层

Email Twin 当前的模型调用分层如下：

- 统一接口：`ModelProvider`
- 工厂选择：`getModelProvider()`
- 业务服务：
  - `buildTwin(input)`
  - `recommendConnections(input)`

核心文件：

- [src/lib/providers/model-provider.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/providers/model-provider.ts)
- [src/lib/providers/provider-factory.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/providers/provider-factory.ts)
- [src/lib/email-twin/services.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/email-twin/services.ts)

## 当前 provider 状态

- `minimax`：真实可用，当前主线
- `mock`：兜底可用
- `openai-compatible`：适配器可用
- `anthropic` / `gemini` / `local`：预留占位

## ModelProvider 接口

当前 provider 统一实现的方法是：

```ts
generateStructuredResponse(request)
```

请求体包含：

- `task`
  - `build_twin`
  - `recommend_connections`
- `systemPrompt`
- `userPrompt`
- `payload`
- `temperature`
- `maxTokens`

这样做的意义是：

- 业务层不直接耦合厂商 SDK
- 未来接 Anthropic / Gemini / 本地模型时只需要补 provider
- UI 和 schema 不需要跟着供应商变化一起重写

## MiniMax Token Plan

当前真实主线通过 MiniMax Token Plan 跑：

```env
MODEL_PROVIDER=minimax
ANTHROPIC_BASE_URL=https://api.minimaxi.com/anthropic
ANTHROPIC_MODEL=MiniMax-M2.7
ANTHROPIC_API_KEY=your_token_plan_key
ANTHROPIC_VERSION=2023-06-01
```

实现文件：

- [src/lib/providers/minimax-provider.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/providers/minimax-provider.ts)

它走的是 Anthropic-compatible `POST /v1/messages`。

## 结构化输出稳定性

Email Twin 不把 UI 建立在自由聊天文本上。

当前会先让远端模型返回 JSON，再在本地做 normalize：

- [src/lib/email-twin/normalize.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/email-twin/normalize.ts)

当前策略：

1. 尝试解析模型 JSON
2. 补齐缺失字段
3. 用 schema 验证最终结构
4. 如果远端失败，则回退到本地 mock/fallback 结构

## 明天如果要接别的 provider

推荐步骤：

1. 新建 `src/lib/providers/your-provider.ts`
2. 实现 `ModelProvider`
3. 返回原始 JSON 字符串或对象
4. 在 `provider-factory.ts` 里注册
5. 不要先改 `TwinProfile` 或 `ConnectionRecommendation` schema

## 明天最值得继续做的 provider 工作

1. 继续压测 MiniMax 在 `build_twin` 和 `recommend_connections` 上的 JSON 稳定性
2. 如果未来要加第二家模型，优先只新增 provider，不要改 UI
3. 如果输出开始漂移，先收紧 prompt 和 normalize，再考虑重做 schema
