# 给花海接入 Gemini

花海继续由 GitHub Pages 发布。此服务接收经过白名单过滤的场景与陪伴状态枚举摘要，不接收自由输入、聊天记录、照片或完整存档。暂未部署时，花海自动使用本地台词，完全不调用 Gemini。

## 第一次部署（Windows）

1. 注册并登录 https://dash.cloudflare.com/，使用 Workers Free 方案，无需购买域名。
2. 更换之前发到聊天中的 Gemini 密钥。新密钥只填入下面的交互提示，禁止写进代码、GitHub 或聊天。
3. 在电脑终端进入本仓库的 `server` 文件夹，逐行执行：

```powershell
npx wrangler login
npx wrangler deploy
npx wrangler secret put GEMINI_API_KEY
```

`login` 会打开浏览器要求授权；`deploy` 会创建代理与用于计数的 SQLite Durable Object，并显示 `https://violet-garden-dialogue.你的子域名.workers.dev`。`secret put` 会提示输入新密钥，作为加密 Secret 保存。

4. 把 Worker 地址加上 `/dialogue`，填入仓库根目录 `dialogue-config.js` 的 `DIALOGUE_ENDPOINT`。这里仅填公开代理网址，绝不填密钥。
5. 推送到 GitHub main，等待 Pages 部署。配置好后可在浏览器网络面板查看 `/dialogue` 请求；台词为静默低频触发，不会一进页面就请求。

如果不熟悉终端，先完成账号注册，之后可以在本机协助执行部署；登录授权与输入密钥由账号所有者完成。

## 节省用量

- 台词约每 2–4 分钟出现一次，页面隐藏或关闭“偶尔说话”时不发起请求。
- 每次请求最多生成 8 句；本地按场景与状态摘要保存 30 天，代理缓存最长 30 天（边缘缓存可能提前被淘汰）。
- 浏览器每天最多发起 8 次请求，两次请求至少间隔 10 分钟；失败也记入次数，避免不断重试。
- 服务端在调用 Gemini 前原子计数，所有访客合计每天最多 60 次，聊天间隔 8 秒，自动台词间隔 60 秒；失败也占一次。UTC 零点重置。额度耗尽使用本地台词。
- `wrangler.jsonc` 的 `DAILY_LIMIT` 可调为 0 停止生成；代码最大允许 60。客户端限制只是节省策略，真正的全站预算由 Durable Object 强制执行。
- 不创建付费的显式上下文缓存，直接复用已生成台词。默认使用 `gemini-3.5-flash-lite`；可在 Worker 环境变量 `GEMINI_MODEL` 改成账号可用的型号。模型可用性与计费由 Google 决定。

只允许生产站点 Origin 的浏览器调用。Origin 限制无法代替身份认证，恶意脚本仍可能伪造 Origin 并耗尽每日次数，但不会突破服务端每日 Gemini 调用上限。无需向网页下发密钥。

Cloudflare Free 超额会拒绝服务，不需要升级付费方案；Gemini 的额度与计费单独管理。服务端调用次数限制不等于 Google 账单金额上限。

参考：

- https://developers.cloudflare.com/workers/platform/pricing/
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/durable-objects/platform/pricing/
- https://ai.google.dev/gemini-api/docs/caching

## 健康检查与排错

`GET /health` 不调用 Google。带生产站点 Origin 的 `GET /status` 只检查 Google 密钥与模型列表，不生成内容、不消耗生成 token。`POST /dialogue` 成功响应的 `X-Dialogue-Cache: HIT` 表示复用了缓存；`MISS` 表示刚刚生成。缓存使用 Cloudflare 边缘 Cache API，每日预算存于 Durable Object。生成超时上限为 25 秒，前端等待上限为 28 秒；失败后回退到本地台词，不自动重试。

当前生产代理：`https://violet-garden-dialogue.soonmingpoo.workers.dev/dialogue`。已验证 `gemini-3.5-flash-lite` 生成成功，同一场景重复请求返回 `X-Dialogue-Cache: HIT`。

## 状态感知对白（协议 v3）

客户端 `dialogue-context.js` 将亲密度、心情和体力分档，只发送档位；附带季节、时段、景点、天气、当前活动、最后一次回应类型、偏好季节/景点及最多两段回忆 ID。服务端再次白名单过滤，未知字段不会进入提示词，请求体最多 1 KB。照片、具体分值、时间戳、访问次数和完整存档都不上传。

缓存键包含全部规范化摘要。状态处于同一档位可复用台词，跨亲密阶段或回忆变化会使用不同缓存。v3 升级清除旧场景台词缓存，但保留浏览器当日调用计数和冷却，不会借升级重置预算。响应与 `/health` 包含 `contextVersion: 3`。

Gemini 根据摘要生成八句短台词；有缓存时手动说话优先使用真实生成内容。自由聊天另见下文。单次输入比原来的三个场景枚举稍长，浏览器每日 8 次、全站每日 60 次。

2026-12-11 实测：冬夜亭中休息的示例摘要生成成功，八句中包含休息、赏雪与紫藤亭记忆；同一摘要第二次返回 HIT，内容相同。只执行了一次真实生成及一次缓存复验。

## 2026-12-16 紫灯短信聊天

右下角「聊天」打开侧边气泡窗，回车或点发送，收起后保留本页对话。刷新或清空移除页面记录。网页只在主动发送时将本次消息（最多200字符）、最近三轮成功对话及场景摘要通过 Worker 的 POST /chat 发给 Gemini。聊天不会写入本地存档或公共缓存，第三方数据处理取决于服务提供方。请勿发送隐私信息。

聊天和自动台词共用全站每日60次生成上限。聊天请求至少相隔8秒，自动台词仍需间隔60秒，失败不自动重试。聊天窗打开时暂停自动台词请求。人设由服务端指令约束，无法保证每次生成都完全符合。实测一条含换身份要求的上下文消息返回紫灯口吻，响应 no-store。前端见 garden-chat.js，代理见 server/worker.js。
