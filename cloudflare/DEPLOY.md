# SpikeNotes · Cloudflare Pages + Workers 部署指南（免实名 · 免备案）

**为什么走 Cloudflare**：阿里云 OSS 默认域名强制 `Content-Disposition: attachment`，浏览器访问 `.html` 只会下载不会渲染，必须绑定**已备案的自定义域名**才能解除（见阿里云帮助文档 0048-00000001）。而你暂时无法实名备案。Cloudflare 全球 CDN、**注册只需邮箱、无需身份证、无需备案**，且 Workers 能跑真实 Spike AI 后端——是目前最顺的上线路线。

```
浏览器 ──▶ Cloudflare Pages（托管 web/dist，*.pages.dev）
              ├─POST /api/spike─▶ Cloudflare Worker（spike-api，*.workers.dev）
              │                    ├─ 有 Key → 直连 GLM-4-Flash / Dify
              │                    ├─ 无 Key → 内联演示模式（不报错）
              │                    └─ 三道闸：隐私同意 / 主题限制 / 每日 15 条配额（KV 计数）
              └─POST /analytics─▶ 同一 Worker（埋点）
                                   ├─ POST /analytics 写 D1（pageview / vocab_studied 等匿名事件）
                                   └─ GET  /analytics 读聚合（/stats 页展示）
```

前端通过构建变量指向 Worker URL；未配置自动回退本地路径：
- `VITE_SPIKE_API_URL` → `https://spike-api.<子域>.workers.dev`（Spike 对话，回退 `/api/spike`）
- `VITE_ANALYTICS_API_URL` → `https://spike-api.<子域>.workers.dev/analytics`（匿名统计，回退 `/api/analytics`）

---

## 一、注册 Cloudflare

1. 打开 `https://dash.cloudflare.com/sign-up`，用**邮箱**注册（无需手机号/身份证）
2. 邮箱验证后进入控制台

---

## 二、Pages：部署前端（纯拖拽，不用装任何东西）

1. 左侧菜单 → **Workers & Pages** → 点 **「创建」** → 选 **「Pages」** Tab → 选 **「直接上传」**（Direct Upload）
2. 项目名填：`spike-notes`（会生成 `https://spike-notes.pages.dev`）
3. 点「创建项目」→ 进入上传页，把本地 **`web/dist/` 里的全部文件**拖进去：
   - `index.html`、`assets/`（文件夹）、`favicon.svg`、`robots.txt`、`_redirects`
   - ⚠️ 只传 dist 内容，**不要**把 dist 文件夹本身拖进去
4. 点「部署」→ 稍等 10 秒 → 得到 **`https://spike-notes.pages.dev`**
5. 打开访问：
   - 首页 ✅
   - 深链 `/subject/0580`、`/practice` ✅（`_redirects` 已配置 `/* → /index.html 200`，SPA 回退自动生效）
   - Spike 聊天此时为**演示模式**（Worker 还没接）

> 以后更新：直接重新「直接上传」覆盖即可（同项目名会替换为新版本）。

---

## 三、Worker：部署 Spike 后端

1. **Workers & Pages** → **「创建」** → 选 **「Workers」** Tab → 项目名 `spike-api` → **「部署」**（先创建空的）
2. 点进 `spike-api` → **「编辑代码」** → 全选删掉默认代码 → 粘贴仓库 `cloudflare/spike-worker/index.js` 的**全部内容** → 右上角 **「部署」**
3. 返回 Worker 概览 → **「设置」→「变量与机密」→「添加」**：
   - `SPIKE_LLM_PROVIDER` = `zhipu`（普通变量）
   - `SPIKE_LLM_API_KEY` = 你的 GLM-4-Flash Key（选「**加密**」类型，智谱开放平台 bigmodel.cn 申请）
   - （可选）`SPIKE_LLM_MODEL` = `glm-4-flash`
   - （可选，走 RAG 时）`SPIKE_BACKEND` = `dify` + `SPIKE_DIFY_API_KEY` = `app-xxx`
4. **（推荐）创建 KV 命名空间用于「每日配额计数」**：
   - 控制台左侧 **「Workers & Pages」→ 你的 `spike-api` → 「设置」→「绑定」→「添加」→ 选「KV 命名空间」**
   - 变量名填 **`SPIKE_KV`**；下方选「**创建新的**」命名空间，名称随意（如 `spike-limits`）
   - 保存后 Worker 自动重新部署
   - 若不想用 KV：不绑 `SPIKE_KV` 也能跑，只是每日 15 条配额**不生效**（仅前端软提示），建议绑定以真正限制资源
5. **（推荐）创建 D1 数据库用于「匿名学习统计」**（埋点 /analytics + /stats 看板需要）：
   - 控制台左侧 **「Workers & Pages」→ `spike-api` → 「设置」→「绑定」→「添加」→ 选「D1 数据库」**
   - 变量名填 **`SPIKE_D1`**；下方选「**创建新的**」数据库，名称 `spike-analytics`（或随意）
   - 保存后 Worker 自动重新部署
   - 首次写入会自动建表（`CREATE TABLE IF NOT EXISTS events ...`），无需手工 SQL
   - 不绑 D1 也能跑，只是埋点静默失败、/stats 看板显示「暂无数据」（不报错）
6. Worker 会拿到公网地址：**`https://spike-api.<你的子域>.workers.dev`** ← 复制这个，下一步用

> 添加/修改环境变量或绑定后，Worker 会自动重新部署，无需手动。

---

## 四、把前端指到 Worker（重构建 + 重新上传）

1. 本地构建，注入两个环境变量（Worker 地址）与 `VITE_ANALYTICS_API_URL`（Worker 的 /analytics 路径）：

   ```bash
   cd web
   VITE_SPIKE_API_URL="https://spike-api.<你的子域>.workers.dev" \
   VITE_ANALYTICS_API_URL="https://spike-api.<你的子域>.workers.dev/analytics" \
   npm run build
   ```

2. 回到 Pages `spike-notes` → **「直接上传」** 新 `dist/` 覆盖
3. 打开网站 → Spike 聊天框头部徽章应显示 **`LLM · zhipu`**（没配 Key 则显示「演示模式」，不报错）
4. 打开 **`/stats` 页** → 应看到「累计访问 / 总背词 / 学科分布 / 近 30 天趋势」（埋点数据由 D1 聚合，真实匿名）

> 埋点默认只在用户同意 Cookie 且未开 DNT 时上报（前端 `analytics.ts` 双保险），后端再次校验 DNT 头并丢弃。

---

## 五、验证

```bash
# 1) Worker 状态探测（含每日配额）
curl "https://spike-api.<你的子域>.workers.dev?uid=test-user-1"
# 期望：{"ok":true,"mode":"llm","provider":"zhipu","model":"glm-4-flash",
#        "dailyLimit":15,"remaining":15,...}

# 2) 真实对话（必须带 consent:true，否则被隐私闸门拒绝）
curl -X POST https://spike-api.<你的子域>.workers.dev \
  -H "Content-Type: application/json" \
  -d '{"message":"速度的公式是什么？","subject":"Physics","userId":"test-user-1","consent":true}'
# 期望：{"reply":"...","mode":"llm","remaining":14,"dailyLimit":15}

# 3) 隐私闸门：缺 consent → 拒绝
curl -X POST https://spike-api.<你的子域>.workers.dev \
  -H "Content-Type: application/json" \
  -d '{"message":"速度的公式是什么？"}'
# 期望：{"reply":"...","mode":"blocked","reason":"consent"}

# 4) 主题闸门：明显非学习 → 拒绝（不调 LLM，省资源）
curl -X POST https://spike-api.<你的子域>.workers.dev \
  -H "Content-Type: application/json" \
  -d '{"message":"给我写一首诗","userId":"u","consent":true}'
# 期望：{"reply":"...","mode":"blocked","reason":"topic"}

# 5) 埋点写入（匿名事件 → D1）
curl -X POST https://spike-api.<你的子域>.workers.dev/analytics \
  -H "Content-Type: application/json" \
  -d '{"type":"pageview","payload":{"path":"/subject/0580"}}'
# 期望：{"ok":true}

# 6) 聚合看板（/stats 页同源数据）
curl https://spike-api.<你的子域>.workers.dev/stats
# 期望：{"totalPageviews":N,"totalStudied":N,
#        "bySubject":{"math":N,"physics":N,"chem":N},
#        "last30d":[{"date":"2026-08-21","count":N},...],"d1Ready":true}
```

---

## 六、三道强制闸门说明（合规 + 成本控制）

Spike AI 后端在 **Cloudflare Worker 端**强制执行三道闸，前端绕过无效：

| 闸门 | 行为 | 触发条件 |
|---|---|---|
| **隐私同意** | 拒绝回答，返回 `mode:"blocked",reason:"consent"` | 请求 `consent !== true` |
| **主题限制** | 礼貌拒绝，返回 `reason:"topic"`，**不调用 LLM**（省 token） | 命中 `OFF_TOPIC_PATTERNS`（色情/暴力/违法/政治/写诗讲笑话等明显非学习意图）|
| **每日配额** | 拒绝回答，返回 `reason:"quota",remaining:0`，到 UTC 0 点重置 | 同一 `userId` 当天累计 ≥ 15 条（KV 计数）|

- **隐私同意**：前端在聊天框内显示《隐私协议》卡片，用户点「同意并开始使用」后才发请求（并写入 localStorage）。未成年人合规保护。
- **主题限制**：本地正则硬拦截明显越界问题；同时 system prompt 也约束 LLM 只答学习相关问题，双保险。
- **每日配额**：依赖 `SPIKE_KV` 绑定；未绑则降级为「不限」（仅前端显示剩余，不强制）。

> 演示模式（无 API Key）同样遵守三道闸；mock 回复不计入配额（不计费）。

---

## 六、费用（个人项目免费）

| 资源 | 免费额度 |
|---|---|
| Cloudflare Pages | 无限站点，每月 500 次构建，无流量限制 |
| Cloudflare Workers | 每天 100,000 次请求 |
| Cloudflare D1 | 5 GB 存储、每天 500 万行读、10 万行写（个人站用不完）|

学习/申请展示站完全用不完。自定义域名（如 `spikenotes.dev`）后续可随时绑，**无需备案**（Cloudflare 服务器在海外）。

---

## 环境变量速查（Worker）

| 变量 | 说明 | 例 |
|---|---|---|
| `SPIKE_BACKEND` | `llm`（默认）或 `dify` | `llm` |
| `SPIKE_LLM_PROVIDER` | `openai`/`deepseek`/`zhipu`/`moonshot` | `zhipu` |
| `SPIKE_LLM_API_KEY` | LLM Key（直连必填，存加密） | `xxxx` |
| `SPIKE_LLM_BASE_URL` | 留空用默认 | — |
| `SPIKE_LLM_MODEL` | 留空用默认 | `glm-4-flash` |
| `SPIKE_DIFY_BASE_URL` | 默认 `https://api.dify.ai` | — |
| `SPIKE_DIFY_API_KEY` | backend=dify 时必填 | `app-xxxx` |
| `SPIKE_IMAGE_API_KEY` | 配了后 `POST /image` 用 CogView-3 生成助记漫画；未配则前端回退占位图 | `xxxx`（与 LLM Key 同值） |
| `SPIKE_WECHAT_WEBHOOK` | 配了后 `POST /feedback` 把新留言推送到企业微信群机器人（存加密 secret） | `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxx` |

留言接口说明：`POST /feedback`（body: `{name, contact, message}`）→ 校验 + 限流（同 IP 5 分钟 1 条、全局每小时 50 条）→ 存 KV（key `fb:msg:*`，保留 90 天）→ 推送企业微信。webhook 未配/失败不阻塞（数据已存档）。

前端只需两个构建变量：
- `VITE_SPIKE_API_URL`（Worker 公网地址，Spike 对话）
- `VITE_ANALYTICS_API_URL`（Worker 公网地址 + `/analytics`，匿名统计）
