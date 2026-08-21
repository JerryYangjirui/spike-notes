export interface Testimonial {
  name: string;
  role: string;
  quote: string;
  /** Spike's comic comment on the feedback. */
  spikeComment: string;
}

/** Placeholder testimonials with Spike's comic remarks (ruling 2). */
export const TESTIMONIALS: Testimonial[] = [
  {
    name: '王同学',
    role: 'IGCSE 化学 0620 学员',
    quote: '国内对照开关太香了，终于能把 CAIE 的定义和人教版对上号，复习效率翻倍。',
    spikeComment: 'Jerry 都夸你聪明！两套语言一起说，化学再也难不倒你。',
  },
  {
    name: '李妈妈',
    role: '家长',
    quote: '孩子以前最怕物理，现在主动打开卡片里的 PhET 仿真玩，说“像打游戏一样”。',
    spikeComment: 'Spike 牌实验员在线作证：物理就是会动的科学游戏！',
  },
  {
    name: '张同学',
    role: 'IGCSE 数学 0580 学员',
    quote: '易错点用红色标出来特别醒目，考前扫一遍就安心了。',
    spikeComment: '红色警示=别踩坑！Spike 帮你把雷区都插上小旗子。',
  },
  {
    name: '陈老师',
    role: '国际课程教师',
    quote: '知识点结构清晰，课堂外让学生用 SpikeNotes 预习，省了我很多重复讲解。',
    spikeComment: '老师省力，学生省力，Spike 在中间当和事佬，完美！',
  },
  {
    name: '赵同学',
    role: 'IGCSE 物理 0625 学员',
    quote: 'Tom & Jerry 的小剧场让我记住了扩散，考试直接写出来，分数到手。',
    spikeComment: '看，故事一讲，考点自己就钻进脑子里了，汪！',
  },
  {
    name: '孙妈妈',
    role: '家长',
    quote: '界面干净、没有广告，孩子专注度高，比刷短视频强太多。',
    spikeComment: 'Spike 守门口，杂念一律拦在门外，专心学习！',
  },
];
