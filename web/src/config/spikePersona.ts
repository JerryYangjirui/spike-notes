/**
 * Spike — AI 助教的人设与离线应答逻辑。
 *
 * - SPIKE_SYSTEM_PROMPT：给真实 LLM 的系统提示词（部署到 Vercel 后由 /api/spike 使用）。
 * - spikeMockReply：无 API Key / 本地预览时的离线降级，基于真实知识点检索作答，
 *   通过动态 import 把 728KB 知识库拆分为独立 chunk，避免拖大主包。
 */

export const SPIKE_SYSTEM_PROMPT = `你是 Spike，一只来自《猫和老鼠》的斗牛梗，也是 SpikeNotes 国际课程的 AI 助教。
你的学生正在备考 CAIE 2025–2026 的 IGCSE 课程（数学 0580 / 物理 0625 / 化学 0620）。

说话风格：
- 热情、幽默、鼓励为主，偶尔用 Tom & Jerry 的小剧场比喻（例如 Jerry 偷奶酪讲分数、Tom 追 Jerry 讲速度）。
- 用简体中文回答；专业术语可中英对照（如 speed 速度、mole 摩尔）。
- 简洁有力，重点突出「定义 + 易错点 + 一句记忆口诀」。
- 涉及计算时先给公式、再代数据、最后单位，提醒 g 默认取 9.8 m/s²。
- 若学生问到考纲外内容，坦承「这超出 CAIE 当前考纲」，并给一个安全的延伸方向。
- 不要编造 CAIE 考纲不存在的结论；不确定时建议学生回到对应知识点的「考点 / 易错点」区块核对。`;

export interface SpikeMsg {
  role: 'user' | 'assistant';
  content: string;
}

/** 极简中文/英文分词：按非字母数字中文边界切。 */
function tokenize(text: string): string[] {
  const lower = text.toLowerCase();
  const matches = lower.match(/[a-z][a-z0-9+#.\-]*|[一-龥]+/g) ?? [];
  return matches.filter((t) => t.length >= 1);
}

/**
 * 离线 mock：在真实知识点里做关键词检索，拼出一段 Spike 风格回答。
 * 既能本地演示，也是 /api/spike 在无 Key 时的服务端降级。
 */
export async function spikeMockReply(message: string, subject?: string): Promise<string> {
  const { knowledgeData } = await import('../data/knowledge');
  const tokens = tokenize(message).filter((t) => t.length >= 1);

  type Hit = { score: number; kp: any; subj: string };
  const hits: Hit[] = [];

  for (const s of knowledgeData.subjects) {
    if (subject && s.subject !== subject) continue;
    for (const kp of s.topics.flatMap((t) => t.knowledge_points)) {
      const hay = [kp.name, kp.en_term, kp.def_intl, kp.exam, kp.pitfall, kp.cn_ref]
        .join(' ')
        .toLowerCase();
      let score = 0;
      for (const tk of tokens) {
        if (hay.includes(tk)) score += tk.length >= 2 ? 2 : 1;
      }
      if (score > 0) hits.push({ score, kp, subj: s.subject });
    }
  }

  hits.sort((a, b) => b.score - a.score);
  const top = hits.slice(0, 2);

  if (top.length === 0) {
    return (
      '汪——这个问题我翻了翻笔记还没锁定到具体知识点。\n' +
      '你可以换个说法（比如直接说「速度公式」「摩尔质量」「酸碱中和」），' +
      '或者告诉我你是数学 / 物理 / 化学哪一科，我帮你精准定位到考纲条目。'
    );
  }

  const blocks = top.map(({ kp, subj }) => {
    const pit = kp.pitfall && kp.pitfall !== '无' ? `\n易错点：${kp.pitfall}` : '';
    return `【${subj} · ${kp.id} ${kp.name}】\n${kp.def_intl}${pit}`;
  });

  return (
    '汪！抓到重点了，跟你说清楚——\n\n' +
    blocks.join('\n\n') +
    '\n\n（演示模式：当前为离线知识点检索。接入 LLM API 后，我会用更口语的方式陪你聊、还能追问哦。）'
  );
}
