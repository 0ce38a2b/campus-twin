# Gmail Integration Report

## 1. 是否成功读取 gmail_setup.txt

成功。

已读取并规范化以下字段：

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GMAIL_TEST_ACCOUNT`
- `TEST_RECIPIENT`

缺失字段已自动补默认值：

- `APP_PORT=3000`
- `APP_BASE_URL=http://localhost:3000`
- `GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback`
- `GMAIL_MODE=draft-first`

## 2. 是否已写入 .env.local

成功。

已通过 `npm run setup:gmail` 安全写入本地 `.env.local`。

没有把完整 client secret 或 token 打印到文档里。

## 3. 本轮改动的关键文件

- [.gitignore](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/.gitignore)
- [.env.example](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/.env.example)
- [package.json](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/package.json)
- [scripts/load-gmail-setup.mjs](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/scripts/load-gmail-setup.mjs)
- [src/lib/gmail.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/gmail.ts)
- [src/lib/domain/email-twin.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/lib/domain/email-twin.ts)
- [src/app/api/gmail/auth-url/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/auth-url/route.ts)
- [src/app/api/gmail/status/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/status/route.ts)
- [src/app/api/gmail/draft/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/draft/route.ts)
- [src/app/api/gmail/callback/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/gmail/callback/route.ts)
- [src/app/api/auth/google/callback/route.ts](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/app/api/auth/google/callback/route.ts)
- [src/components/gmail-page-client.tsx](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/components/gmail-page-client.tsx)
- [src/components/connections-client.tsx](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/src/components/connections-client.tsx)

## 4. 当前 OAuth / Gmail 状态

### 已完成

- 本地 Gmail 配置可读
- OAuth URL 可生成
- OAuth state cookie 可写入
- `/api/auth/google/callback` 已存在
- `/api/gmail/status` 可返回结构化连接状态
- 推荐页里的 `Create Gmail draft` 已接到真实 Gmail route

### 当前阻塞

当前阻塞不在配置文件，不在 redirect path，也不在页面按钮。

当前阻塞点是：

- 还没有发生一次真实的浏览器 Google 授权
- 因此当前没有 refresh token
- 所以真实 Gmail draft 还没有被实际创建出来

因此当前最准确的诊断是：

1. `配置文件问题`
   不是。配置已经读入并落到 `.env.local`。
2. `redirect URI 不匹配`
   当前没有证据表明是这个问题；本地已统一使用 `/api/auth/google/callback`，并且 callback 路由已接好。
3. `test user 未配置`
   目前还没走到能验证这一步，因为还没有做真实浏览器授权。
4. `Gmail API 未启用`
   目前还没走到拿到真实 token 的那一步，所以还没有实际验证到真实 draft 创建。
5. `token 获取成功但 scope 不足`
   当前未发生，因为还没拿到 token。
6. `draft 创建失败`
   当前真实 draft 失败的根因是还拿不到 refresh token / access token。
7. `代码问题`
   当前主阻塞不是代码结构问题。OAuth URL、state cookie、callback 路由、draft route 都已经接好。
8. `需要用户手动授权的正常步骤`
   是，当前就停在这一步。现在最需要的动作就是用户亲自在浏览器完成 Google 授权。

## 5. 当前最适合 demo 的操作路径

1. `npm run setup:gmail`
2. `npm run dev -- --port 3000`
3. 打开 `http://localhost:3000`
4. 去 `/build`
5. 构建 Twin
6. 去 `/connections`
7. 生成推荐与邮件草稿
8. 点击 `Create Gmail draft`
9. 再打开 `/gmail` 展示 Gmail status、redirect URI、OAuth readiness

## 6. 当前证据文件

- [gmail-status-live.json](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/evidence/gmail-status-live.json)
- [gmail-auth-url.json](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/evidence/gmail-auth-url.json)
- [gmail-oauth-validation.json](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/evidence/gmail-oauth-validation.json)
- [google-network-check.json](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/evidence/google-network-check.json)
- [email-twin-gmail-flow.json](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/evidence/email-twin-gmail-flow.json)
- [gmail-end-to-end-validation.json](/C:/Users/ussth/Desktop/UNNC_30H_AI_Hackathon/evidence/gmail-end-to-end-validation.json)

## 7. 用户接下来最需要手动做什么

如果你们在自己的浏览器和正常网络环境里继续推进，建议按这个顺序做：

1. 确认这台运行 Next.js 的机器能访问 Google 域名
2. 确认 Google Cloud Console 里已启用 Gmail API
3. 确认 OAuth consent screen 已配置，并把测试账号加入 test users
4. 确认授权回调 URI 包含：
   `http://localhost:3000/api/auth/google/callback`
5. 打开 `/gmail`
6. 点击 `Connect Gmail`
7. 完成 Google 授权
8. 回到 `/connections`
9. 再次点击 `Create Gmail draft`

## 8. 参考官方文档

- Google OAuth Web Server Flow:
  https://developers.google.com/identity/protocols/oauth2/web-server
- Gmail API `users.getProfile`:
  https://developers.google.com/gmail/api/reference/rest/v1/users/getProfile
- Gmail API `users.drafts.create`:
  https://developers.google.com/gmail/api/reference/rest/v1/users.drafts/create
