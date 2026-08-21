// Subject accent colors (canonical — see ARCH_stage3.md §7).
// NOTE: these follow the architecture "bible" (math purple / physics blue / chem red),
// which differs from the quick sketch in the task sheet T04. Used consistently across theme + UI.
export { subjectColors, subjectColorOf } from '../theme/theme';

import { subjectColors } from '../theme/theme';

export const SUBJECT_COLORS = subjectColors;

export const BRAND_COLORS = {
  primary: '#6D58FF',
  primaryDark: '#4F3FD6',
  primaryLight: '#ECE9FF',
  cream: '#FFFDF7',
  ink: '#1F1A2E',
  danger: '#E23B3B',
  secondary: '#F59E0B',
};
