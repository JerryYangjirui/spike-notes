# SpikeNotes / 尖峰笔记 — Stage 3 静态官网 · 系统架构设计 + 任务分解

> 作者：高见远 (Gao)，架构师 ｜ 日期：2026-08-17
> 输入：PRD `PRD_stage3_simple.md` + `data/all_knowledge.json`（76 知识点，3 科目）+ 主理人裁决
> 范围：架构设计 + 可落地任务分解（不含业务代码实现）

---

## 1. 实现方案 + 框架选型

### 1.1 技术栈（已定，确认）
- **构建**：Vite 5 + React 18 + TypeScript 5
- **组件库**：MUI 5（`@mui/material` + `@mui/icons-material`）
- **样式**：Tailwind CSS 3（仅布局/响应式工具类）
- **路由**：`react-router-dom` 6
- **状态**：**不引入 Redux**；仅组件本地 `useState` + React Router。品牌/视觉常量用纯 TS 模块导出（无 Context 必要；多语言 P2 再议）。

### 1.2 关键技术决策与理由

**(A) JSON 加载方式 → 静态 `import`，不 `fetch`**
- 理由：纯静态站点无后端；`import` 在编译期把数据打进 bundle，页面同步渲染、无 loading 态、无 CORS/部署路径问题；数据量极小（约 100–200KB），首屏影响可忽略。
- 做法：将 PM 源 `data/all_knowledge.json` 同步一份到 `src/data/all_knowledge.json`，用 `import data from './data/all_knowledge.json'` + `src/types/knowledge.ts` 做类型断言。
- 取舍：若未来数据频繁更新再改 `fetch(public/...)`；本期不采。

**(B) MUI + Tailwind 共存 → 关闭 Tailwind preflight**
- 理由：Tailwind preflight 会重置 margin/heading/button 等基础样式，与 MUI 的 CSS-in-JS 冲突导致组件样式异常。
- 做法：`tailwind.config.js` 设 `corePlugins: { preflight: false }`；Tailwind 仅用于布局工具类（`flex`/`grid`/`spacing`/`md:` 断点），组件视觉由 MUI `sx` + Theme 负责。

**(C) 路由 → `BrowserRouter`（需 SPA fallback）**
- 路径：`/`(首页)、`/courses`(课程体系)、`/subject/:syllabus`(科目详情，`syllabus` ∈ 0580/0625/0620)、`/blog`、`/blog/:slug`、`/testimonials`、`/help`、`*`(404)。
- 说明：`BrowserRouter` 给干净 URL；静态托管（Vercel/Netlify/Nginx）需配置 SPA fallback（所有路径回退 `index.html`）。若部署到 GitHub Pages 等无 fallback 环境 → 改 `HashRouter`（零配置，URL 带 `#`）。架构层默认 `BrowserRouter`，部署层按需切换（见 §8 待明确①）。

**(D) 实验嵌入 → iframe 直嵌 + 懒加载 + 失败回退**（主理人裁决 1）
- 直嵌 PhET/GeoGebra/Ptable；3Dmol 无稳定在线 id → 占位外链。
- **懒加载**：`useInViewport`（IntersectionObserver），进入视口才挂载 `<iframe>`。
- **失败回退**：`iframe` `onError` 或超时（8s）未 `onLoad` → 渲染「实验卡片 + 外链按钮（`fallbackUrl`）」。
- **映射配置**：`src/config/embedMap.ts` 提供 `resolveEmbeds(rawField)` 解析 `lab`/`viz`（按 `「」` 分隔）→ `EmbedDescriptor[]`；PhET 用确定性 slug 拼 URL，GeoGebra/3Dmol 默认占位外链，预留 `EMBED_OVERRIDES` 人工补全真实 materialId/PDB。

**(E) cn_ref → 切换开关永不禁用**（裁决 3）；**Core/Extended → 统一平铺**（裁决 4，渲染所有知识点，忽略名称中 `(Extended)` 标记）。

### 1.3 架构模式
**组件化 + 配置驱动渲染**。科目页 = 数据驱动的列表渲染；`KnowledgeCard` 为全站复用核心组件；预留入口用统一 `DisabledCard` + `config/nav.ts` 声明式渲染（禁用态不写散落逻辑，避免重复代码）。

---

## 2. 文件列表（完整目录树）

```
spikenotes_stage3_static/
├── index.html                       # 挂载点 + <base> + 字体/preconnect
├── package.json                     # 依赖（见 §6）
├── tsconfig.json                    # TS 配置（含 resolveJsonModule）
├── tsconfig.node.json               # Vite 配置文件用
├── vite.config.ts                   # @vitejs/plugin-react
├── tailwind.config.js               # preflight:false + 主题色扩展
├── postcss.config.js                # tailwind + autoprefixer
├── .eslintrc.cjs                    # 可选，轻量
├── public/
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── main.tsx                     # 入口：BrowserRouter + ThemeProvider + CssBaseline
│   ├── App.tsx                      # <Routes> 路由装配（见 §4.1）
│   ├── vite-env.d.ts
│   ├── theme/
│   │   ├── theme.ts                 # MUI 主题：紫主色 #6D58FF + 米白底 + 学科色 map
│   │   └── brand.ts                 # 品牌常量：色彩 token、导航项、Spike 资源引用、CTA 文案
│   ├── types/
│   │   ├── knowledge.ts             # Subject/Topic/KnowledgePoint/KnowledgeData
│   │   └── embed.ts                 # EmbedDescriptor / EmbedProvider
│   ├── data/
│   │   ├── all_knowledge.json       # 数据副本（同步自 PM 源）
│   │   └── knowledge.ts             # 类型化导入 + 辅助函数（getSubjectBySyllabus 等）
│   ├── config/
│   │   ├── embedMap.ts              # lab/viz → EmbedDescriptor：phetUrl() + resolveEmbeds() + EMBED_OVERRIDES
│   │   └── nav.ts                   # 课程体系/科目页的激活与禁用(预留)入口声明
│   ├── hooks/
│   │   └── useInViewport.ts         # IntersectionObserver 懒加载 hook
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx           # 顶栏：Spike logo + 导航 + 紫色胶囊「开始学习」
│   │   │   ├── Footer.tsx           # 页脚：品牌 + 导航 + 预留体系入口
│   │   │   └── Layout.tsx           # Navbar + <Outlet/> + Footer 包裹
│   │   ├── common/
│   │   │   ├── SpikeAvatar.tsx      # Spike 斗牛梗占位 SVG（自绘）
│   │   │   ├── SpikeBubble.tsx      # 漫画气泡（spike_prompt / story，tone 区分）
│   │   │   ├── PillButton.tsx       # 紫色胶囊 CTA（封装 MUI Button）
│   │   │   ├── DisabledCard.tsx     # 灰卡「即将上线」（预留入口复用）
│   │   │   └── SectionHeading.tsx   # 区块标题（统一风格）
│   │   ├── knowledge/               # ★核心复用区
│   │   │   ├── KnowledgeCard.tsx    # 知识点卡片（全站核心组件）
│   │   │   ├── CnRefToggle.tsx      # 国际定义 ⇄ 国内对照 分段开关（永不禁用）
│   │   │   ├── TopicAnchorNav.tsx   # topic 锚点：桌面左栏 / 移动顶部 tab
│   │   │   ├── LabSection.tsx       # 「动手实验室」：渲染 lab 字段 embeds
│   │   │   ├── VizSection.tsx       # 「可视化」：渲染 viz 字段 embeds
│   │   │   └── EmbedFrame.tsx       # 懒加载 iframe + 失败回退卡片 + 外链按钮
│   │   └── home/                    # 首页区块组件
│   │       ├── Hero.tsx
│   │       ├── FeatureTriple.tsx    # 服务特色三栏
│   │       ├── BadgeRow.tsx         # 5 圆点徽章
│   │       ├── CourseCards.tsx      # 精选课程三科卡
│   │       ├── WhyUs.tsx            # 选择我们 4 条
│   │       ├── LatestBlog.tsx       # 最新博客 3 条
│   │       └── TestimonialStrip.tsx # 客户反馈条
│   ├── pages/
│   │   ├── HomePage.tsx             # P0
│   │   ├── CoursesPage.tsx          # P0 课程体系 + 预留 A-level/IBDP/AP
│   │   ├── SubjectPage.tsx          # P0 科目详情（核心）+ 锚点
│   │   ├── BlogListPage.tsx         # P1 博客列表
│   │   ├── BlogPostPage.tsx         # P1 博客详情
│   │   ├── TestimonialsPage.tsx     # P1 反馈页
│   │   ├── HelpPage.tsx             # P1 FAQ + 静态联系表单
│   │   └── NotFoundPage.tsx         # 404
│   ├── content/
│   │   ├── blog.ts                  # 占位博客（Spike 人设）
│   │   └── testimonials.ts          # 占位反馈（Spike 漫画评语）
│   └── assets/
│       ├── spike.svg                # 自绘 Spike 占位（斗牛梗简笔）
│       └── tomjerry-deco.svg        # Tom&Jerry 几何装饰占位
```

---

## 3. 数据结构和接口

### 3.1 知识点数据模型（`src/types/knowledge.ts`）

```ts
export interface KnowledgePoint {
  id: string;          // 如 "1.1"
  name: string;        // 中文知识点名
  en_term: string;     // 英文术语（小字）
  def_intl: string;    // 国际定义
  cn_ref: string;      // 国内对照（人教版章节）— 全部 76 条齐全（裁决 3）
  exam: string;        // 考点
  viz: string;         // 可视化标注（GeoGebra/3Dmol/「无」）
  lab: string;         // 实验标注（PhET/「无」）
  pitfall: string;     // 易错点
  spike_prompt: string;// Spike 提问
  story: string;       // Tom&Jerry 趣味叙事
}

export interface Topic {
  id: string;          // 如 "1"
  name: string;        // 如 "States of matter"
  knowledge_points: KnowledgePoint[];
}

export type SubjectName = 'Chemistry' | 'Mathematics' | 'Physics';

export interface Subject {
  subject: SubjectName;
  syllabus: string;    // '0620' | '0580' | '0625'（同时作为路由参数）
  exam_board: string;  // 'CAIE'
  meta: {
    考纲: string;
    角色: string;
    用法: string;
    国内对照基准: string;
  };
  topics: Topic[];
}

export interface KnowledgeData {
  exam_board: string;
  subjects: Subject[];
}
```

**辅助函数（`src/data/knowledge.ts`）**：`getSubjectBySyllabus(s: string): Subject | undefined`、`getAllSubjects(): Subject[]`、`getSubjectColor(syllabus): string`（取自 theme）。

### 3.2 实验嵌入模型（`src/types/embed.ts`）

```ts
export type EmbedProvider = 'phet' | 'geogebra' | '3dmol' | 'ptable' | 'external';

export interface EmbedDescriptor {
  key: string;          // 稳定 key，如 'phet:states-of-matter'
  provider: EmbedProvider;
  title: string;        // 显示名（「」内原文，如 "States of Matter"）
  url?: string;         // iframe src（phet/ptable/external）
  materialId?: string;  // geogebra material id（经 EMBED_OVERRIDES 补全）
  fallbackUrl: string;  // 加载失败/占位时外链
  status: 'mapped' | 'placeholder';
}
```

**映射配置机制（`src/config/embedMap.ts`，仅设计机制，不填 76 条数据）**：

```ts
// PhET 确定性 slug：去括号/标点 → kebab-case
const phetUrl = (name: string) =>
  `https://phet.colorado.edu/sims/html/${kebab(name)}/latest/${kebab(name)}_all.html?locale=zh_CN`;

// 人工补全（GeoGebra materialId / 3Dmol 数据）预留
export const EMBED_OVERRIDES: Record<string, Partial<EmbedDescriptor>> = {};

// 解析 "PhET「A」「B」" / "GeoGebra「X」嵌入" / "3Dmol「Y」" / "无"
export function resolveEmbeds(raw: string): EmbedDescriptor[] { /* ... */ }
```

- `「无」`/`「无（概念为主）」`/空 → 返回 `[]`（卡片静默隐藏该区）。
- 多 sim 同字段（如 `PhET「States of Matter」「Diffusion」`）→ 返回多个 descriptor，逐张渲染。
- GeoGebra/3Dmol 无稳定 id → `status:'placeholder'`，`fallbackUrl` 指向搜索/官网外链。

### 3.3 核心组件 Props 约定

| 组件 | Props |
|------|-------|
| `KnowledgeCard` | `{ kp: KnowledgePoint; subjectColor: string }` |
| `CnRefToggle` | `{ defIntl: string; cnRef: string }`（内部 `mode: 'intl'|'cn'`） |
| `LabSection` | `{ lab: string }`（内部 `resolveEmbeds(lab)`） |
| `VizSection` | `{ viz: string }`（内部 `resolveEmbeds(viz)`） |
| `EmbedFrame` | `{ embed: EmbedDescriptor }`（内部 `inView/loaded/errored`） |
| `TopicAnchorNav` | `{ topics: Topic[]; activeId: string }` |
| `DisabledCard` | `{ title: string; badge?: string; hint?: string }` |
| `PillButton` | `extends MUI ButtonProps`（统一胶囊样式） |
| `SpikeBubble` | `{ text: string; tone?: 'prompt'|'story' }` |
| `Navbar`/`Footer`/`Layout` | 标准，读 `brand.ts`/`nav.ts` |

---

## 4. 程序调用流程（Mermaid）

### 4.1 路由 → 页面 → 组件 渲染流程

```mermaid
flowchart TD
  A[main.tsx: BrowserRouter + ThemeProvider + CssBaseline] --> B[App.tsx: Routes]
  B --> R1["/ HomePage"]
  B --> R2["/courses CoursesPage"]
  B --> R3["/subject/:syllabus SubjectPage"]
  B --> R4["/blog + /blog/:slug"]
  B --> R5["/testimonials"]
  B --> R6["/help"]
  B --> R7["* NotFoundPage"]
  R1 & R2 & R3 & R4 & R5 & R6 --> L[Layout: Navbar + Outlet + Footer]
  R3 --> SP["SubjectPage: getSubjectBySyllabus(syllabus)"]
  SP --> TAN[TopicAnchorNav]
  SP --> KC["KnowledgeCard ×N (按 topics 平铺)"]
  KC --> CRT[CnRefToggle]
  KC --> LS[LabSection → EmbedFrame]
  KC --> VS[VizSection → EmbedFrame]
  KC --> SB["SpikeBubble ×2 (prompt/story)"]
```

### 4.2 知识点卡片内「国内对照切换」交互时序

```mermaid
sequenceDiagram
  participant U as 用户
  participant KC as KnowledgeCard
  participant T as CnRefToggle
  U->>KC: 浏览卡片（默认 国际定义 def_intl）
  KC->>T: render(defIntl, cnRef)
  U->>T: 点击「国内对照」分段开关
  T->>T: setMode('cn')
  T->>KC: 切换显示 cn_ref + 人教版章节
  Note over T: 切换动效（淡入/滑入）
  U->>T: 切回「国际定义」
  T->>T: setMode('intl')
  T->>KC: 恢复显示 def_intl
```

### 4.3 实验 iframe 懒加载 + 失败回退时序

```mermaid
sequenceDiagram
  participant OB as useInViewport
  participant SEC as Lab/VizSection
  participant EF as EmbedFrame
  participant IF as iframe(phet/geogebra)
  SEC->>SEC: resolveEmbeds(lab/viz) → descriptors[]
  SEC->>EF: 逐张渲染 EmbedFrame（默认不挂 iframe）
  OB->>EF: IntersectionObserver 进入视口
  EF->>EF: inView=true，启动超时计时(8s)
  EF->>IF: 挂载 iframe src=embed.url
  IF-->>EF: onLoad 成功
  EF->>EF: loaded=true，清除超时
  Note over EF: 展示可交互仿真
  alt 加载失败 / 超时未 onLoad
    IF-->>EF: onError 或 超时触发
    EF->>EF: errored=true
    EF->>EF: 渲染回退卡片 + 外链按钮(embed.fallbackUrl)
  end
```

---

## 5. 任务列表（有序 · 含依赖 · 按实现顺序）

> 说明：以下为给工程师批量写代码的细化清单（覆盖 P0/P1 与全部源文件），按依赖顺序排列。任务内文件已在 §2 列出。

### T01 · 项目脚手架与构建配置  ⭐P0
- **文件**：`package.json`、`vite.config.ts`、`tsconfig.json`、`tsconfig.node.json`、`tailwind.config.js`、`postcss.config.js`、`index.html`、`src/main.tsx`、`src/vite-env.d.ts`、`src/App.tsx`（占位路由）、`src/theme/theme.ts`、`src/theme/brand.ts`
- **依赖**：无
- **产出**：可 `npm i && npm run dev` 起空白页；MUI 主题（紫 #6D58FF + 米白底）生效；Tailwind preflight 关闭；`brand.ts` 导出色彩 token 与导航常量。

### T02 · 类型定义与数据层  ⭐P0
- **文件**：`src/types/knowledge.ts`、`src/types/embed.ts`、`src/data/all_knowledge.json`（同步副本）、`src/data/knowledge.ts`
- **依赖**：T01
- **产出**：`KnowledgeData` 等接口；`getSubjectBySyllabus`/`getAllSubjects` 可用；`resolveJsonModule` 开启。

### T03 · 实验嵌入映射配置 + 懒加载 hook  ⭐P0
- **文件**：`src/config/embedMap.ts`、`src/config/nav.ts`、`src/hooks/useInViewport.ts`
- **依赖**：T02
- **产出**：`phetUrl()` + `resolveEmbeds()` 正确解析 PhET slug；`EMBED_OVERRIDES` 空表就位；`nav.ts` 声明 IGCSE 激活 + A-level/IBDP/AP 与 CS/生物 禁用入口；`useInViewport` 返回 `inView`。

### T04 · 通用组件与品牌视觉  ⭐P0
- **文件**：`src/components/common/SpikeAvatar.tsx`、`SpikeBubble.tsx`、`PillButton.tsx`、`DisabledCard.tsx`、`SectionHeading.tsx`、`src/assets/spike.svg`、`src/assets/tomjerry-deco.svg`
- **依赖**：T01
- **产出**：自绘 Spike SVG 占位；`PillButton` 紫色胶囊；`SpikeBubble` 漫画气泡（prompt/story 双 tone）；`DisabledCard` 灰卡「即将上线」。

### T05 · 布局组件（Navbar / Footer / Layout）  ⭐P0
- **文件**：`src/components/layout/Navbar.tsx`、`Footer.tsx`、`Layout.tsx`
- **依赖**：T01、T04
- **产出**：顶栏含 Spike logo + 导航 + 胶囊 CTA；Layout 包裹 `Outlet`；响应式（移动端折叠菜单）。

### T06 · 知识点卡片核心组件（对照切换 + 实验挂载 + 可视化）  ⭐P0
- **文件**：`src/components/knowledge/KnowledgeCard.tsx`、`CnRefToggle.tsx`、`TopicAnchorNav.tsx`、`LabSection.tsx`、`VizSection.tsx`、`EmbedFrame.tsx`
- **依赖**：T02、T03、T04
- **产出**：`KnowledgeCard` 复用全部字段；`CnRefToggle` 永不禁用、国际⇄国内切换；`EmbedFrame` 懒加载 + 8s 超时/失败回退外链；`LabSection`/`VizSection` 经 `resolveEmbeds` 渲染；`TopicAnchorNav` 桌面侧栏/移动 tab。

### T07 · 首页  ⭐P0
- **文件**：`src/pages/HomePage.tsx`、`src/components/home/Hero.tsx`、`FeatureTriple.tsx`、`BadgeRow.tsx`、`CourseCards.tsx`、`WhyUs.tsx`、`LatestBlog.tsx`、`TestimonialStrip.tsx`、`src/content/blog.ts`、`src/content/testimonials.ts`
- **依赖**：T05、T06
- **产出**：Hero(双 CTA) → 三栏特色 → 5 徽章 → 三科卡(进科目页) → 选择我们 4 条 → 最新博客 3 → 反馈条；全站 Spike 视觉贯穿；占位文案由 `content/` 提供。

### T08 · 课程体系页 + 预留禁用入口  ⭐P0
- **文件**：`src/pages/CoursesPage.tsx`
- **依赖**：T05、T04、T02
- **产出**：IGCSE 大卡(激活，显示三科数量) → 科目列表；A-level/IBDP/AP 灰卡禁用(hover「即将上线」)；CS/生物 在科目列表灰卡禁用；Spike 引导语。

### T09 · 科目详情页（核心页）+ 锚点导航  ⭐P0
- **文件**：`src/pages/SubjectPage.tsx`
- **依赖**：T05、T06、T02
- **产出**：按 `syllabus` 取科目；`TopicAnchorNav` 跳转；平铺知识点卡片（Core/Extended 不区分）；科目标识 + 学科色；Spike 旁白。

### T10 · P1 内容页（博客/反馈/客服/404）  ⭐P1
- **文件**：`src/pages/BlogListPage.tsx`、`BlogPostPage.tsx`、`TestimonialsPage.tsx`、`HelpPage.tsx`、`NotFoundPage.tsx`
- **依赖**：T05、T07(content)、T04
- **产出**：博客列表+详情(占位文案，`/blog/:slug`)；反馈网格(Spike 漫画评语)；客服页 FAQ + 静态联系表单(提交仅前端提示)；404 页。

### T11 · 路由装配 + 全局联调 + 响应式/可达性收尾  ⭐P0
- **文件**：`src/App.tsx`（最终路由）、`vercel.json` 或 `_redirects`（SPA fallback 说明）、`README` 可选
- **依赖**：T07、T08、T09、T10
- **产出**：全部路由接通；移动端单列自适应核验；懒加载与回退联调；构建 `npm run build` 通过。

---

## 6. 依赖包列表（`package.json`）

**dependencies**
```
react ^18.3.1
react-dom ^18.3.1
react-router-dom ^6.26.0
@mui/material ^5.16.0
@mui/icons-material ^5.16.0
@emotion/react ^11.13.0
@emotion/styled ^11.13.0
```
**devDependencies**
```
vite ^5.4.0
@vitejs/plugin-react ^4.3.0
typescript ^5.5.0
@types/react ^18.3.0
@types/react-dom ^18.3.0
tailwindcss ^3.4.0
postcss ^8.4.0
autoprefixer ^10.4.0
```
> 无需 PhET/GeoGebra SDK（纯 iframe）；无需状态管理库；JSON 由 Vite 原生 import。

---

## 7. 共享知识（跨文件约定）

- **色彩 token**：主色紫 `#6D58FF`（`primary.main`）；主色深 `#4F3FD6`（hover）；主色浅 `#ECE9FF`（tint 背景）；米白底 `#FBF8F4`（default/paper 背景）；正文 `#1F1A2E`；易错点警示红 `#E23B3B`。**学科色**（按 `syllabus`）：数学 0580 `#6D58FF`、物理 0625 `#2D9CDB`、化学 0620 `#EB5757`。全部在 `theme.ts` 的 `subjectColor` map 与 `brand.ts` 定义。
- **Spike / Tom&Jerry 视觉**：版权风险已知，**全部自绘 SVG 占位**（`src/assets/spike.svg` 斗牛梗简笔 + `tomjerry-deco.svg` 几何装饰），不引入华纳原版素材；后续可替换为授权插画。`SpikeBubble` 用漫画气泡样式（圆角描边 + 小尾巴）。所有 CTA 统一 `PillButton`（紫色胶囊 `borderRadius: 999`）。
- **embed URL 映射约定**（集中于 `src/config/embedMap.ts`）：
  - PhET：`https://phet.colorado.edu/sims/html/<slug>/latest/<slug>_all.html?locale=zh_CN`（slug = kebab-case 仿真名）
  - Ptable：`https://ptable.com/`（viz「周期表交互」）
  - GeoGebra 占位外链：`https://www.geogebra.org/search?q=<title>`（真实嵌入需补 `materialId` 到 `EMBED_OVERRIDES`）
  - 3Dmol 占位外链：`https://www.google.com/search?q=<title>+3d+model`（无稳定在线 id，先占位）
  - 所有 `placeholder` 状态渲染回退卡片 + 外链按钮。
- **组件命名规范**：页面 `XxxPage.tsx`（放 `pages/`）；复用组件 `XxxYyy.tsx`（按 `layout/common/knowledge/home` 分组）；props 类型就近或放 `types/`；常量/配置放 `config/` 与 `theme/`；样式走 MUI `sx` + Tailwind 布局工具类。
- **文案语言**：界面中文简体；知识点字段原样渲染（中英混排）。
- **响应式断点**：`md:` = 768px；移动端单列 `flex-col`，桌面多列；topic 锚点桌面左栏 / 移动顶部横向 tab。

---

## 8. 待明确事项（仅架构层无法定、需后续确认）

1. **部署目标与 SPA fallback**：GitHub Pages（需 `HashRouter`）还是 Vercel/Netlify/Nginx（`BrowserRouter` + fallback）？已默认 `BrowserRouter`，待确认（不阻塞开发）。
2. **GeoGebra/3Dmol 真实素材**：`viz` 字段仅含描述名、无 materialId/PDB id。Stage 3 默认占位外链；如需真实嵌入，需人工在 `EMBED_OVERRIDES` 补全 GeoGebra `materialId` 或 3Dmol 分子数据（非架构层阻挡项）。
3. **博客/反馈占位文案**：按裁决 2 用 Spike 人设占位，`content/` 模块集中管理，后续可替换为真实数据（结构已留接口）。
4. **P1-3 搜索/筛选 与 P2（多语言/深色模式/收藏）**：P1-3 已纳入但不强制；P2 不在本期范围，架构未预留额外抽象（保持简单）。
