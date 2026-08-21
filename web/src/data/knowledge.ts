import raw from './all_knowledge.json';
import type { KnowledgeData, Subject } from '../types/knowledge';

/** Typed knowledge dataset imported at build time (no fetch, no CORS). */
export const knowledgeData = raw as KnowledgeData;

/** All subjects in the dataset. */
export const getAllSubjects = (): Subject[] => knowledgeData.subjects;

/** Look up a subject by its CAIE syllabus code (route param). */
export const getSubjectBySyllabus = (syllabus: string): Subject | undefined =>
  knowledgeData.subjects.find((s) => s.syllabus === syllabus);

/** Look up a subject by its enum name. */
export const getSubjectByName = (name: string): Subject | undefined =>
  knowledgeData.subjects.find((s) => s.subject === name);

export default knowledgeData;
