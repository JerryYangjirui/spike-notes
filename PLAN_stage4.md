# SpikeNotes Stage 4 · 学习平台计划

> 状态：2026-08-19 启动。原「计划·五、待用户确认项（最终拍板）」用户口头确认「全部同意」，
> 下方第五节按「推荐默认 + 已批准」还原并记录。

## 一、目标与范围
在 Stage 3 静态官网基础上，补齐「学习平台」双轨的另一轨：
- 实验真·互动（iframe 仿真）
- AI 助教 Spike 对话（LLM 驱动）

## 二、技术架构
- 前端：沿用 Vite + React + MUI + TS（Stage 3 技术栈）
- 后端：Vercel Serverless Function（`web/api/spike.ts`），避免前端暴露 Key
- 部署：Vercel（已有 vercel.json SPA fallback）

## 三、实验可视化（已落地，本轮仅核对）
- `LabSection` / `VizSection` + `EmbedFrame`（懒加载真 iframe，8s 超时回退外链）
- `embedMap.ts`：PhET 直连真 iframe；GeoGebra/3Dmol 暂占位外链
- 结论：实验 iframe 基础设施已具备，「直连 + 回退」策略与 PRD 开放问题一致，本轮不再改。

## 四、AI 助教 Spike 对话（本轮新增，已交付）
- `src/config/spikePersona.ts`：Spike 人设系统提示词 + 离线 mock（基于真实知识点检索作答）
- `src/components/SpikeChat.tsx`：全站浮动按钮 + 聊天面板（右下角，所有页面可用）
- `web/api/spike.ts`：Vercel 函数；有 `SPIKE_LLM_API_KEY` 走真实 LLM（OpenAI 兼容），
  无 Key 自动降级为离线 mock
- 本地 `vite preview` 无 /api 运行时会自动用客户端 mock，保证可演示
- 接入点：`Layout.tsx` 挂载 `<SpikeChat />`

## 五、待用户确认项（最终拍板）— 2026-08-19 用户确认「全部同意」
1. **LLM 服务商与兼容方式**：批准用「OpenAI 兼容接口」（默认 gpt-4o-mini），
   支持 DeepSeek / 智谱 / OpenAI 等，由环境变量 `SPIKE_LLM_BASE_URL` + `SPIKE_LLM_MODEL` 切换。✔
2. **后端形态**：批准用 Vercel Serverless Function 代理，密钥走环境变量不落地前端。✔
3. **实验嵌入策略**：批准「PhET 直连 iframe + 失败回退外链」（与已落地实现一致）。✔
4. **平台形态**：批准「官网内嵌路由 + 全站浮动 Spike 入口」，不单独开子域。✔
5. **账号 / 进度保存**：批准**本阶段延后**，先做匿名试用（聊天无持久化）。✔
6. **真实 LLM 上线前置**：需在 Vercel 项目配置 `SPIKE_LLM_API_KEY`（及可选 Base/Model）；
   未配置时全站自动处于「演示模式」（离线知识点检索）。✔（默认即安全降级）

## 六、交付与里程碑
- ✅ 本轮：Spike 聊天 UI + 离线 mock + 服务端函数骨架（无 Key 可跑）
- ✅ 本轮（2026-08-19 专家分工并行）：
  - Frontend/UX：Spike 面板加快捷提问气泡、移动端消息区余量、Esc 关闭、role="dialog" 可访问性（仅改 SpikeChat.tsx）
  - Content/Embeds：打通 GeoGebra/3Dmol 真嵌入机制（override.url → status:'mapped'），补 8 条示意模板（ID 为 REPLACE_WITH_REAL_ID，部署前需替换真实 ID）
  - Backend/LLM：/api/spike 加输入护栏（长度/历史/角色限制）+ 提示注入削弱 + 新建 API_ENV.example 部署指引
- ⏳ 后续：用户提供的 LLM Key 配到 Vercel 后即变真·AI；GeoGebra/3Dmol 模板需补全真实 material ID
