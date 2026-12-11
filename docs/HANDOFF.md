# 紫灯花海：跨电脑交接

最后整理：2026-12-11。本文与仓库代码是项目上下文，不需要读取任何旧 Codex 聊天。

## 先确认当前状态

- 当前功能包含原有花海、漫画气泡、记忆、天气、拍照、左腕稳定，以及本轮同行手记、自然停留、环境声音和可读性修正。具体提交见 Git 历史。
- 用户于 2026-12-11 明确说「ok 现在开始继续改了」，已授权继续五项待办。本轮五项已实现并验证。**先读 [BACKLOG.md](BACKLOG.md)** 查看规则与完成记录，不要重新实施已完成项。
- 当前网站、Gemini 代理均已建立；换电脑正常开发无需重新创建它们或重新填写密钥。

## 项目与服务

| 项目 | 地址 / 设置 |
| --- | --- |
| 主仓库（公开） | https://github.com/Wendy12345aa/violet-lantern-garden |
| 网站 | https://wendy12345aa.github.io/violet-lantern-garden/ |
| 网站发布源 | GitHub Pages，`main` 分支根目录 `/`，`.nojekyll` |
| Gemini 代理 | https://violet-garden-dialogue.soonmingpoo.workers.dev/dialogue |
| Worker 名称 | `violet-garden-dialogue` |
| Worker 配置 | `server/wrangler.jsonc` |
| 当前模型配置 | `gemini-3.5-flash-lite`，是否继续可用以账号实际情况为准 |

**只更新 GitHub / GitHub Pages，不更新 Space / Sites。** 不要使用旧电脑里早期的 Sites 导出目录覆盖本仓库。

## 新电脑第一次打开

准备 Git、Node.js 和支持 WebGL 的浏览器。项目已在 Node.js 22 验证；网页是原生 ES modules + Three.js，没有安装前端 npm 依赖的步骤。

在你想存放项目的文件夹打开终端：

```sh
git clone https://github.com/Wendy12345aa/violet-lantern-garden.git
cd violet-lantern-garden
npm run dev
```

打开 http://127.0.0.1:8080/ 。不要双击 `index.html`，也不要使用 `file://`。仓库包含实际 GLB 模型，不依赖旧电脑的 Downloads、Temp、输出目录或其他仓库。

另开终端，在仓库目录运行：

```sh
npm test
```

若 8080 端口占用，PowerShell 可用：

```powershell
$env:PORT = '8081'
npm run dev
```

公开仓库克隆无需 GitHub 密钥。提交、推送时，在新电脑通过自己的 GitHub 登录配置权限，不复制旧电脑的凭据文件。Git 作者姓名和邮箱使用本人设置。

### 给另一台电脑上的 Codex

在 Codex 中打开**克隆后的仓库根目录**，可以直接发：

```text
这是紫灯花海项目。先读取 AGENTS.md、docs/HANDOFF.md 和 docs/BACKLOG.md，
根据仓库文档接手，不依赖旧聊天。先汇报当前已上线功能和待办；
先汇报当前状态与限制；没有明确的新需求时，不自行展开新功能。
```

`AGENTS.md` 会提醒后续代理先读这两份文档。旧等待条件已由用户明确解除，后续按用户的新指令推进，不自动恢复额度门槛。

## 已上线功能

- 3D 花海；春夏秋冬；清晨、白昼、晚霞和夜晚；渐变天空与远景雾。
- 默认慢步漫游，支持点地移动、WASD、跑步、动作和跟随视角；操作栏默认收起。
- 紫藤亭休息、月光湖赏景、灯笼树点灯；自动游园；湖岸和长凳避障；湖面倒影。
- 原创四季合成器器乐，约 2–3 分钟变奏；默认尝试播放，浏览器拦截时在首次操作后启动；后台暂停，可手动关闭。
- 头顶漫画气泡、说话时看向镜头与小动作；左下角“说句话”可手动触发。
- 气泡下的同行、休息或湖边回应会触发实际行动，约 14 秒后随气泡收起。
- 101 句新增本地场景台词，与缓存的 AI 台词、记忆对白混合；避开最近六句。
- 本机偏好记忆：常选季节、到访景点和回访次数；偏好至少两次才用于对白，可清除。
- 晴朗、微风、薄雾、细雨；可手动选择或随季节约四分钟轮换。
- 拍照模式：隐藏界面、暂停角色，拖动取景、调远近，下载无界面的 PNG。
- 左腕稳定：走路、跑步时保持左肘和左腕的自然弯曲，由上臂摆动；其他动作保持原样。

本轮新增：更紧凑且高对比的漫画对白、独立自然停留、风雨与脚步环境音，以及“操作 → 同行手记”中的亲密度、心情、体力、回忆与阶段解锁。规则与验证见 BACKLOG.md。

## 代码入口

| 文件 | 负责内容 |
| --- | --- |
| `index.html` | 界面、气泡 SVG/CSS、操作栏、拍照工具栏 |
| `app.js` | 场景、输入、角色加载、动画、交互、镜头、各模块串联 |
| `flower-meadow.js` | 花海复用、季节、天空、风摆、雪点 |
| `garden-places.js` / `lake-reflection.js` | 景点与湖面倒影 |
| `navigation.js` / `seat-transition.js` | 湖岸、长凳绕行与坐下起身位置过渡 |
| `rest-pose.js` | 坐姿 IK、裙装与座面接触约束 |
| `wrist-motion.js` | 克隆并修正走路、跑步的左腕／左肘旋转轨道 |
| `conversation.js` | 说话小动作、转头和本地回应选项 |
| `companion-dialogue.js` / `dialogue-config.js` | 客户端节流、缓存、台词选择及公开代理地址 |
| `local-dialogue.js` / `garden-memory.js` | 新增本地台词与本机偏好统计 |
| `season-music.js` / `ambient-sound.js` | 自编器乐、风雨／脚步合成、共享音频上下文及独立开关 |
| `natural-pauses.js` | 漫游自然停留与可还原的小幅姿态 |
| `companion-progress.js` | 本地亲密度、心情、体力、阶段、回忆与每日奖励限制 |
| `garden-weather.js` / `photo-mode.js` | 天气、雾、雨与渲染帧照片导出 |
| `server/worker.js` | Gemini 转发、边缘缓存与 Durable Object 每日预算 |
| `tests/` | 导航、坐姿过渡、台词预算、音乐、实际模型姿态、记忆、天气、拍照测试 |

当前主要彩色角色是 `violet-blossom-textured-eyefix.glb`。其余 GLB 用于静态模型和动作对比。Three.js、GLTFLoader 和相关工具已随仓库保存；避免无必要改动第三方文件。

## Gemini 与费用控制

- API 密钥只在 Cloudflare Secret `GEMINI_API_KEY` 中，源码只有公开代理网址。
- **不要把密钥、登录 token、`.env`、`.dev.vars`、`.wrangler` 或旧电脑认证配置放入 Git。**
- 每批最多 8 句，输出上限 512 tokens；浏览器每天最多 8 次请求，两次请求至少间隔 10 分钟。
- 全站每天最多 20 次上游请求，最短间隔 60 秒；失败也计数，按 UTC 零点重置。
- 生成结果本地缓存 30 天，边缘 Cache API 最长 30 天，可能提前淘汰；每日预算存于 SQLite Durable Object。
- 手动说话、回应、本地记忆和已有台词不等于一次新的模型调用；遇到限额、断网或失败会回退本地台词，不自动重试。
- 代理日限额是项目自己的节流，不是 Google 的免费额度，也不是账单金额保证。Google 实际额度按账号／项目／模型确认；未获用户许可不要升级付费服务。
- 代理仅允许生产站点 Origin。**localhost 预览 AI 请求被拒绝并回退本地台词是预期行为**，不表示页面坏了。不要为调试随意放宽生产权限。

仅修改网页通常无需登录 Cloudflare。若确实修改 Worker，在仓库执行：

```sh
npx wrangler login
npx wrangler deploy --config server/wrangler.jsonc
```

账号所有者完成登录授权。现有 Secret 通常会保留，不需要读取或重输。只有用户需要更换密钥时，才在 `server` 目录交互执行 `npx wrangler secret put GEMINI_API_KEY`，不要将值写入命令行参数或聊天。

详细部署与诊断见 [server/README.md](../server/README.md)。`GET /health` 不调用 Google；带生产 Origin 的 `GET /status` 只检查密钥／模型列表；生成测试会占预算，避免反复尝试。

## 验证与发布

当前功能基线已通过 `npm test`，并实际检查过漫画气泡、天气入口、拍照 PNG 下载；左腕测试检查了 127 个相关顶点的周期形状稳定性。这不代表未来修改自动通过。

开始获准的修改后，按变更范围运行检查。涉及骨骼时检查走路、跑步、挥手、坐下和起身，避免叠加姿态不还原、骨骼位移累积或衣袖／头发／裙摆互相拉扯。涉及气泡时检查昼夜、窄屏、跟随位置、文字清晰度和回应按钮。涉及拍照时检查 PNG 非空且不带界面。

仅在获得相应修改与发布授权后：

```sh
git status --short
git diff --check
git add <本次修改的文件>
git commit -m "描述本次修改"
git push origin main
```

推送 main 会自动触发 Pages，包括仅文档提交。可在仓库 Actions / Pages 查看部署，等待成功后检查线上效果。无需旧电脑 `github-garden-admin.cjs` 辅助脚本，也不要把其认证环境搬过来。仓库不需要构建 `dist` 目录。

## 限制与接手注意

- 本机记忆、偏好、台词缓存通过 localStorage 保存，**不会随 Git 克隆或换电脑自动同步**；亲密度和回忆也只有本地存档，没有账号或云同步。此交接文档同步的是开发上下文。
- 无登录、自由文本聊天、长期剧情代理或 AI 自动规划行动；当前 AI 只生成场景短台词，其他交互是本地规则。
- 音乐是程序合成器器乐，不是真人录音；音频自动播放受浏览器策略影响。
- 坐姿与衣裙仍为简化骨骼和接触约束，不能视为完整布料碰撞；左腕修正也保留了模型本身的造型限制。
- 气泡本轮已缩小并提高对比度，保留漫画轮廓；正文字号不因缩小而降低。
- 亲密成长每日最多 12 点；10 / 25 / 50 / 80 点有实际解锁。回忆包含首次照片缩略图，清除“偏好”不会清除同行手记。
- 环境音与音乐是独立开关，共用一个 AudioContext；后台挂起，音频自动播放仍受浏览器限制。
- 每次完成变更后更新本文和 BACKLOG.md，写清状态、测试及限制；不要只在聊天里说“完成”。
