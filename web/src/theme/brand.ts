import { subjectColorOf } from './theme';

/** Brand-level constants shared across the site (colors, copy, nav). */
export const BRAND = {
  nameZh: '尖峰笔记',
  nameEn: 'SpikeNotes',
  tagline: '国际课程，也能像汤姆和杰瑞一样好玩',
  primary: '#6D58FF',
  primaryDark: '#4F3FD6',
  primaryLight: '#ECE9FF',
  cream: '#FFFDF7',
  ink: '#1F1A2E',
  danger: '#E23B3B',
};

export const subjectColor = subjectColorOf;

export interface NavItem {
  label: string;
  to: string;
  /** Render as a highlighted orange chip (used for the 尖峰词汇 entry). */
  chip?: boolean;
}

/** Top navigation items used by Navbar and Footer. */
export const NAV_ITEMS: NavItem[] = [
  { label: '首页', to: '/' },
  { label: '课程体系', to: '/courses' },
  { label: '练习题', to: '/practice' },
  { label: '尖峰词汇', to: '/vocab', chip: true },
  { label: '博客', to: '/blog' },
  { label: '学员反馈', to: '/testimonials' },
  { label: '客服帮助', to: '/help' },
];
