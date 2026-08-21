# SpikeNotes · 阿里云 FC + OSS 部署指南

让 **Webify/Gitee Pages/OSS 静态站** 也能跑**真实 Spike AI 后端**（GLM‑4‑Flash / Dify）。
静态站负责前端（知识点、习题、PhET、词汇本），阿里云函数计算 FC 负责 `/api/spike` 这个 API。

> ⚠️ **实名提醒**：阿里云 FC 与 OSS 同样需要**实名认证**（身份证）。若你本人（未成年人）无法完成，请使用家人已实名账户，或等成年后再开。下方步骤假设你已拥有可用的阿里云账号与 AccessKey。

---

## 架构

```
浏览器 ──静态资源──▶ OSS（静态网站托管）或 Webify / Gitee Pages
   │
   └─POST /api/spike─▶ 阿里云 FC 函数（HTTP 触发器公共 URL）
                         ├─ 有 API Key → 直连 LLM（GLM-4-Flash 等）/ Dify
                         └─ 无 Key     → 内联演示模式（不报错）
```

前端通过构建变量 `VITE_SPIKE_API_URL` 指向 FC 函数 URL；未配置时自动回退 `/api/spike`（本地 / Vercel 场景）。

---

## 一、OSS 静态网站托管（前端）

1. **开通 OSS**（对象存储），地域选离你近的（如 `华东1（杭州）` `oss-cn-hangzhou`）。
2. **建 Bucket**：
   - 名称：`spike-notes`（全局唯一，自动小写）
   - 读写权限：**公共读**（否则外部打不开）
   - 冗余类型：默认即可
3. **开静态网站托管**：Bucket → 基础设置 → 静态页面 →
   - 默认首页：`index.html`
   - 默认 404 页：`index.html`（⚠️ SPA 路由回退必须，否则 `/subject/0580` 等深链 404）
4. **上传构建产物**：把本地 `web/dist/` 目录里**所有文件**上传到 Bucket 根（保持 index.html 在根）。
   也可本地用 `ossutil` 或 OSS 控制台直接拖。
5. **访问地址**：
   - 默认：`https://<bucket>.<region>.aliyuncs.com`
   - 如需自定义域名 + HTTPS + 加速：在该 Bucket 绑定域名并配 CDN（可选，招生展示用默认域名也够）。

---

## 二、FC 函数（Spike 后端）

### 方式 A · 控制台（推荐，新手友好）

1. **开通函数计算 FC**（按量付费，有免费额度：个人每月 100 万次调用 + 40 万 CU·秒）。
2. **建服务**：函数计算 → 服务及函数 → 创建服务（如 `spike-service`）。
3. **建函数**：
   - 创建方式：**从零创建**
   - 函数名：`spike`
   - 运行环境：**Node.js 20**（全局 `fetch` 必需，Node 18 也可）
   - 请求处理程序（handler）：`index.handler`  ← 重要，对应代码 `exports.handler`
   - 代码上传：把仓库 `fc/spike/` 目录下的 `index.js` + `package.json` 压缩成 zip 上传（或在线编辑器直接贴 `index.js` 内容）
4. **配 HTTP 触发器**：
   - 触发器类型：**HTTP 触发**
   - 名称：`spike-http`
   - 认证方式：**无需认证（匿名访问）** ← 否则浏览器调用会被拦截
   - 请求方法：GET / POST / OPTIONS
5. **配环境变量**（函数配置 → 环境变量）：
   - `SPIKE_LLM_PROVIDER` = `zhipu`
   - `SPIKE_LLM_API_KEY` = 你的 GLM‑4‑Flash Key（智谱开放平台）
   - （可选）`SPIKE_BACKEND` = `dify` + `SPIKE_DIFY_API_KEY` 走 RAG
6. **拿函数 URL**：触发器列表里的「公网访问地址」，形如：
   ```
   https://<accountId>.<region>.fc.aliyuncs.com/<version>/proxy/spike-service/spike/
   ```
   复制完整地址（含末尾路径），后面注入前端用。

### 方式 B · Serverless Devs（s 工具，可复现）

仓库已附 `fc/s.yaml`（需自行填入 `access` 与 region）。安装 `npm i -g @serverless-devs/s`、配 `s config add` 后：

```bash
cd fc
s deploy        # 一键创建服务+函数+HTTP触发器
```

部署成功后终端会打印函数公网 URL。

---

## 三、前端注入 FC URL 并重新构建

在你**构建静态站**的那一步注入变量（Webify 在「环境变量/构建参数」填，OSS 在本地构建时填）：

```bash
# 本地构建（OSS 上传用）
cd web
VITE_SPIKE_API_URL="https://<accountId>.<region>.fc.aliyuncs.com/<version>/proxy/spike-service/spike/" \
  npm run build
# 把新生成的 dist/ 重新上传到 OSS
```

- Webify：在「环境变量」加 `VITE_SPIKE_API_URL` = 上面的 FC URL，保存后重部署。
- Gitee Pages：本地带变量构建后把 dist 推仓库（Gitee Pages 无构建变量，需本地构建）。

> 不配 `VITE_SPIKE_API_URL` 时，Spike 会命中前端内置 mock（演示模式），页面不报错。

---

## 四、验证

```bash
# 1) 状态探测（应返回 mode）
curl https://<你的FC函数URL>
# 期望：{"ok":true,"mode":"llm","provider":"zhipu","model":"glm-4-flash",...}

# 2) 真实对话
curl -X POST https://<你的FC函数URL> \
  -H "Content-Type: application/json" \
  -d '{"message":"速度的公式是什么？","subject":"Physics"}'
# 期望：{"reply":"...","mode":"llm"}
```

前端打开网站 → Spike 聊天框头部徽章应显示 `LLM · zhipu`（未配 Key 则 `演示模式`）。

---

## 五、费用（个人项目几乎免费）

| 资源 | 免费额度（个人） | 超出后 |
|---|---|---|
| FC 函数计算 | 100 万次/月调用 + 40 万 CU·秒/月 | 按量极低（几分钱~几毛/万次）|
| OSS 存储 | 标准存储按量 | ~0.12 元/GB·月 + 流量 0.5 元/GB |
| CDN（可选）| 新用户赠送流量包 | 按量 |

一个学习/申请展示站每月通常 **几元以内**，远低于 Webify 扶持额度。

---

## 环境变量速查

| 变量 | 说明 | 例 |
|---|---|---|
| `SPIKE_BACKEND` | `llm`（默认）或 `dify` | `llm` |
| `SPIKE_LLM_PROVIDER` | `openai`/`deepseek`/`zhipu`/`moonshot` | `zhipu` |
| `SPIKE_LLM_API_KEY` | LLM Key（直连必填）| `xxxx` |
| `SPIKE_LLM_BASE_URL` | 留空用默认 | — |
| `SPIKE_LLM_MODEL` | 留空用默认 | `glm-4-flash` |
| `SPIKE_DIFY_BASE_URL` | 默认 `https://api.dify.ai` | — |
| `SPIKE_DIFY_API_KEY` | backend=dify 时必填 | `app-xxxx` |

前端只需一个：`VITE_SPIKE_API_URL`（FC 函数公网地址）。
