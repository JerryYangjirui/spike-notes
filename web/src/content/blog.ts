export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  tag: string;
  /** Paragraphs of the article body. */
  body: string[];
}

/** Placeholder blog posts written in Spike's voice (ruling 2). */
export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'igcse-math-formula',
    title: 'Spike 的数学笔记：公式不是背的，是“骗”出来的',
    excerpt: '看到 sin/cos 就头大？Spike 教你用粒子模型一样的直觉，把公式“骗”进脑子。',
    date: '2026-08-12',
    tag: '数学',
    body: [
      'Jerry 问我：“Spike，三角函数到底在记什么？”我说：别记，骗自己它是一根会摆的尾巴。',
      '国际课程里，公式从来不是孤立的字符，而是关系的速记。先理解“为什么成立”，再记“长什么样”，考场上你就能现场推。',
      '下次遇到难题，先问自己：它和哪个我已经懂的东西长得像？八成能用类比骗过它。',
    ],
  },
  {
    slug: 'physics-diffusion',
    title: '物理也能像汤姆和杰瑞一样好玩：扩散到底发生了什么',
    excerpt: '为什么香水会飘满房间？用粒子模型 + PhET 仿真，三分钟看懂扩散。',
    date: '2026-08-08',
    tag: '物理',
    body: [
      'Spike 摇了摇分子盒：“固态挤成一团，气态满天飞。”扩散，就是粒子因为随机运动，从多的地方溜到少的地方。',
      '打开知识点卡片里的 PhET「Diffusion」，把温度调高，看粒子跑得多欢——这就是“温度越高扩散越快”。',
      '考试爱考：解释气味传播、墨水入水。记住一句话：粒子永不停歇地乱跑。',
    ],
  },
  {
    slug: 'chem-states-of-matter',
    title: '化学入门：三态切换，其实就是“开不开派对”',
    excerpt: '熔化、沸腾、升华……用一场派对比喻，把状态变化一次讲清。',
    date: '2026-08-03',
    tag: '化学',
    body: [
      '固态：大家挤在沙发上不动（粒子排列紧密、能量低）。液态：站起来跳舞但还在屋里。气态：冲出大门满天飞。',
      '加热就是给派对加能量。到熔点，固态开始“松绑”变成液态；到沸点，液态直接飞走变气态。',
      '易错点提醒：升华是固→气，跳过液态；熔化过程温度不变，因为能量都拿去“松绑”了。',
    ],
  },
  {
    slug: 'study-method',
    title: '对照学习法：IGCSE 定义和人教版，为什么要一起看',
    excerpt: '同时学国内体系的同学，用国内对照把国际概念“翻译”成你熟悉的语言。',
    date: '2026-07-28',
    tag: '学习方法',
    body: [
      '很多同学卡在“名词对不上”：国际叫 diffusion，国内叫扩散。SpikeNotes 的切换开关就是帮你把两套语言对齐。',
      '建议先读 IGCSE 定义建立概念，再切国内对照找人教版章节，最后用一道题验证自己真懂了。',
      '一套框架是线，两套框架是网——网住的知识才不容易漏。',
    ],
  },
];

export const getPostBySlug = (slug: string): BlogPost | undefined =>
  BLOG_POSTS.find((p) => p.slug === slug);
