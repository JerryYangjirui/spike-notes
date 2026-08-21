# SpikeNotes Stage 5 · 斩词（IGCSE 词汇特训）

> 状态：2026-08-20 起草，待用户拍板第 7 节「6 个待拍板项」后启动实施。
> 上游：`knowledge/VOCAB_math_terms.txt`（3005 行）、`knowledge/VOCAB_chem_terms.txt`（3759 行）已生成，`VOCAB_physics_terms.txt` 仍在生成。
> 格式约定：见 `scripts/VOCAB_FORMAT.md`，每条 4 行 = `序号. en / 中文：/ 释义：/ 例句：`。
> 已有前端（仅占位骨架，2026-08-19）：`web/src/pages/VocabPage.tsx`、`web/src/data/vocab.json`（空）、`web/src/data/vocab.ts`、路由 `/vocab`、`Navbar` 已挂「背单词」入口。

---

## 一、定位与卖点

| 卖点 | 怎么落到产品上 |
|---|---|
| **斩词是第二增长极** | 首页 Hero 下方第一张「鲜艳」卡片（橙红渐变 + Spike 拿骨头 SVG）；和"知识图谱"双卡并列 |
| **百词斩式直觉** | 中→英 / 英→中 两种模式，红绿反馈 + 4 选 N 重选 + 词典页弹窗，交互与截图完全对齐 |
| **错词本 + 复习曲线** | localStorage 自动归档，按艾宾浩斯 + 错误频率混合排程 |
| **报告驱动成就感** | 背完一轮渲染成就卡（连击 / 正确率 / 今日学习时长 / 复习到期单词数） |
| **IGCSE 校准** | 词表基于 CAIE 0580/0625/0620 考纲，化学/数学已就绪 |

---

## 二、模式与流程（来自用户截图 1–6）

### 模式 A：中 → 英 4 选 1
1. 顶部状态栏：左 `‹` 返回 / 中「需复习 N / 需新学 N」/ 右 🔀 切换模式
2. 大字中文提示（如「adj. 失望的，沮丧的」）
3. 下方 4 个白色选项卡（单词/词组），含 1 正确答案 + 3 易混淆干扰项
4. 点击：
   - **正确** → 选项卡变绿（`#639922`），0.6s 后向上滑出；底部 morph 弹出**词典页**（单词 / 美音·英音音标 / 词性+中文释义 / 例句+译文 / Tom&Jerry 象形助记 / 「加入生词本」按钮）；下一题
   - **错误** → 选项卡变粉红（`#FBEAF0` 底 + `#E24B4A` X），锁定并淡出；剩余 3 个仍可选，直至选对
5. 选对后才解锁下一题，全程记录：错误次数 / 用时 / 是否曾选错

### 模式 B：英 → 中 4 选 1
- 顶部大字英文单词
- 下方 4 个白色选项卡（中文释义片段）
- 反馈、词典、记录逻辑与模式 A 完全对称

### 词典详情页（点对之后弹窗）
- 单词（24px 粗）
- 音标：美音 `美 🔊` / 英音 `英 🔊`（点击调用 Web Speech API 朗读）
- 英文释义 + 中文译义 + 词性
- 例句（含译文）
- **Tom&Jerry 助记**：SVG 把单词字母融入 Spike/Tom/Jerry 形象（如 `fascinating` 把 `ascina` 拼成 Jerry 形状），无版权风险手绘风
- 收藏 ★ / 加入生词本 / 跳过

---

## 三、复习调度（艾宾浩斯 + 错误加权）

采用类 SM-2 简化版（兼顾 4 选 1 的对错粒度，与传统 0–5 评分兼容）：

```
state = { en, correct, wrong, consecutiveCorrect, nextReviewAt, easeFactor }
```

**调度表（默认）**：

| 阶段 | 触发条件 | 间隔 |
|---|---|---|
| 第 1 次复习 | 首次选对 | 立即 |
| 第 2 次复习 | 第 2 次连对 | 10 分钟 |
| 第 3 次复习 | 第 3 次连对 | 1 天 |
| 第 4 次复习 | 第 4 次连对 | 3 天 |
| 第 5 次复习 | 第 5 次连对 | 7 天 |
| 第 6 次复习 | 第 6 次连对 | 14 天 |
| 第 7+ 次复习 | 每次连对 | 30 天 |

**错误加权**：选错 1 次 → easeFactor -= 0.15，下一次复习间隔 ×0.7；连错 3 次 → 重置回「第 2 次复习」。

**每日批次**（首页「我的计划」配置 N）：
- 新学 N 个词（按学科 chip 切换；优先级：错词本 > 收藏 > 新词）
- 复习 `due()` 列表（按 `nextReviewAt` 升序）

---

## 四、数据存储与同步

| 数据 | 位置 | 说明 |
|---|---|---|
| 词表 | `web/src/data/vocab.json`（构建时打包） | 数学 / 物理 / 化学静态 JSON |
| 单词状态、错词本、计划 | `localStorage.spike_notes_vocab`（**用户浏览器本地**） | JSON 序列化，每词 ≈400B（en+cn+def+example+调度元数据），5000 词 ≈ **2MB**，**远低于浏览器 5MB 上限** |
| 今日学习会话进度 | `sessionStorage` | 关闭页面前不丢失 |

**关键澄清**：localStorage 是浏览器自带的 Web Storage，数据**只存在用户自己的电脑/浏览器里**（浏览器 profile 目录的存储文件），**不是存在开发者服务器**。你（开发者）看不到具体某个用户存了什么——纯客户端、隐私友好、跨设备不同步。类比：用户浏览器里的私人小笔记本，只有他自己能看、能清空。

**暂不引入账号 / 云同步**（与 Stage 4 Spike AI 保持一致；后续可挂 Supabase）。升级 `localStorage` 容量异常时降级到「仅展示错词本 + 导出 JSON」。

---

## 五、UI 入口与导航

### 1. 主页新增「斩词」卡片（最醒目位置）

| 卡片 | 视觉 | 文案 |
|---|---|---|
| 🔴 **斩词（IGCSE 词汇）** | 橙红渐变背景 + Spike 拿骨头 SVG + `NEW` 标 | 「3 分钟斩 5 词——百词斩式错题复习 + 艾宾浩斯曲线」 |
| 🟣 **知识图谱（现有）** | 紫色渐变 + 节点示意 | 「按 KP 顺序系统学」 |
| ⚪ **实验 + AI** | 中性灰 | 「PhET 仿真 + Spike 答疑」 |

### 2. 顶部导航 `Navbar`
- 在「练习题」「知识图谱」前插入 **「斩词 / /vocab」**，强调为一级入口

### 3. 三级页面结构

```
/vocab（学科选择 + 学习计划）
  ├─ 卡片：今日待办（新学 N + 复习 M）
  ├─ 卡片：单词本（掌握 / 学习中 / 错词本 三个 Tab）
  ├─ 卡片：学习报告（30 天图表）
  └─ 卡片：每日计划设置（滑块 5–100）

/vocab/learn?subject=math&mode=cn2en&batch=20  （答题主界面）
/vocab/dictation/:en                    （词典详情 - 路由独立便于分享）
/vocab/book                              （完整单词本）
/vocab/report                            （完整报告，含图表）
```

---

## 六、文件落位（待启动后）

| 路径 | 操作 | 备注 |
|---|---|---|
| `web/src/data/vocab.json` | 由 `vocab_txt_to_json.py` 生成 | 输入：3 个 VOCAB_*_terms.txt |
| `web/src/data/vocab.ts` | 扩字段 | 新增 `phonetic_us / phonetic_uk / mnemonic / audioText`（本期不要求专家补，先做空字段占位） |
| `web/src/pages/VocabPage.tsx` | 重写 | 主页（学科/计划/单词本/报告入口） |
| `web/src/pages/VocabLearn.tsx` | 新建 | 答题主界面（中→英 / 英→中） |
| `web/src/pages/VocabDictation.tsx` | 新建 | 词典详情页 |
| `web/src/pages/VocabBook.tsx` | 新建 | 单词本（Tab：掌握/学习中/错词本） |
| `web/src/pages/VocabReport.tsx` | 新建 | 学习报告（含 recharts 30 天曲线） |
| `web/src/lib/vocabScheduler.ts` | 新建 | SM-2 简化版调度 |
| `web/src/lib/vocabStorage.ts` | 新建 | localStorage 读写 + 容量检查 |
| `web/src/lib/vocabDistractor.ts` | 新建 | 4 选 1 干扰项生成器 |
| `web/src/components/SpikeMnemonic.tsx` | 新建 | Tom&Jerry 助记渲染（先用占位 SVG） |
| `web/src/components/HomeHero.tsx` | 改 | 「斩词」卡片插入第一屏 |

---

## 七、6 个决策点（用户决）— 2026-08-20 已拍板 4 项

| # | 决策点 | 用户拍板 | 影响 |
|---|---|---|---|
| 1 | **存储后端** | ✅ localStorage（无账号） | 与 Stage 4 一致，无需账号体系；5000 词 ≈ 2MB，**远低于 5MB 上限** |
| 2 | **音标 / 释义来源** | ✅ Free Dictionary API（https://api.dictionaryapi.dev/api/v2/entries/en/<word>） | 实时拉音标+释义+例句+音频；CAIE 专有词 fallback 到本地 def |
| 3 | **Tom&Jerry 助记形式** | ✅ zhipu CogView-3（复用 SPIKE_LLM_API_KEY） | 每词生成 1 张 Tom&Jerry 主题插画；走 api/image.ts 后端代理；¥0.25/张，按需生成 |
| 4 | **主页入口色** | ✅ 橙红渐变（区别于紫主色） | mockup 已示范，NAV_ITEMS 加 "斩词" chip |
| 5 | **4 选 1 干扰项来源** | 默认推进：同学科 + 同词性 + 字形相似（如 `polish` ↔ `polish`/`penguin`），无候选时随机同科词 | 实现于 `vocabDistractor.ts` |
| 6 | **单词本上限** | 默认推进：不封顶（实测 < 2MB，localStorage 完全够用） | localStorage 容量异常时降级到「仅展示错词本 + 导出 JSON」 |

---

## 七补、zhipu CogView-3 集成要点（基于决策 3）

- **接口**：新增 `api/image.ts`（Vercel Serverless Function），
  POST `{ word: string, style?: string }` → 调 `https://open.bigmodel.cn/api/paas/v4/images/generations`
  （复用已配置的 `SPIKE_LLM_API_KEY`；model=`cogview-3`；
  prompt=「Tom and Jerry cartoon illustration for memorising the English word "<word>", kid-friendly, no text overlay」；
  size=`1024x1024`, n=1；response_format=`url`）
- **CORS / 鉴权**：浏览器无法直连 zhipu（无 CORS），统一走服务端代理
- **缓存**：本地 IndexedDB `spike_notes_mnemonic` 表，
  命中直接返回 base64；key=`word.toLowerCase()`
- **预热**：默认**不预热全量**；改为「按需生成」——用户背到某词时才请求该词助记图，生成一次后永久存 IndexedDB 复用。可选「核心 50 词预热」（¥12.5）作为首屏兜底
- **降级**：API key 缺失 / 限速 / 网络失败 / 模型拒生（content filter）→ 退回手绘 Spike SVG 占位（mockup 已示范）
- **成本**（官方定价，2026-08-20 核实）：CogView-3 **¥0.25/张**（cogview-3-plus ¥0.5/张）。
  - 按量：用户背 100 词 ≈ ¥25；背 300 词 ≈ ¥75；全量 ~2000 词 ≈ ¥500
  - 对比：Spike AI 聊天走 glm-4-flash **免费**（¥0/百万 tokens），不花钱
- **授权风险**：CogView-3 输出商用 OK（智谱政策），Tom & Jerry 主题仅教学用途

---

## 七补、合规匿名使用数据统计（基于用户 2026-08-20 诉求：用于大学申请展示 project impact）

> 用户是高中生，做站核心动机之一是**大学申请**。需要在合规前提下记录真实用户数据，作为申请素材。

### 合规边界（必须先确认）
- **数据最小化**：只记录**匿名聚合事件**，绝不收集 PII（姓名 / 邮箱 / 精确 IP / 设备 ID / 手机号）。
- **未成年人保护**：若网站主要用户为未成年人，最安全做法是**完全不收集可识别信息**，纯匿名聚合（COPPA / 中国儿童个人信息保护规定）。
- **透明告知**：必须有 `/privacy` 隐私政策页 + 首页底部 cookie/analytics 同意条（"我们仅记录匿名使用统计以改善服务"）。
- **可验证**：用于申请的数据必须真实、可审计；**不可编造**（招生官可能要求验证来源）。

### 技术方案
- **新增 `api/analytics.ts`**（Vercel Function）：接收匿名事件
  `{ type: 'pageview'|'vocab_learn'|'vocab_correct'|'vocab_wrong'|'ai_chat'|'experiment_open', subject?, ts, referrerHash }`
  - `referrerHash`：对 `document.referrer` 做 SHA-256 截断，仅用于粗略来源聚合，**不可逆**。
  - 不写 `req.ip`（或只取整段 /24 后丢弃），不种跨站追踪 Cookie。
- **存储**：优先 Vercel KV（Redis，免费额度够小站）；或大站点用 Vercel Postgres。
  聚合指标：PV / UV（按日去重，用 HyperLogLog 或简单日期桶）、功能使用次数、累计背词数、学科分布、月度活跃。
- **前端埋点**：在 `Navbar`、`VocabLearn`、`SpikeChat`、`LabSection` 关键交互发匿名事件（不含身份）。
- **公开数据看板 `/stats`**：展示聚合指标（总背词数 / 累计访问 / 学科分布饼图 / 30 天趋势）——**本身就是申请素材，数据真实可验证**。
- **隐私组件**：`/privacy` 页 + 首页 cookie 同意条（仅记录必要匿名统计，可一键拒绝）。

### 风险与提醒
- 不要用 Google Analytics（需同意且偏重）；自建匿名事件更轻、更可控、更合规。
- 不要在 `/stats` 暴露任何个体数据（只展示聚合）。
- 申请时截图 `/stats` 看板 + 网站本身，比任何自述都强。

---

## 七补、Free Dictionary API 集成要点（基于决策 2）

- **客户端直连**：浏览器 `fetch('https://api.dictionaryapi.dev/api/v2/entries/en/<word>')`，
  支持 CORS（已验证），无 key 限速 1000 req/min/IP
- **响应归一**：抽取 `phonetic`、`phonetics[].text`、`phonetics[].audio`（mp3）、`meanings[].definitions[].definition`、`meanings[].definitions[].example`
- **Fallback**：404（查询不到的词如 `electrolyte` 别名等）→ 用本地 vocab.json 的 `def` + `example`；音标留空
- **缓存**：sessionStorage `<en>` → 归一对象，过期 1 小时

---

## 八、阶段拆分

| 阶段 | 内容 | 验收 | 估时 |
|---|---|---|---|
| **5.1 数据落库** | 跑 `vocab_txt_to_json.py` 生成 vocab.json + 校验词数 | `vocab.math.length > 500` 等 | 30 min |
| **5.2 调度核心** | `vocabScheduler.ts` + `vocabStorage.ts` + 单元自测 | 模拟 30 天复习路径输出正确 | 1 h |
| **5.3 答题 UI** | `VocabLearn.tsx` 中→英 + 英→中 + 词典页弹窗 | 整轮 20 词无报错，错词入 localStorage | 3 h |
| **5.4 单词本 + 报告** | `VocabBook.tsx` + `VocabReport.tsx` | 错误次数 / 复习曲线正确 | 2 h |
| **5.5 主页入口** | 斩词卡片 + Navbar 高亮 + Spike 助记占位 | 首页转化视觉明显 | 1 h |
| **5.6 联调 + 截图** | 完整跑通流程，录 1 分钟 demo 视频 + 4 张截图 | preview 站 200 OK | 1 h |
| **5.7 合规匿名统计 + /stats 看板 + /privacy 页** | `api/analytics.ts` + 前端埋点 + 公开聚合看板 + 隐私政策 + cookie 同意条 | 看板数据真实、无 PII、可申请用 | 2 h |

合计 ≈ 10.5 h（含专家并行翻译错词本 / 助记占位 SVG / 埋点）。

---

## 九、风险与备选

| 风险 | 触发 | 备选 |
|---|---|---|
| physics 词条专家卡死 | 24h 无新文件 | 自动用 math/chem 草稿结构 + LLM 兜底 200 条应急 |
| localStorage 容量 | 单用户词数 > 8000 | 改为分学科存储 + 导出/导入 JSON |
| 4 选 1 易蒙对 | 干扰项生成失败 | fallback 随机同学科词 |
| Tom&Jerry 助记被警告 | 商业化上线 | 替换为 Spike 原创形象（已预留接口） |

---

## 十、交付物

- 静态 `/vocab/*` 全流程（preview 站可访问）
- 1 分钟演示视频（用户浏览器录屏→我剪）
- 4 张关键截图：主页入口 / 中→英答题 / 词典详情（含助记）/ 单词本
- 错词本导出 JSON 示例

