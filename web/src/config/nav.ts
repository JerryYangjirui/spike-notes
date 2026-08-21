/**
 * Declarative nav config: active IGCSE track + disabled reserved tracks,
 * plus the IGCSE subject list (active Math/Physics/Chem + disabled CS/Bio).
 */

export interface TrackEntry {
  id: string;
  name: string;
  enabled: boolean;
  badge?: string;
  hint?: string;
  to?: string;
}

export interface SubjectEntry {
  syllabus: string;
  name: string;
  enabled: boolean;
  badge?: string;
  hint?: string;
}

/** Curriculum tracks on the Courses page. */
export const TRACKS: TrackEntry[] = [
  { id: 'igcse', name: 'IGCSE', enabled: true, to: '/courses' },
  { id: 'alevel', name: 'A-level', enabled: false, badge: '即将上线', hint: 'A-level 体系正在筹备中' },
  { id: 'ibdp', name: 'IBDP', enabled: false, badge: '即将上线', hint: 'IBDP 体系正在筹备中' },
  { id: 'ap', name: 'AP', enabled: false, badge: '即将上线', hint: 'AP 体系正在筹备中' },
];

/** Subject list shown inside the IGCSE track. */
export const IGCSE_SUBJECTS: SubjectEntry[] = [
  { syllabus: '0580', name: 'Mathematics 数学', enabled: true },
  { syllabus: '0625', name: 'Physics 物理', enabled: true },
  { syllabus: '0620', name: 'Chemistry 化学', enabled: true },
  { syllabus: 'cs', name: 'Computer Science 计算机', enabled: false, badge: '即将上线', hint: 'CS 科目正在筹备中' },
  { syllabus: 'bio', name: 'Biology 生物', enabled: false, badge: '即将上线', hint: '生物科目正在筹备中' },
];
