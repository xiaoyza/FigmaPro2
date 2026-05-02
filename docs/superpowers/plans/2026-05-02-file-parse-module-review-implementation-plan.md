# 投标标书智能助手 · 文件解析与模块审核模块实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现文件解析页（FileParse）和模块审核页（ModuleReview）的完整功能，采用 Zustand + API Service + Mock数据的渐进增强架构。

**Architecture:** 两个页面共享类型定义、API服务层和Zustand状态管理。前端优先使用Mock数据，通过服务层注入真实API。页面组件保持现有大规模单文件结构，在适当时机拆分为子组件。

**Tech Stack:** React 18 + Vite + TypeScript + shadcn/ui + Tailwind CSS + Zustand

---

## 文件结构

```
src/
├── app/
│   ├── types/                      # [NEW] 类型定义集中管理
│   │   └── index.ts                # BatchStatus, FileStatus, GroupStage, TagStatus, HIGH_THRESHOLD
│   ├── services/                   # [NEW] API调用层（Mock → Real API渐进替换）
│   │   └── api.ts                  # fetch/axios封装，Mock开关
│   ├── stores/                      # [NEW] Zustand状态管理
│   │   ├── useBatchStore.ts        # 批次/文档/模块状态
│   │   ├── useTagStore.ts          # 标签池状态
│   │   ├── useComparisonStore.ts   # 比对任务状态
│   │   └── useCandidateGroupStore.ts # 候选模块组状态
│   ├── components/
│   │   ├── data/
│   │   │   ├── mock.ts             # [EXISTING] Project mock
│   │   │   ├── batchMock.ts        # [NEW] 批次相关Mock数据
│   │   │   └── candidateMock.ts    # [NEW] 候选组Mock数据
│   │   └── pages/
│   │       ├── FileParse.tsx       # [EXISTING, refactor] 文件解析页
│   │       └── ModuleReview.tsx    # [EXISTING, refactor] 模块审核页
```

---

## Phase 1: 基础设施层

### Task 1: 创建类型定义文件

**Files:**
- Create: `src/app/types/index.ts`

- [ ] **Step 1: 创建类型定义文件**

```typescript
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
```

- [ ] **Step 2: 验证文件创建成功**

Run: `ls -la src/app/types/`
Expected: `index.ts` 文件存在

- [ ] **Step 3: Commit**

```bash
git add src/app/types/index.ts
git commit -m "feat(types): add TypeScript types for batch, file, module, tag, candidate groups"
```

---

### Task 2: 创建Mock数据文件

**Files:**
- Create: `src/app/components/data/batchMock.ts`
- Create: `src/app/components/data/candidateMock.ts`

- [ ] **Step 1: 创建批次Mock数据**

```typescript
// src/app/components/data/batchMock.ts
import type { Batch, BatchFile, ParsedModule, TagCard, ComparisonTask, AlignItem } from '../../types';

export const HIGH_THRESHOLD = 80;

export const mockBatch: Batch = {
  id: 'batch-001',
  name: '国网华东云平台服务采购 · 批次 #BP-2026-041801',
  status: 'wait_aggregate',
  totalDocs: 8,
  parsed: 8,
  parsing: 0,
  modules: 47,
  groups: 8,
  reviewing: 4,
};

export const mockFiles: BatchFile[] = [
  {
    id: 'f-01',
    code: '文档A',
    name: '国网云平台招标文件正文.pdf',
    size: '8.4 MB',
    type: 'pdf',
    status: 'done',
    progress: 100,
    pages: 156,
    modules: 12,
    tags: 5,
    time: '10:24',
    aggregated: true,
  },
  {
    id: 'f-02',
    code: '文档B',
    name: '中国移动集采-技术需求.docx',
    size: '3.1 MB',
    type: 'word',
    status: 'done',
    progress: 100,
    pages: 42,
    modules: 8,
    tags: 4,
    time: '10:30',
    aggregated: true,
  },
  // ... more files
];

export const mockModules: Record<string, ParsedModule[]> = {
  'f-01': [
    {
      id: 'm-01',
      name: '第三章 · 总体技术方案',
      type: '技术方案',
      pageRange: 'P23-P58',
      summary: '基于云原生架构的新一代数字化平台技术方案...',
      tags: ['技术方案'],
      confidence: 92,
    },
    // ... more modules
  ],
};

export const mockTagPool: TagCard[] = [
  {
    id: 'tag-01',
    name: '技术方案',
    aiGenerated: false,
    standard: true,
    moduleCount: 12,
    sameTag: 8,
    totalDocs: 8,
    high: 5,
    avgSim: 87,
    status: 'confirmed',
    note: '高一致共性明显，建议直接复用',
  },
  {
    id: 'tag-02',
    name: '售后服务',
    aiGenerated: false,
    standard: true,
    moduleCount: 8,
    sameTag: 5,
    totalDocs: 8,
    high: 3,
    avgSim: 84,
    status: 'aggregated',
    note: '响应时长和驻场方式存在差异',
  },
  // ... more tags
];

export const mockComparisonTask: ComparisonTask = {
  taskId: 'task-001',
  status: 'idle',
  progress: 0,
  currentTag: '',
  processedPairs: 0,
  totalPairs: 0,
  estimatedSeconds: 0,
};

export const mockAlignItems: AlignItem[] = [
  {
    docId: 'f-02',
    docCode: '文档B',
    docName: '中国移动集采-技术需求.docx',
    moduleId: 'm-01',
    moduleName: '总体技术方案',
    similarity: 87,
    isHigh: true,
    diffSummary: '云原生架构描述细节略有差异',
  },
  // ... more items
];
```

- [ ] **Step 2: 创建候选组Mock数据**

```typescript
// src/app/components/data/candidateMock.ts
import type { CandidateGroup, OpRecord } from '../../types';

export const mockCandidateGroups: CandidateGroup[] = [
  {
    id: 'g-01',
    name: '售后服务',
    templateTitle: '售后服务标准响应',
    tag: '售后服务',
    industry: '政务信息化',
    high: 3,
    sameTag: 5,
    total: 8,
    avgSim: 84,
    sourceDocs: 5,
    diffSummary: '响应时长、驻场方式、服务边界',
    recommend: 'high',
    versionSuggest: '建议合并为 v3.1',
    updatedAt: '2026-04-23 15:22',
    stage: 'pending',
    baselineDoc: '国网云平台招标文件正文.pdf',
    baselineTitle: '售后服务（第四章 · 服务要求）',
    baselinePage: 'P56-P61',
    baselineSummary: '投标人须提供 7×24 小时运维值守服务...',
    members: [
      { doc: '国网云平台招标文件正文.pdf', moduleTitle: '售后服务', similarity: null, isBaseline: true, diff: '基准模块' },
      { doc: '政务中台-应答模板 v2.3.docx', moduleTitle: '售后服务', similarity: 92, diff: '服务响应机制一致' },
      { doc: '中国移动集采-技术需求.docx', moduleTitle: '售后服务', similarity: 89, diff: 'SLA 接近' },
    ],
    commons: ['7×24 小时运维值守', '重要故障 15 分钟内响应'],
    diffs: ['免费运维年限：3 年 / 2 年'],
    notReuse: ['中石化版本中附带行业专属条款'],
    suggestion: 'direct',
  },
  // ... more groups
];

export const mockOpRecords: Record<string, OpRecord[]> = {
  'g-01': [
    { time: '2026-04-23 15:22', user: '李文博（商务审核）', action: '进入待审核', detail: '聚合完成，自动进入待审核队列', tone: 'bg-slate-100 text-slate-600 border-slate-200' },
    { time: '2026-04-23 15:30', user: '王晓（合规）', action: '更换基准', detail: '切换为国网云平台招标文件正文.pdf', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  ],
};
```

- [ ] **Step 3: Commit**

```bash
git add src/app/components/data/batchMock.ts src/app/components/data/candidateMock.ts
git commit -m "feat(mock): add batch and candidate group mock data"
```

---

### Task 3: 创建API服务层

**Files:**
- Create: `src/app/services/api.ts`

- [ ] **Step 1: 创建API服务层**

```typescript
// src/app/services/api.ts

const API_BASE = '/api';
const USE_MOCK = true; // 开关：true使用Mock，false使用真实API

// ========== API响应类型 ==========
interface ApiResponse<T> {
  data: T;
  success: boolean;
  error?: string;
}

// ========== 批次相关 ==========

export async function fetchBatch(batchId: string) {
  if (USE_MOCK) {
    const { mockBatch } = await import('../components/data/batchMock');
    return { data: mockBatch, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}`);
  return res.json();
}

export async function fetchFiles(batchId: string) {
  if (USE_MOCK) {
    const { mockFiles } = await import('../components/data/batchMock');
    return { data: mockFiles, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/files`);
  return res.json();
}

export async function fetchTags(batchId: string) {
  if (USE_MOCK) {
    const { mockTagPool } = await import('../components/data/batchMock');
    return { data: mockTagPool, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/tags`);
  return res.json();
}

export async function startParse(batchId: string) {
  if (USE_MOCK) {
    return { data: { taskId: 'parse-task-001' }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/parse:start`, { method: 'POST' });
  return res.json();
}

export async function uploadFiles(batchId: string, files: FileList) {
  if (USE_MOCK) {
    return { data: { uploaded: files.length }, success: true };
  }
  const formData = new FormData();
  Array.from(files).forEach(f => formData.append('files', f));
  const res = await fetch(`${API_BASE}/batches/${batchId}/files`, { method: 'POST', body: formData });
  return res.json();
}

export async function startComparison(batchId: string) {
  if (USE_MOCK) {
    return { data: { taskId: 'comparison-task-001' }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/module-comparison/start`, { method: 'POST' });
  return res.json();
}

export async function fetchComparisonProgress(batchId: string, taskId: string) {
  if (USE_MOCK) {
    return { data: { status: 'completed', progress: 100 }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/module-comparison/${taskId}/progress`);
  return res.json();
}

// ========== 候选模块组相关 ==========

export async function fetchCandidateGroups() {
  if (USE_MOCK) {
    const { mockCandidateGroups } = await import('../components/data/candidateMock');
    return { data: mockCandidateGroups, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups`);
  return res.json();
}

export async function fetchCandidateGroup(id: string) {
  if (USE_MOCK) {
    const { mockCandidateGroups } = await import('../components/data/candidateMock');
    const group = mockCandidateGroups.find(g => g.id === id);
    return { data: group, success: !!group };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}`);
  return res.json();
}

export async function confirmCandidateGroup(id: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:confirm`, { method: 'POST' });
  return res.json();
}

export async function ingestCandidateGroup(id: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:ingest`, { method: 'POST' });
  return res.json();
}

export async function batchIngestCandidateGroups(ids: string[]) {
  if (USE_MOCK) {
    return { data: { succeeded: ids, failed: [] }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups:batch-ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  });
  return res.json();
}

export async function rejectCandidateGroup(id: string, reason: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  return res.json();
}

export async function splitCandidateGroup(id: string, templates: unknown[]) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:split`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ templates }),
  });
  return res.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/services/api.ts
git commit -m "feat(services): add API service layer with mock toggle"
```

---

### Task 4: 创建Zustand状态管理

**Files:**
- Create: `src/app/stores/useBatchStore.ts`
- Create: `src/app/stores/useTagStore.ts`
- Create: `src/app/stores/useComparisonStore.ts`
- Create: `src/app/stores/useCandidateGroupStore.ts`

- [ ] **Step 1: 创建批次状态Store**

```typescript
// src/app/stores/useBatchStore.ts
import { create } from 'zustand';
import type { Batch, BatchFile, ParsedModule } from '../types';
import * as api from '../services/api';

interface BatchState {
  batch: Batch | null;
  files: BatchFile[];
  modules: Record<string, ParsedModule[]>;
  activeFileId: string | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  fetchBatch: (batchId: string) => Promise<void>;
  fetchFiles: (batchId: string) => Promise<void>;
  setActiveFileId: (id: string | null) => void;
  uploadFiles: (batchId: string, files: FileList) => Promise<void>;
  startParse: (batchId: string) => Promise<void>;
}

export const useBatchStore = create<BatchState>((set, get) => ({
  batch: null,
  files: [],
  modules: {},
  activeFileId: null,
  loading: false,
  error: null,

  fetchBatch: async (batchId: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.fetchBatch(batchId);
      if (res.success) {
        set({ batch: res.data, loading: false });
      } else {
        set({ error: res.error ?? 'Failed to fetch batch', loading: false });
      }
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  fetchFiles: async (batchId: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.fetchFiles(batchId);
      if (res.success) {
        set({ files: res.data, loading: false });
      }
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  setActiveFileId: (id) => set({ activeFileId: id }),

  uploadFiles: async (batchId, files) => {
    set({ loading: true });
    await api.uploadFiles(batchId, files);
    await get().fetchFiles(batchId);
    set({ loading: false });
  },

  startParse: async (batchId) => {
    set({ loading: true });
    await api.startParse(batchId);
    await get().fetchBatch(batchId);
    set({ loading: false });
  },
}));
```

- [ ] **Step 2: 创建标签状态Store**

```typescript
// src/app/stores/useTagStore.ts
import { create } from 'zustand';
import type { TagCard } from '../types';
import * as api from '../services/api';

interface TagState {
  tags: TagCard[];
  loading: boolean;
  error: string | null;
  
  fetchTags: (batchId: string) => Promise<void>;
  updateTag: (tagId: string, updates: Partial<TagCard>) => void;
  removeTag: (tagId: string) => void;
}

export const useTagStore = create<TagState>((set, get) => ({
  tags: [],
  loading: false,
  error: null,

  fetchTags: async (batchId: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.fetchTags(batchId);
      if (res.success) {
        set({ tags: res.data, loading: false });
      }
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  updateTag: (tagId, updates) => {
    set(state => ({
      tags: state.tags.map(t => t.id === tagId ? { ...t, ...updates } : t),
    }));
  },

  removeTag: (tagId) => {
    set(state => ({
      tags: state.tags.filter(t => t.id !== tagId),
    }));
  },
}));
```

- [ ] **Step 3: 创建比对状态Store**

```typescript
// src/app/stores/useComparisonStore.ts
import { create } from 'zustand';
import type { ComparisonTask, AlignItem } from '../types';
import * as api from '../services/api';

interface ComparisonState {
  task: ComparisonTask | null;
  alignItems: AlignItem[];
  loading: boolean;
  
  startComparison: (batchId: string) => Promise<void>;
  fetchProgress: (batchId: string, taskId: string) => Promise<void>;
  cancelComparison: (batchId: string, taskId: string) => Promise<void>;
  setAlignItems: (items: AlignItem[]) => void;
}

export const useComparisonStore = create<ComparisonState>((set, get) => ({
  task: null,
  alignItems: [],
  loading: false,

  startComparison: async (batchId) => {
    set({ loading: true });
    const res = await api.startComparison(batchId);
    if (res.success) {
      set({ task: res.data, loading: false });
    }
  },

  fetchProgress: async (batchId, taskId) => {
    const res = await api.fetchComparisonProgress(batchId, taskId);
    if (res.success) {
      set({ task: res.data });
    }
  },

  cancelComparison: async (batchId, taskId) => {
    await fetch(`${api.API_BASE}/batches/${batchId}/module-comparison/${taskId}/cancel`, { method: 'POST' });
    set({ task: null });
  },

  setAlignItems: (items) => set({ alignItems: items }),
}));
```

- [ ] **Step 4: 创建候选模块组状态Store**

```typescript
// src/app/stores/useCandidateGroupStore.ts
import { create } from 'zustand';
import type { CandidateGroup, OpRecord } from '../types';
import * as api from '../services/api';

interface CandidateGroupState {
  groups: CandidateGroup[];
  selectedGroup: CandidateGroup | null;
  opRecords: Record<string, OpRecord[]>;
  loading: boolean;
  error: string | null;
  
  fetchGroups: () => Promise<void>;
  fetchGroup: (id: string) => Promise<void>;
  selectGroup: (group: CandidateGroup | null) => void;
  confirmGroup: (id: string) => Promise<void>;
  ingestGroup: (id: string) => Promise<void>;
  batchIngest: (ids: string[]) => Promise<{ succeeded: string[]; failed: string[] }>;
  rejectGroup: (id: string, reason: string) => Promise<void>;
  splitGroup: (id: string, templates: unknown[]) => Promise<void>;
}

export const useCandidateGroupStore = create<CandidateGroupState>((set, get) => ({
  groups: [],
  selectedGroup: null,
  opRecords: {},
  loading: false,
  error: null,

  fetchGroups: async () => {
    set({ loading: true, error: null });
    try {
      const res = await api.fetchCandidateGroups();
      if (res.success) {
        set({ groups: res.data, loading: false });
      }
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  fetchGroup: async (id) => {
    const res = await api.fetchCandidateGroup(id);
    if (res.success) {
      set({ selectedGroup: res.data });
    }
  },

  selectGroup: (group) => set({ selectedGroup: group }),

  confirmGroup: async (id) => {
    await api.confirmCandidateGroup(id);
    await get().fetchGroups();
  },

  ingestGroup: async (id) => {
    await api.ingestCandidateGroup(id);
    await get().fetchGroups();
  },

  batchIngest: async (ids) => {
    const res = await api.batchIngestCandidateGroups(ids);
    await get().fetchGroups();
    return res.data;
  },

  rejectGroup: async (id, reason) => {
    await api.rejectCandidateGroup(id, reason);
    await get().fetchGroups();
  },

  splitGroup: async (id, templates) => {
    await api.splitCandidateGroup(id, templates);
    await get().fetchGroups();
  },
}));
```

- [ ] **Step 5: Commit**

```bash
git add src/app/stores/useBatchStore.ts src/app/stores/useTagStore.ts src/app/stores/useComparisonStore.ts src/app/stores/useCandidateGroupStore.ts
git commit -m "feat(stores): add Zustand stores for batch, tag, comparison, candidate groups"
```

---

## Phase 2: 文件解析页重构

### Task 5: 重构文件解析页 - 布局与路由集成

**Files:**
- Modify: `src/app/App.tsx:73` - 更新路由key映射
- Modify: `src/app/components/pages/FileParse.tsx` - 完整实现

- [ ] **Step 1: 检查App.tsx路由映射**

```typescript
// src/app/App.tsx 第73行附近
// 当前: {view.page === "parse" && <FileParse />}
// 需要确认路由key正确映射
```

- [ ] **Step 2: 创建文件解析页完整实现**

FileParse.tsx 需要实现：
1. PageHeader + 6个顶部操作按钮
2. 批次概览卡片 + 6步流水线
3. 三栏布局 (300px / 1fr / 340px)
4. 左栏：文档列表（上传/筛选/状态）
5. 中栏：文档详情Tabs (summary/toc/modules/locate)
6. 右栏：标签池 + 状态Tab
7. 底部：同标签对齐比对区
8. 标签管理Sheet (520px)
9. 模块比对进度Dialog

```typescript
// src/app/components/pages/FileParse.tsx
// 实现要点：

// 1. 导入现有shadcn/ui组件和图标
import { useState, useCallback } from 'react';
import { PageHeader } from '../layout/PageHeader';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { Checkbox } from '../ui/checkbox';
import { Sheet, SheetContent } from '../ui/sheet';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { Textarea } from '../ui/textarea';
import { Progress } from '../ui/progress';
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '../ui/tooltip';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '../ui/dialog';
import {
  Upload, Sparkles, Settings2, Target, Download, Send,
  FileText, Loader2, Info, Search, X, CheckCircle2, AlertTriangle,
  Pencil, Merge, Split, EyeOff, ChevronLeft, ChevronRight,
} from 'lucide-react';

// 2. 导入类型和Mock数据
import type { BatchFile, ParsedModule, TagCard, ComparisonTask, AlignItem } from '../../types';
import { HIGH_THRESHOLD } from '../../types';
import { mockBatch, mockFiles, mockTagPool, mockComparisonTask, mockAlignItems } from '../data/batchMock';

// 3. 导入Store
import { useBatchStore } from '../../stores/useBatchStore';
import { useTagStore } from '../../stores/useTagStore';
import { useComparisonStore } from '../../stores/useComparisonStore';

// 4. 组件实现...
// 详见 §3.1 文件解析页布局规范
```

- [ ] **Step 3: Commit**

```bash
git add src/app/components/pages/FileParse.tsx
git commit -m "feat(FileParse): implement complete file parse page with mock data"
```

---

### Task 6: 文件解析页 - 文档列表功能

**Files:**
- Modify: `src/app/components/pages/FileParse.tsx`

- [ ] **Step 1: 实现文档列表组件逻辑**

在FileParse.tsx中添加以下功能：

```typescript
// 文档筛选状态
const [statusFilter, setStatusFilter] = useState<string>('all');
const [typeFilter, setTypeFilter] = useState<string>('all');
const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
const [activeFileId, setActiveFileId] = useState<string | null>(null);

// 文件上传处理
const fileInputRef = useRef<HTMLInputElement>(null);
const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
  if (e.target.files) {
    // 调用 store.uploadFiles(batchId, e.target.files);
  }
}, []);

// 拖拽上传处理
const handleDrop = useCallback((e: React.DragEvent) => {
  e.preventDefault();
  if (e.dataTransfer.files) {
    // 调用 store.uploadFiles(batchId, e.dataTransfer.files);
  }
}, []);

// 状态筛选
const filteredFiles = mockFiles.filter(f => {
  if (statusFilter !== 'all' && f.status !== statusFilter) return false;
  if (typeFilter !== 'all' && f.type !== typeFilter) return false;
  return true;
});
```

- [ ] **Step 2: 实现文档列表UI**

```typescript
// 左栏文档列表JSX结构
<div className="w-[300px] border-r border-border flex flex-col">
  {/* 筛选区 */}
  <div className="p-3 border-b border-border space-y-2">
    <Select value={statusFilter} onValueChange={setStatusFilter}>
      <SelectTrigger className="h-7 text-xs">
        <SelectValue placeholder="全部状态" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">全部状态</SelectItem>
        <SelectItem value="uploading">上传中</SelectItem>
        <SelectItem value="parsing">解析中</SelectItem>
        <SelectItem value="done">已完成</SelectItem>
        <SelectItem value="failed">失败</SelectItem>
      </SelectContent>
    </Select>
    {/* 类似typeFilter */}
  </div>
  
  {/* 上传区 */}
  <div 
    className="m-3 p-6 border-2 border-dashed border-border rounded-lg text-center cursor-pointer hover:border-primary/50 transition-colors"
    onClick={() => fileInputRef.current?.click()}
    onDrop={handleDrop}
    onDragOver={(e) => e.preventDefault()}
  >
    <Upload className="w-5 h-5 mx-auto mb-2 text-muted-foreground" />
    <div className="text-xs text-muted-foreground">点击或拖拽上传</div>
  </div>
  <input ref={fileInputRef} type="file" multiple accept=".pdf,.doc,.docx" className="hidden" onChange={handleFileUpload} />
  
  {/* 文档列表 */}
  <div className="flex-1 overflow-y-auto">
    {filteredFiles.map((file) => (
      <div 
        key={file.id}
        className={`px-3 py-2 border-b border-border cursor-pointer hover:bg-muted/50 transition-colors ${activeFileId === file.id ? 'border-l-2 border-l-primary bg-muted/30' : ''}`}
        onClick={() => setActiveFileId(file.id)}
      >
        {/* 文件项内容 */}
      </div>
    ))}
  </div>
</div>
```

- [ ] **Step 3: Commit**

```bash
git add src/app/components/pages/FileParse.tsx
git commit -m "feat(FileParse): add document list with upload and filtering"
```

---

### Task 7: 文件解析页 - 文档详情与标签池

**Files:**
- Modify: `src/app/components/pages/FileParse.tsx`

- [ ] **Step 1: 实现中栏文档详情Tabs**

```typescript
// 中栏 - 当前文档详情
const [middleTab, setMiddleTab] = useState<'summary' | 'toc' | 'modules' | 'locate'>('summary');

<div className="flex-1 flex flex-col min-w-0">
  <div className="p-4 border-b border-border">
    {/* 文档头部 */}
  </div>
  
  <Tabs value={middleTab} onValueChange={(v) => setMiddleTab(v as typeof middleTab)}>
    <TabsList>
      <TabsTrigger value="summary">摘要</TabsTrigger>
      <TabsTrigger value="toc">目录</TabsTrigger>
      <TabsTrigger value="modules">模块</TabsTrigger>
      <TabsTrigger value="locate">定位</TabsTrigger>
    </TabsList>
    
    <TabsContent value="summary">
      {/* AI摘要 + 长度切换 + 重新生成按钮 */}
    </TabsContent>
    
    <TabsContent value="toc">
      {/* 章节树 */}
    </TabsContent>
    
    <TabsContent value="modules">
      {/* 模块列表 + 行内操作按钮 */}
    </TabsContent>
    
    <TabsContent value="locate">
      {/* 原文定位 */}
    </TabsContent>
  </Tabs>
</div>
```

- [ ] **Step 2: 实现右栏标签池**

```typescript
// 右栏 - 标签池
const [tagSearch, setTagSearch] = useState('');
const [tagStatus, setTagStatus] = useState<TagStatus | 'all'>('all');
const [alignTag, setAlignTag] = useState<string | null>(null);

<div className="w-[340px] border-l border-border flex flex-col">
  {/* 搜索 */}
  <div className="p-3 border-b border-border">
    <div className="relative">
      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
      <Input 
        value={tagSearch}
        onChange={(e) => setTagSearch(e.target.value)}
        placeholder="搜索标签..."
        className="pl-8 h-8"
      />
    </div>
  </div>
  
  {/* 状态Tab */}
  <div className="px-3 pt-2">
    <TabsList className="grid grid-cols-5 h-8">
      <TabsTrigger value="all" className="text-xs">全部</TabsTrigger>
      <TabsTrigger value="pending" className="text-xs">待聚合</TabsTrigger>
      <TabsTrigger value="aggregated" className="text-xs">已聚合</TabsTrigger>
      <TabsTrigger value="reviewing" className="text-xs">待审核</TabsTrigger>
      <TabsTrigger value="confirmed" className="text-xs">已确认</TabsTrigger>
    </TabsList>
  </div>
  
  {/* 标签卡片列表 */}
  <div className="flex-1 overflow-y-auto p-3 space-y-2">
    {filteredTags.map((tag) => (
      <Card 
        key={tag.id} 
        className="p-3 cursor-pointer hover:bg-muted/50"
        onClick={() => setAlignTag(tag.name)}
      >
        {/* 标签卡片内容 */}
      </Card>
    ))}
  </div>
</div>
```

- [ ] **Step 3: Commit**

```bash
git add src/app/components/pages/FileParse.tsx
git commit -m "feat(FileParse): add document detail tabs and tag pool"
```

---

### Task 8: 文件解析页 - 比对功能与标签管理

**Files:**
- Modify: `src/app/components/pages/FileParse.tsx`

- [ ] **Step 1: 实现底部同标签对齐比对区**

```typescript
// 底部展开区域 - 同标签对齐比对区
const [alignModuleId, setAlignModuleId] = useState<string | null>(null);
const [baselineModule, setBaselineModule] = useState<ParsedModule | null>(null);

{alignTag && (
  <div className="border-t border-border bg-muted/20">
    <div className="grid grid-cols-[340px_1fr_320px] divide-x divide-border">
      {/* 左：当前基准模块 */}
      <div className="p-4">
        <div className="text-xs text-muted-foreground mb-2">当前基准模块</div>
        {/* 基准模块卡片 */}
      </div>
      
      {/* 中：比对结果表格 */}
      <div className="p-4">
        {/* AlignItem表格 */}
      </div>
      
      {/* 右：AI提炼+操作 */}
      <div className="p-4">
        {/* 共性/差异/建议 + 4枚操作按钮 */}
      </div>
    </div>
  </div>
)}
```

- [ ] **Step 2: 实现模块比对进度Dialog**

```typescript
// 模块比对进度Dialog
const [comparisonOpen, setComparisonOpen] = useState(false);

<Dialog open={comparisonOpen} onOpenChange={setComparisonOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>模块比对进度</DialogTitle>
    </DialogHeader>
    <div className="space-y-4 py-4">
      <Progress value={task.progress} />
      <div className="text-sm text-muted-foreground">
        当前标签: {task.currentTag}
        <br />
        已处理: {task.processedPairs} / {task.totalPairs}
        <br />
        预估剩余: {Math.ceil(task.estimatedSeconds / 60)} 分钟
      </div>
    </div>
    <DialogFooter>
      <Button variant="outline" onClick={() => setComparisonOpen(false)}>取消</Button>
      <Button variant="outline" onClick={() => setComparisonOpen(false)}>最小化</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

- [ ] **Step 3: 实现标签管理Sheet**

```typescript
// 标签管理Sheet (520px)
const [tagMgrOpen, setTagMgrOpen] = useState(false);

<Sheet open={tagMgrOpen} onOpenChange={setTagMgrOpen}>
  <SheetContent className="w-[520px] sm:max-w-[520px]">
    <SheetHeader>
      <SheetTitle>标签管理</SheetTitle>
    </SheetHeader>
    {/* 标签列表 + 重命名/合并/删除按钮 */}
  </SheetContent>
</Sheet>
```

- [ ] **Step 4: Commit**

```bash
git add src/app/components/pages/FileParse.tsx
git commit -m "feat(FileParse): add align compare section, comparison dialog, tag management"
```

---

## Phase 3: 模块审核页重构

### Task 9: 重构模块审核页 - Store集成

**Files:**
- Modify: `src/app/components/pages/ModuleReview.tsx` - 替换inline mock为Store

- [ ] **Step 1: 导入Store并替换mock数据**

```typescript
// 在ModuleReview.tsx顶部添加：
import { useCandidateGroupStore } from '../../stores/useCandidateGroupStore';
import { useTagStore } from '../../stores/useTagStore';

// 在组件内部使用：
const { groups, selectedGroup, loading, fetchGroups, selectGroup, confirmGroup, ingestGroup, batchIngest, rejectGroup, splitGroup } = useCandidateGroupStore();
```

- [ ] **Step 2: 替换inline mock groups为Store数据**

```typescript
// 删除顶部的 inline mock:
// const groups: ModuleGroup[] = [...]  删除

// 在组件useEffect中:
useEffect(() => {
  fetchGroups();
}, [fetchGroups]);

// 替换所有 groups.filter 等为 store.groups.filter
```

- [ ] **Step 3: 操作方法对接Store**

```typescript
// confirm → confirmGroup(id)
// ingest → ingestGroup(id)
// batchIngest → batchIngest(ids)
// reject → rejectGroup(id, reason)
// split → splitGroup(id, templates)
```

- [ ] **Step 4: Commit**

```bash
git add src/app/components/pages/ModuleReview.tsx
git commit -m "refactor(ModuleReview): integrate Zustand store, remove inline mock data"
```

---

### Task 10: 模块审核页 - 详情抽屉与操作

**Files:**
- Modify: `src/app/components/pages/ModuleReview.tsx`

- [ ] **Step 1: 确保详情抽屉使用Store的selectedGroup**

```typescript
// 现有代码中 selected 状态变量改为使用 store 的 selectedGroup
const selected = selectedGroup;

// Sheet open条件
<Sheet open={!!selectedGroup} onOpenChange={(o) => !o && selectGroup(null)}>
```

- [ ] **Step 2: 操作按钮对接Store**

```typescript
// 确认生成
<Button onClick={() => confirmGroup(selectedGroup.id)}>

// 入知识库
<Button onClick={() => ingestGroup(selectedGroup.id)}>

// 驳回 (需要reason)
<Button onClick={() => {
  if (confirmReason.trim()) {
    rejectGroup(selectedGroup.id, confirmReason);
    setConfirmAction(null);
  }
}}>
```

- [ ] **Step 3: 批量操作对接**

```typescript
// 批量确认入库
const handleBatchIngest = async () => {
  const result = await batchIngest(checked);
  if (result.failed.length > 0) {
    // 显示部分失败提示
  }
  setChecked([]);
};
```

- [ ] **Step 4: Commit**

```bash
git add src/app/components/pages/ModuleReview.tsx
git commit -m "refactor(ModuleReview): connect actions to store API methods"
```

---

## Phase 4: API对接准备

### Task 11: 切换Mock为真实API

**Files:**
- Modify: `src/app/services/api.ts`

- [ ] **Step 1: 修改Mock开关**

```typescript
// src/app/services/api.ts
const USE_MOCK = false; // 从 true 改为 false
```

- [ ] **Step 2: 验证API端点路径**

确保所有API路径符合规范：
- `/api/batches/{batchId}/...`
- `/api/candidate-groups/...`
- `/api/tags/...`

- [ ] **Step 3: 添加错误处理**

```typescript
// 为每个API调用添加错误处理和重试逻辑
export async function fetchWithRetry(url: string, options?: RequestInit, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, options);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    } catch (e) {
      if (i === retries - 1) throw e;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/services/api.ts
git commit -m "feat(api): enable real API endpoints, add retry logic"
```

---

## 验证清单

### 文件解析页 (FileParse)
- [ ] PageHeader 6个顶部按钮全部可用
- [ ] 文档列表：上传/筛选/状态/重试
- [ ] 文档详情4个Tabs切换正常
- [ ] 标签池5个状态Tab切换
- [ ] 底部比对区显示正确
- [ ] 标签管理Sheet可打开
- [ ] 模块比对进度Dialog显示

### 模块审核页 (ModuleReview)
- [ ] 5阶段Pipeline点击切换
- [ ] 筛选栏全部控件工作
- [ ] 表格10列显示正确
- [ ] 详情抽屉6区段完整
- [ ] 6枚Action Bar按钮可用
- [ ] 确认Dialog reason校验
- [ ] 拆分Dialog两栏布局
- [ ] 批量操作正常

### 通用
- [ ] HIGH_THRESHOLD = 80 全局一致
- [ ] Mock/Real API切换正常
- [ ] Zustand Store状态正确
- [ ] 无TypeScript编译错误

---

## 注意事项

1. **HIGH_THRESHOLD=80** 必须在 `src/app/types/index.ts` 中定义，各页面import使用
2. **API路径前缀**统一为 `/api/batches/{batchId}/...`
3. **批次状态不可逆** submitted后只能由审核页驱动
4. **reject/returnRetag** 必填reason，作为OpRecord写入
5. **拆分操作** 为原子事务，失败整体回滚（后端保证）
6. **注释同步**：Task 1 中创建 `types/index.ts` 后，需同步清理现有文件中的旧注释：
   - `src/app/components/pages/FileParse.tsx:38` 注释 `HIGH_THRESHOLD = 85` → 85 已在代码中改为 80，注释也需更新为 80
   - `src/app/components/pages/ModuleReview.tsx:43` 注释 `HIGH_THRESHOLD = 85` → 同上
