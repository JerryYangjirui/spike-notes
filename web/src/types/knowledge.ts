/**
 * Knowledge data model for SpikeNotes Stage 3.
 * Mirrors the shape of `src/data/all_knowledge.json`.
 */

export interface KnowledgePoint {
  /** Identifier, e.g. "1.1". */
  id: string;
  /** Chinese knowledge-point name. */
  name: string;
  /** English term / keywords (small print). */
  en_term: string;
  /** International (CAIE) definition. */
  def_intl: string;
  /** Worked examples — multi-line text with "例N：...解：..." blocks (v4 升级). */
  examples?: string;
  /** Domestic (People's Education Press) reference — populated for all 76 points. */
  cn_ref: string;
  /** Exam focus / 考点. */
  exam: string;
  /** Visualization annotation (GeoGebra / 3Dmol / "无"). */
  viz: string;
  /** Lab annotation (PhET sim name / 3Dmol viewer / "无"). */
  lab: string;
  /** Common pitfall / 易错点. */
  pitfall: string;
  /** Spike's prompt question. */
  spike_prompt: string;
  /** Tom & Jerry fun narrative. */
  story: string;
  /** Parent id — a group id (e.g. "1.1") for legacy 3-level, or a sub-group id (e.g. "1.1.1") for 4-level. */
  parent?: string;
}

export interface Group {
  /** Group identifier, e.g. "1.1". */
  id: string;
  /** Group name, e.g. "Motion (speed, velocity, acceleration)". */
  name: string;
}

/** A sub-grouping one level deeper than Group (4-level structure); from field-less headers == N.M.x ==. */
export interface SubGroup {
  /** Sub-group identifier, e.g. "1.1.1". */
  id: string;
  /** Sub-group name. */
  name: string;
  /** Parent group id, e.g. "1.1". */
  parent: string;
}

export interface Topic {
  /** Identifier, e.g. "1". */
  id: string;
  /** Topic name, e.g. "States of matter". */
  name: string;
  /** Sub-groupings (from field-less two-level headers == N.M ==). */
  groups: Group[];
  /** Sub-groupings (from field-less three-level headers == N.M.x ==); empty for legacy 3-level data. */
  sub_groups: SubGroup[];
  knowledge_points: KnowledgePoint[];
}

export type SubjectName = 'Chemistry' | 'Mathematics' | 'Physics';

export interface SubjectMeta {
  考纲: string;
  角色: string;
  用法: string;
  国内对照基准: string;
}

export interface Subject {
  subject: SubjectName;
  /** CAIE syllabus code — also the route param (0580 / 0625 / 0620). */
  syllabus: string;
  exam_board: string;
  meta: SubjectMeta;
  topics: Topic[];
}

export interface KnowledgeData {
  exam_board: string;
  subjects: Subject[];
}
