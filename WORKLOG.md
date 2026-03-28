# Email Twin Worklog

## 本轮目标

本轮只做一件事：

- 把 Gmail 真实接入当前主项目
- 尽量打通 `Twin 生成邮件 -> Create Gmail Draft`

## 本轮完成内容

- 已读取 `gmail_setup.txt`
- 已做健壮解析，自动清理尖括号和多余空格
- 已把解析结果安全写入 `.env.local`
- 已更新 `.gitignore`
- 已补 `npm run setup:gmail`
- 已保留 MiniMax 主线不受影响
- 已完善 Gmail OAuth helper
- 已补 `/api/auth/google/callback` 兼容回调路径
- 已让 `/api/gmail/status` 可以返回真实连接状态和 Gmail 账号信息结构
- 已让 `/api/gmail/draft` 挂在当前推荐页主流程里
- 已补 draft recipient override 逻辑
- 已做本地验证并记录精确阻塞点

## 本轮关键实现

### 1. 配置读取

新增脚本：

- [scripts/load-gmail-setup.mjs](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/scripts/load-gmail-setup.mjs)

作用：

- 读取 `gmail_setup.txt`
- 规范化字段
- 自动补默认值
- 写入 `.env.local`

### 2. OAuth / Gmail helper

主要集中在：

- [src/lib/gmail.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/gmail.ts)

当前包含：

- app base URL / redirect URI 计算
- secure cookie 判定
- Google auth URL 生成
- code exchange
- refresh token exchange
- Gmail profile lookup
- Gmail draft creation
- 结构化错误分类

### 3. 路由层

- [src/app/api/gmail/auth-url/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/auth-url/route.ts)
- [src/app/api/gmail/status/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/status/route.ts)
- [src/app/api/gmail/draft/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/draft/route.ts)
- [src/app/api/gmail/callback/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/callback/route.ts)
- [src/app/api/auth/google/callback/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/auth/google/callback/route.ts)

### 4. 主线接入

Gmail draft 按钮仍然挂在当前 Email Twin 的推荐页里：

- [src/components/connections-client.tsx](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/components/connections-client.tsx)

Gmail 连接状态页：

- [src/components/gmail-page-client.tsx](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/components/gmail-page-client.tsx)

## 本地验证结果

### 已验证成功

- `npm run setup:gmail`
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- 本地 `/api/gmail/status` 进入 `oauth_ready`
- 本地 `/api/gmail/auth-url` 成功生成真实 Google OAuth URL
- 本地 state cookie 成功写入
- 本地 callback 路由命中成功
- Email Twin 主流程仍能走 MiniMax remote

### 当前精确阻塞点

阻塞不在前端，不在本地路由，不在 provider，也不在 draft 按钮。

当前阻塞是：

- 当前还没有完成真实的浏览器 Google 授权
- 因此项目里还没有拿到 refresh token
- 所以 `/api/gmail/draft` 目前仍然会返回 `simulation`

因此当前最准确的状态是：

- OAuth URL 可以生成
- state cookie 可以写入
- callback 路由已经能命中并进入 token exchange
- Google token / Gmail API 端点可达
- 现在停在“需要用户自己在浏览器完成 Google 授权”这一步

## 结论

这轮 Gmail 接入已经做到：

- 代码结构接好
- 本地配置接好
- 页面主线接好
- 授权入口接好
- draft 接口接好
- 精确阻塞点查清

当前如果要真正完成 Gmail real draft creation，优先要解决的是：

1. 由用户在浏览器完成一次真实 Google 授权
2. 确认 Google Cloud Console 的 redirect URI / test users / Gmail API 配置无误
3. 然后回到 `/connections` 再点一次 `Create Gmail draft`
