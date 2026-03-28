# Email Twin - Overnight Report

## 今晚完成了什么

项目已经从 `Ghost of Choice` 明确 pivot 到 `Email Twin`。

当前产品主线是：

1. `Build My Twin`
   通过持续聊天建立用户的数字分身，并生成结构化 `TwinProfile`
2. `Twin Recommends`
   由 twin 主动推荐接下来最值得联系的人，并产出邮件草稿

这不是简单换名字，而是已经把：

- 页面叙事
- domain schema
- 服务层
- provider 调用任务
- 结果展示方式

都切到了新产品世界观。

## 当前可用能力

### 1. Build My Twin

可用。

用户可以：

- 在 `/build` 和 twin 对话
- 让系统逐步生成 `TwinProfile`
- 看到 `alignmentScore`
- 看到当前 profile summary
- 继续补信息提高 twin 的理解完整度

### 2. Twin Recommends

可用。

用户可以：

- 进入 `/connections`
- 让 twin 主动选择当前最值得联系的 1 到 3 个对象
- 查看：
  - why this person
  - why now
  - opening angle
  - expected connection value
  - email draft
  - softer version
  - bolder version
  - follow-up suggestion

### 3. Gmail

当前做到：

- 已有 Gmail OAuth 接口层
- 已有 Gmail draft creation API 路径
- 如果缺少 Google OAuth 凭据，则会自动进入 simulation 模式

也就是说：

- 产品主线不会因为 Gmail 凭据缺失而崩
- 但如果要真实 create draft，需要补 Google Cloud OAuth 相关环境变量

## MiniMax 当前状态

MiniMax 仍然是当前真实模型主线。

当前主线任务都会优先走 MiniMax：

- `build_twin`
- `recommend_connections`

mock 仍然保留，但已经降级为 fallback 角色，而不是产品主线。

## 当前最适合 demo 的路径

1. 打开 `/`
2. 进入 `/build`
3. 点击 `Load demo brief`
4. 再补 1 到 2 轮你的目标、你想接触的人、你的邮件风格
5. 点击进入 `/connections`
6. 让 twin 主动推荐联系人
7. 展示推荐理由和邮件草稿
8. 点击 `Create Gmail draft`
9. 如果 Gmail 还没配，展示 simulation 说明页 `/gmail`

## 目前最大的 MVP 简化

当前联系人池仍是 demo candidate pool，而不是 Gmail 实时联系人。

这是有意识的 MVP 简化，因为这一版最重要的是保住：

- 先训练分身
- 再由分身决定谁值得联系

而不是陷入 Gmail 数据接入细节里把主流程拖垮。

## 当前剩余风险

### 风险 1

真实模型输出可能偶发字段漂移。

当前已经有 normalize 和 fallback，但明天最好继续压测更多真实输入。

### 风险 2

Gmail draft 真实可用性依赖 Google OAuth 凭据。

如果没有 `GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI`，就只能进入 simulation。

### 风险 3

联系人池目前还是 demo pool。

这不影响产品 demo，但会限制“完全自主连接发现”的真实度。

## 明天最值得继续做的 3 件事

1. 接上 Google OAuth 凭据，验证真实 Gmail create draft
2. 用更多样例继续压测 MiniMax 的 profile synthesis 和 recommendation 质量
3. 把 candidate pool 从 demo 数据升级到 Gmail threads / contacts
