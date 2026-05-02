// src/app/types/index.ts

export const HIGH_THRESHOLD = 80;

// ========== 批次相关 ==========

export type BatchStatus =
  | 'draft'
  | 'parsing'
  | 'wait_aggregate'
  | 'aggregating'
  | 'wait_submit'
  | 'submitted'
  | 'partial_failed';

export interface Batch {
  id: string;
  name: string;
  status: BatchStatus;
  totalDocs: number;
  parsed: number;
  parsing: number;
  modules: number;
  groups: number;
  reviewing: number;
}

// ========== 文档相关 ==========

export type FileStatus = 'uploading' | 'parsing' | 'done' | 'failed';

export interface BatchFile {
  id: string;
  code: string;
  name: string;
  size: string;
  type: 'pdf' | 'word' | 'ppt' | 'txt' | 'md';
  status: FileStatus;
  progress: number;
  pages: number;
  modules: number;
  tags: number;
  time: string;
  aggregated: boolean;
  warn?: string;
}

// ========== 模块相关 ==========

export interface ParsedModule {
  id: string;
  name: string;
  type: string;
  pageRange: string;
  summary: string;
  tags: string[];
  confidence: number;
  ignored?: boolean;
}

// ========== 标签相关 ==========

export type TagStatus = 'pending' | 'aggregated' | 'reviewing' | 'confirmed';

export interface TagCard {
  id: string;
  name: string;
  aiGenerated: boolean;
  standard: boolean;
  moduleCount: number;
  sameTag: number;
  totalDocs: number;
  high: number;
  avgSim: number;
  status: TagStatus;
  note: string;
}

// ========== 比对相关 ==========

export type ComparisonTaskStatus = 'idle' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface ComparisonTask {
  taskId: string;
  status: ComparisonTaskStatus;
  progress: number;
  currentTag: string;
  processedPairs: number;
  totalPairs: number;
  estimatedSeconds: number;
}

export interface AlignItem {
  docId: string;
  docCode: string;
  docName: string;
  moduleId: string;
  moduleName: string;
  similarity: number;
  isHigh: boolean;
  diffSummary: string;
}

// ========== 候选模块组 ==========

export type GroupStage = 'identified' | 'aggregating' | 'pending' | 'confirmed' | 'ingested';
export type Recommend = 'high' | 'medium' | 'low';
export type Suggestion = 'direct' | 'split' | 'hold';

export interface GroupMember {
  doc: string;
  moduleTitle: string;
  similarity: number | null;
  isBaseline?: boolean;
  diff: string;
}

export interface CandidateGroup {
  id: string;
  name: string;
  templateTitle: string;
  tag: string;
  industry: string;
  high: number;
  sameTag: number;
  total: number;
  avgSim: number;
  sourceDocs: number;
  diffSummary: string;
  recommend: Recommend;
  versionSuggest: string;
  updatedAt: string;
  stage: GroupStage;
  baselineDoc: string;
  baselineTitle: string;
  baselinePage: string;
  baselineSummary: string;
  members: GroupMember[];
  commons: string[];
  diffs: string[];
  notReuse: string[];
  suggestion: Suggestion;
}

// ========== 操作记录 ==========

export interface OpRecord {
  action: string;
  time: string;
  user: string;
  detail: string;
  tone: string;
}