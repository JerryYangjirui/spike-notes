# SpikeNotes · Spike AI 助教联调指南

> ⚠️ **架构迁移说明（2026-08）**：本项目后端已迁移到 **Cloudflare Pages + Workers（D1/KV）**，线上部署、留言板（企业微信推送）与匿名统计等新接口见 [cloudflare/DEPLOY.md](../cloudflare/DEPLOY.md)。
> 本文档保留 Vercel 时代的联调细节（LLM Provider 配置表仍适用于 Cloudflare Worker 的环境变量），Vercel 相关步骤仅作历史参考。

本指南说明 **本机联调** 与 **Vercel 部署** 两套流程，让你把 AI 助教从「演示模式」升级为「真·AI 对话」。

---

## 1. 工作原理（先看这里）

- 前端：`src/components/SpikeChat.tsx`（右下角浮动按钮）→ 始终 `POST /api/spike`
- 后端：`api/spike.ts`（Vercel Serverless Function）→ 内部逻辑：
  1. 检查 `SPIKE_LLM_API_KEY` 环境变量
  2. **未配置 Key** → 用本地知识库做关键词检索生成回答（`mode: 'mock'`）
  3. **已配置 Key** → 调 OpenAI 兼容 LLM（`mode: 'llm'`）
- 默认 Provider / base URL / model 由 `SPIKE_LLM_PROVIDER` 决定。已内置常用映射（仅填 Provider + Key 两项即可联调）：

| Provider | 默认 base URL | 默认 model |
|---|---|---|
| `openai` | `https://api.openai.com/v1` | `gpt-4o-mini` |
| `deepseek` | `https://api.deepseek.com/v1` | `deepseek-chat` |
| `zhipu` | `https://open.bigmodel.cn/api/paas/v4` | `glm-4-flash` |
| `moonshot` | `https://api.moonshot.cn/v1` | `moonshot-v1-8k` |

> **一言蔽之**：只要设置 `SPIKE_LLM_PROVIDER=deepseek`（或 openai/zhipu/moonshot）和 `SPIKE_LLM_API_KEY=<你的 Key>`，即可联调。Base / Model 默认就好。

---

## 2. 本地联调流程（推荐先用本机起）

### 2.1 准备

```bash
cd SpikeNotes/web

# 安装依赖（首次或拉新代码后）
npm install
```

### 2.2 配置环境变量

```bash
cp .env.local.example .env.local
# 编辑 .env.local，把 SPIKE_LLM_API_KEY 替换成你的真实 Key
```

**示例（DeepSeek）：**
```dotenv
SPIKE_LLM_PROVIDER=deepseek
SPIKE_LLM_API_KEY=sk-1f2e...真实 Key...
```

### 2.3 启动联调模式

```bash
npm run dev:api
# 等同于：npx vercel dev
```

`vercel dev` 会同时启动：
- Vite 前端（默认 http://localhost:3000，**注意：不是 4173**）
- Vercel Serverless Function `api/spike.ts`（挂在 /api/spike）

### 2.4 验证

打开浏览器到 http://localhost:3000 → 点右下角 Spike 头像 → 应看到顶部徽章：
- 绿色 `LLM · deepseek` → 已成功联接真 LLM
- 灰色 `演示模式` → 已配置 Provider 但缺 Key
- 灰色 `离线 Mock` → 后端不可达（仅前端本地预览，无 Serverless 时显示）

任意发一条消息（如「勾股定理怎么用」），应得到真·LLM 的回答（不再是脚本化 mock 句式）。

### 2.5 手动探测 `/api/spike` 健康度

```bash
curl http://localhost:3000/api/spike
# 预期：{"ok":true,"mode":"llm","provider":"deepseek",...}

curl -X POST http://localhost:3000/api/spike \
  -H 'Content-Type: application/json' \
  -d '{"message":"勾股定理","subject":"Mathematics"}'
# 预期：{"reply":"...","mode":"llm"}
```

---

## 3. 仅前端预览（不接 LLM）

不需要联调、要演示范例时：

```bash
npm run build
npm run preview    # 默认 http://localhost:4173
```

没有 `/api/spike` 后端，前端会**自动降级**为客户端离线 mock（基于真实知识点的关键词检索），全站仍可正常对话。SpikeChat 头部会显示「离线 Mock」徽章。

---

## 4. 部署到 Vercel

### 4.1 推送仓库

项目根（`SpikeNotes/web/`）已含 `vercel.json`、`api/spike.ts`、`API_ENV.example`，可直接 `vercel deploy`。

### 4.2 在 Vercel 项目设置里加环境变量

进入 Vercel Dashboard → Your Project → Settings → Environment Variables，添加：

```
SPIKE_LLM_PROVIDER    deepseek
SPIKE_LLM_API_KEY     sk-xxx...
```

其他变量（base URL / model）一般无需填写。

### 4.3 重新部署

```bash
vercel --prod
```

部署后任意页面右下角 Spike 头像 → 看顶部徽章 → 应显示 `LLM · deepseek`，对话即真·AI。

---

## 5. 故障排查

| 现象 | 排查 |
|---|---|
| Spike 顶部永远显示「离线 Mock」 | ① vercel dev 是否启动？② 浏览器访问的端口是 **3000**（vercel dev）而非 4173（vite preview）③ 浏览器 Network 标签 GET /api/spike 看错误 |
| 红色 4xx / 5xx | DevTools → Network → /api/spike POST → 看 Response 里的 `error` / `detail` 字段（已截断前 300 字） |
| Key 没生效，仍是「演示模式」 | `SPIKE_LLM_API_KEY` 是否被 .env.local 隐藏？改环境变量后**重启 vercel dev**（它启动时读取） |
| LLM 调用慢 | `api/spike.ts` 默认 `maxDuration: 10`（秒）。可在 `vercel.json` 调整 |
| LLM 调用超时/失败已捕获 | 后端返回 `502 {error:'llm_error'}`，前端会回退到客户端 mock，体验不中断 |

---

## 6. 安全提示

1. **永远不要**把 `.env.local` 提交到 git。`.gitignore` 已含此规则。
2. `SPIKE_LLM_API_KEY` 是付费凭证。生产部署必须把它放在 **Vercel 项目环境变量**（加密存储），不要硬编码。
3. `api/spike.ts` 已做基础提示注入削弱（自动剔除含特定关键词的行），但仍属「最佳实践」级，对高度专业化对抗应使用专门的 LLM 安全网关。

---

## 7. 故意不解锁的事情

我们刻意**不做**的：
- 不在前端代码里硬编码任何 Key
- 不在用户浏览器本地存储 Key（仅读取服务端 `/api/spike` 探测结果 mode）
- 不记录对话历史到磁盘（仅在 10 条以内传给后端，拼上下文）

需要长期记忆？自己加 server-side DB（Vercel KV / Postgres 等）。本项目默认无状态。

---

## 8. ~~CogView-3 助记图 + 匿名统计~~（已废弃 / 已迁移）

> ⚠️ **本节内容已废弃（2026-08）**：Tom & Jerry 助记图功能已下线（前端 `SpikeMnemonic` 组件已删除）；匿名统计已迁移至 Cloudflare Worker + D1（`POST /analytics` 写入、`GET /stats` 看板，公开无鉴权）。以下内容仅作历史留档，线上不再使用。

新增两个 Serverless Function 与配套前端页面，用于「斩词」功能的 Tom & Jerry 助记图生成，以及合规的匿名学习数据统计。

### 8.1 助记图生成 `api/image.ts`

- **作用**：代理调用智谱 `CogView-3` 生成英文单词助记插画，浏览器无法直连（无 CORS），统一走服务端。
- **端点**：
  - `GET /api/image` → 自检 `{ ok:true, provider:"zhipu", model:"cogview-3" }`
  - `POST /api/image` → body `{ word:string, en?:string }`
    - 成功返回 `{ url }`（图床 URL）或 `{ b64 }`（base64 图片）
    - 降级返回 `{ error:"unavailable" }`（HTTP 200，前端显示 SVG 占位，体验不中断）
- **环境变量**：
  | 变量 | 必填 | 说明 |
  |---|---|---|
  | `SPIKE_IMAGE_API_KEY` | 推荐 | 智谱开放平台 Key（`Bearer`）。未设时**兜底复用** `SPIKE_LLM_API_KEY` |
  | `SPIKE_LLM_API_KEY` | 兜底 | 若未设专用图 Key，则复用此 Key |
- **缓存**：`/tmp/spike_mnemonic_<word>.json` 命中直接返回，避免重复花费（CogView-3 约 ¥0.25/张）。前端另有 IndexedDB 二级缓存。
- **合规**：prompt 限定为「原创教学风格、无品牌 logo、无版权文字叠加」，仅教学用途。

### 8.2 匿名统计 `api/analytics.ts`

- **作用**：采集匿名学习事件，公开看板 `/stats` 展示真实聚合数据（大学申请素材）。
- **端点**：
  - `GET /api/analytics` → 聚合 `{ totalPageviews, totalStudied, bySubject:{math,physics,chem}, last30d:[{date,count}] }`（从 jsonl 现算）
  - `POST /api/analytics` → body `{ type:string, payload?:any }`，事件类型如 `pageview` / `vocab_studied` / `quiz_correct` / `quiz_wrong`（payload 可含 `subject`）
- **环境变量**：无必填。
- **合规要点（重要）**：
  - **绝不记录 PII**：不读、不存 `req.ip`；不收集姓名/邮箱/精确 IP/设备 ID。
  - **来源标识不可逆**：仅对引荐来源域名做 `SHA-256` 后截断前 16 位，无法反推个人。
  - **尊重 Do Not Track**：请求头 `dnt:1` 或 body `consent:'denied'` 时直接丢弃，返回 `{ ok:true, discarded:true }`。
  - **退出机制**：前端底部条幅写入 `localStorage.spike_consent = 'granted' | 'denied'`；仅 `granted` 时词表页才发事件（用 `shouldTrack()` 判断，见 `src/components/CookieConsent.tsx`）。
- **持久化（MVP 限制）**：追加写入 `/tmp/spike_analytics.jsonl`。Serverless 冷启动可能清空 `/tmp`，故数据可能不完整。**生产应替换为 Vercel KV / Postgres 等持久存储**，并仅保留聚合结果。

### 8.3 前端页面 / 组件

| 文件 | 说明 |
|---|---|
| `src/pages/StatsPage.tsx` | 公开看板，调用 `GET /api/analytics`，内联 SVG 饼图 + 折线，紫品牌，强调「真实匿名数据」 |
| `src/pages/PrivacyPage.tsx` | 中文隐私政策 `/privacy` |
| `src/components/CookieConsent.tsx` | 底部同意条幅 + 导出 `shouldTrack()` / `setConsent()` helper |

> 路由由编排者接入 `App.tsx`（本代理不编辑 App.tsx / brand.ts / Navbar）。

### 8.4 部署检查清单

1. Vercel 项目环境变量加入 `SPIKE_IMAGE_API_KEY`（或复用 `SPIKE_LLM_API_KEY`）。
2. `vercel dev` 本地验证：`curl localhost:3000/api/image` 与 `curl localhost:3000/api/analytics` 应返回 200。
3. 注意 CogView 生成可能超过默认 10s，如需可在 `vercel.json` 相应函数提升 `maxDuration`。
