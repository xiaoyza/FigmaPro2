# 投标标书智能助手 - 文件解析与模块审核模块设计

> 日期：2026-05-02
> 范围：文件解析页 + 模块审核页
> 目标用户：投标中心团队（商务/技术/法务）

---

## 1. 概述

### 1.1 系统定位

投标标书智能助手是一个面向投标中心的 B/S 管理系统，帮助团队高效处理投标标书的**全生命周期**管理。

本次开发范围仅限以下三个模块：
- **文件解析**：上传招标文件 → AI解析 → 标签提取 → 模块比对
- **模块审核**：候选模块组审核 → 人工确认 → 入知识库
- **模块知识库**：标准模块资产库（暂不做）

### 1.2 设计原则

1. **AI辅助而非主导** — AI辅助生成摘要、标签推荐、差异提炼，但最终决策归人工
2. **人工决策** — 标签聚合、候选模块选择、审核确认全由人工操作
3. **PC优先** — 针对1920×1080及以上分辨率优化，不做移动端适配
4. **渐进增强** — Mock数据在前端，API对接时逐步替换
5. **阈值统一** — HIGH_THRESHOLD=80 前后端必须一致

---

## 2. 数据模型

### 2.1 核心类型定义

```typescript
// ========== 批次相关 ==========

type BatchStatus =
  | 'draft'           // 草稿：批次创建中
  | 'parsing'         // 解析中
  | 'wait_aggregate'  // 待聚合
  | 'aggregating'     // 聚合中
  | 'wait_submit'     // 待提交审核
  | 'submitted'       // 已提交审核
  | 'partial_failed'; // 部分失败

interface Batch {
  id: string;
  name: string;              // '国网华东云平台服务采购 · 批次 #BP-2026-041801'
  status: BatchStatus;
  totalDocs: number;
  parsed: number;             // 已解析文档数
  parsing: number;            // 解析中文档数
  modules: number;             // 已识别模块总数
  groups: number;             // 候选组数量
  reviewing: number;          // 待审核数
}

// ========== 文档相关 ==========

type FileStatus = 'uploading' | 'parsing' | 'done' | 'failed';

interface BatchFile {
  id: string;
  code: string;               // '文档A'
  name: string;               // '国网云平台-招标文件正文.pdf'
  size: string;              // '8.4 MB'
  type: 'pdf' | 'word' | 'ppt' | 'txt' | 'md';
  status: FileStatus;
  progress: number;           // 0-100，仅上传/解析中显示
  pages: number;
  modules: number;
  tags: number;
  time: string;              // '10:24'
  aggregated: boolean;        // 是否参与过聚合
  warn?: string;             // 失败原因
}

// ========== 模块相关 ==========

interface ParsedModule {
  id: string;
  name: string;              // '第三章 · 总体技术方案'
  type: string;              // '技术方案'
  pageRange: string;        // 'P23-P58'
  summary: string;
  tags: string[];
  confidence: number;        // 0-100
  ignored?: boolean;         // 是否被标记忽略
}

// ========== 标签相关 ==========

type TagStatus = 'pending' | 'aggregated' | 'reviewing' | 'confirmed';

interface TagCard {
  id: string;
  name: string;              // '技术方案'
  aiGenerated: boolean;      // true时显示紫色'AI新增'Badge
  standard: boolean;          // true时显示蓝色'标准'Badge
  moduleCount: number;        // 模块数量
  sameTag: number;           // 含此标签的文档数
  totalDocs: number;        // 批次文档总数
  high: number;             // 高一致文档数（>=80%）
  avgSim: number;            // 高一致部分平均相似度
  status: TagStatus;
  note: string;             // 系统点评
}

// ========== 比对相关 ==========

interface ComparisonTask {
  taskId: string;
  status: 'idle' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress: number;          // 0-100
  currentTag: string;       // 当前比对标签
  processedPairs: number;
  totalPairs: number;
  estimatedSeconds: number;
}

interface AlignItem {
  docId: string;
  docCode: string;          // '文档B'
  docName: string;          // '中国移动集采-技术需求.docx'
  moduleId: string;
  moduleName: string;        // '技术架构设计方案'
  similarity: number;        // 0-100
  isHigh: boolean;          // >= 80
  diffSummary: string;
}

// ========== 候选模块组 ==========

type GroupStage = 'identified' | 'aggregating' | 'pending' | 'confirmed' | 'ingested';
type Recommend = 'high' | 'medium' | 'low';
type Suggestion = 'direct' | 'split' | 'hold';

interface GroupMember {
  doc: string;
  moduleTitle: string;
  similarity: number | null;  // null=基准
  isBaseline?: boolean;
  diff: string;
}

interface CandidateGroup {
  id: string;
  name: string;              // '售后服务'
  templateTitle: string;     // '售后服务标准响应'
  tag: string;              // '#售后服务'
  industry: string;
  high: number;
  sameTag: number;
  total: number;
  avgSim: number;
  sourceDocs: number;
  diffSummary: string;
  recommend: Recommend;
  versionSuggest: string;    // '建议合并为 v3.1'
  updatedAt: string;
  stage: GroupStage;
  baselineDoc: string;
  baselineTitle: string;
  baselinePage: string;
  baselineSummary: string;
  members: GroupMember[];
  commons: string[];         // 高一致共性
  diffs: string[];          // 关键差异点
  notReuse: string[];       // 不建议复用
  suggestion: Suggestion;
}

// ========== 操作记录 ==========

interface OpRecord {
  action: string;     // '进入待审核' / '确认生成' / '拆分'...
  time: string;       // 'YYYY-MM-DD HH:mm'
  user: string;       // 操作人
  detail: string;    // 详情描述
  tone: string;       // 颜色：emerald / amber / sky / red / slate
}
```

### 2.2 常量定义

```typescript
const HIGH_THRESHOLD = 80;  // 高一致阈值，前后端必须一致
```

---

## 3. 页面结构

### 3.1 文件解析页 (FileParse)

**路径**：`src/app/components/pages/FileParse.tsx`
**路由Key**：`file-parse`

#### 布局

```
┌────────────────────────────────────────────────────────────────────────┐
│  PageHeader: 文件解析 · 批次工作台                        [操作按钮组]  │
│  批量上传 → 文档解析 → 模块标签化 → 同标签逐一比较 → ...                │
├────────────┬───────────────────────────────┬─────────────────────────┤
│            │                               │                         │
│  文档列表   │      当前文档详情              │    标签池 / 聚合结果     │
│  (300px)  │       (1fr)                   │      (340px)            │
│            │                               │                         │
│            ├───────────────────────────────┤                         │
│            │   同标签对齐比对区             │                         │
│            │   (底部展开区域)              │                         │
└────────────┴───────────────────────────────┴─────────────────────────┘
```

#### 顶部操作按钮

| 序号 | 文案 | Icon | 功能 |
|------|------|------|------|
| 1 | 上传文件 | `Upload` | 打开文件选择器，多选 |
| 2 | 开始解析 | `Sparkles` | 启动解析所有文档 |
| 3 | 标签管理 | `Settings2` | 打开标签管理Sheet |
| 4 | 模块比对 | `Target` | 启动跨文档模块比对（进行中显示Loader2） |
| 5 | 导出JSON | `Download` | 导出批次JSON |
| 6 | 提交审核 | `Send` | 提交至审核页（实色主按钮） |

#### 左栏：文档列表

- 筛选：状态下拉 / 类型下拉
- 上传区：虚线框，点击或拖拽上传
- 文档项：文件名 / 状态Badge / 进度条 / 解析结果统计
- 交互：单击选中 / Checkbox多选 / 重试按钮

#### 中栏：当前文档详情

Tabs切换：
- `summary` - AI摘要 + 长度切换 + 重新生成
- `toc` - 章节树
- `modules` - 模块列表 + 行内操作（改标签/合并/拆分/忽略）
- `locate` - 原文定位

#### 右栏：标签池

- 搜索框
- 状态Tab：全部/待聚合/已聚合/待审核/已确认
- 标签卡片列表

#### 底部：同标签对齐比对区

三栏布局：`340px / 1fr / 320px`

- 左：当前基准模块 + 4项指标
- 中：比对结果表格（文档/模块/相似度/结论/差异/操作）
- 右：AI提炼 + 操作按钮（生成候选组/提交审核/重点关注/重新打标签）

#### 标签管理Sheet (520px)

> **说明**：FileParse和ModuleReview共用同一标签管理Sheet，宽度统一为520px。

- 重命名Dialog
- 合并Dialog
- 新增Dialog
- 批量保存

#### 模块比对进度Dialog

- 进度条 / 当前标签 / 预估时间
- 取消 / 最小化 / 查看结果

---

### 3.2 模块审核页 (ModuleReview)

**路径**：`src/app/components/pages/ModuleReview.tsx`
**路由Key**：`module-review`

#### 布局

```
┌────────────────────────────────────────────────────────────────────────┐
│  PageHeader: 候选模块组审核                               [操作按钮组]  │
├────────────────────────────────────────────────────────────────────────┤
│  阶段流水线: identified → aggregating → pending → confirmed → ingested │
├────────────────────────────────────────────────────────────────────────┤
│  [全部] [待审核(4)] [已确认(1)] [已入库(1)]    筛选控件...           │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  候选模块组列表表格                                                     │
│  ┌──┬──────────────┬─────┬────────┬──────┬─────┬────┬─────┬────┐  │
│  │☐ │ 模块组/模板   │标签 │高一致  │差异  │推荐 │版本│状态 │操作 │  │
│  ├──┼──────────────┼─────┼────────┼──────┼─────┼────┼────┼─────┼────┤  │
│  │☐ │ 售后服务     │#售后│ 3/5/8  │差异点│ 高  │v3.1 │待审 │操作 │  │
│  └──┴──────────────┴─────┴────────┴──────┴─────┴────┴────┴─────┴────┘  │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

#### 顶部操作按钮

| 序号 | 文案 | Icon | 功能 |
|------|------|------|------|
| 1 | 标签管理 | `Tags` | 打开标签管理Sheet |
| 2 | 批量退回重聚合 | `Undo2` | 批量退回 |
| 3 | 批量确认入库 | `ShieldCheck` | 批量入库（实色） |

#### 阶段流水线

5个圆形步骤：identified → aggregating → pending → confirmed → ingested
- 点击切换筛选
- 当前激活高亮

#### 筛选栏

- 状态Tab：全部/待审核/已确认/已入库
- 关键字搜索
- 行业/标签/推荐等级/高一致数/平均相似度下拉
- 批量操作（勾选后出现）

#### 详情抽屉 (760px)

- 头部：标题 + 阶段Badge + 推荐Badge
- 组概览：指标 + 建议入库方式
- 操作栏：6枚按键
- 基准模块信息 + 更换基准
- 组内成员表格
- 三栏摘要：共性/差异/不复用
- 标准模块编辑Tabs：正文/变量/条件/版本/历史

---

## 4. 状态机

### 4.1 文档级

```
uploading → parsing → done
                 ↘ failed → (retry) → parsing
```

### 4.2 标签级

```
pending → aggregated → reviewing → confirmed
                ↓
           (标准标签：standard=true, 状态保持confirmed不变)
```

### 4.3 批次级

```
draft → parsing → wait_aggregate → aggregating → wait_submit → submitted
         ↓                              ↓
    partial_failed ←──────────── partial_failed

说明：
- partial_failed：部分文档解析失败，批次停留在当前状态
- 用户可对失败文档点击"重试"，重试成功后更新批次状态
- 当所有失败文档重试成功，批次自动进入下一状态
```

### 4.4 候选模块组级

```
identified → aggregating → pending → confirmed → ingested
```

---

## 5. API接口

> **统一前缀**：`/api/batches/{batchId}/...`
> **注意**：所有路径使用 `/batches`（复数），与后端框架保持一致

### 5.1 文件解析相关

| Method | Path | 说明 |
|--------|------|------|
| POST | `/api/batches` | 新建批次 |
| POST | `/api/batches/{batchId}/files` | 多文件上传 |
| POST | `/api/files/{id}/parse:retry` | 重试解析 |
| POST | `/api/batches/{batchId}/parse:start` | 开始解析 |
| GET | `/api/batches/{batchId}` | 批次概览 |
| GET | `/api/batches/{batchId}/files` | 文档列表 |
| GET | `/api/files/{id}` | 单文档详情 |
| GET | `/api/batches/{batchId}/export` | 批次导出 |

### 5.2 标签相关

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/batches/{batchId}/tags` | 标签池 |
| PATCH | `/api/tags/{name}` | 重命名/标准化 |
| POST | `/api/tags:merge` | 合并标签 |
| DELETE | `/api/tags/{name}` | 删除标签 |
| POST | `/api/batches/{batchId}/tags:save` | 批量保存 |

### 5.3 模块相关

| Method | Path | 说明 |
|--------|------|------|
| PATCH | `/api/modules/{id}` | 改标签/标记忽略 |
| POST | `/api/modules:merge` | 合并模块 |
| POST | `/api/modules/{id}:split` | 拆分模块 |
| POST | `/api/modules/{baselineId}:recompute-align` | 重算比对 |

### 5.4 比对相关

| Method | Path | 说明 |
|--------|------|------|
| POST | `/api/batches/{batchId}/module-comparison/start` | 启动比对 |
| GET | `/api/batches/{batchId}/module-comparison/{taskId}/progress` | 查询进度 |
| POST | `/api/batches/{batchId}/module-comparison/{taskId}/cancel` | 取消比对 |
| POST | `/api/candidate-groups` | 生成候选组 |

### 5.5 审核相关

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/candidate-groups` | 候选组列表 |
| GET | `/api/candidate-groups/{id}` | 候选组详情 |
| GET | `/api/candidate-groups/{id}/op-records` | 操作记录 |
| POST | `/api/candidate-groups/{id}:confirm` | 确认生成 |
| POST | `/api/candidate-groups/{id}:keep-baseline` | 只保留基准 |
| POST | `/api/candidate-groups/{id}:return-retag` | 退回重聚合 |
| POST | `/api/candidate-groups/{id}:reject` | 驳回（reason必填） |
| POST | `/api/candidate-groups/{id}:ingest` | 入知识库 |
| POST | `/api/candidate-groups/{id}:split` | 拆分为两模板 |
| POST | `/api/candidate-groups:batch-ingest` | 批量入库 |
| POST | `/api/candidate-groups:batch-return` | 批量退回 |
| POST | `/api/batches/{batchId}/review:submit` | 提交审核 |

---

## 6. 技术选型

| 项目 | 选择 | 理由 |
|------|------|------|
| 框架 | React + Vite + TypeScript | 已有 |
| UI库 | shadcn/ui + Tailwind CSS | 已有 |
| 状态管理 | Zustand | 轻量、够用 |
| API调用 | fetch / axios | 简单够用 |
| Mock | 前端Mock数据 | 保持现状，对接时替换 |
| 比对轮询 | setInterval 1s | 简单可靠 |
| 图表 | recharts（待定） | 如需可视化 |

---

## 7. 目录结构

```
src/
├── app/
│   ├── components/
│   │   ├── pages/
│   │   │   ├── FileParse.tsx      # 现状：useState + mock数据
│   │   │   ├── ModuleReview.tsx    # 现状：useState + mock数据
│   │   │   └── ...
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── TopBar.tsx
│   │   │   └── PageHeader.tsx
│   │   ├── data/                  # Mock数据
│   │   │   ├── mock.ts
│   │   │   └── compareMock.ts
│   │   └── ui/                    # shadcn/ui组件
│   ├── stores/                    # 规划中：Zustand stores
│   │   ├── useBatchStore.ts       # 批次状态
│   │   ├── useComparisonStore.ts  # 比对任务状态
│   │   └── useTagStore.ts         # 标签状态
│   ├── services/                  # 规划中：API调用层
│   │   └── api.ts                 # API封装
│   └── types/                     # 规划中：类型定义集中管理
│       └── index.ts
```

> **现状说明**：当前代码使用组件内useState + 前端Mock数据。stores/services/types目录为规划，待实现时创建。

---

## 8. 开发优先级

### Phase 1: 文件解析页（核心）
1. 布局框架 + 路由
2. 文档列表（上传/状态）
3. 文档详情Tabs
4. 标签池展示
5. 标签管理Sheet
6. 模块比对功能

### Phase 2: 模块审核页
1. 候选组列表 + 筛选
2. 阶段流水线
3. 详情抽屉
4. 操作功能（确认/驳回/拆分/入库）

---

## 9. 注意事项

1. **HIGH_THRESHOLD=80** 必须前后端一致
2. **平均相似度** 仅统计>=80%的高一致项
3. **基准模块** 切换后需重算所有指标
4. **批次状态不可逆** submitted后只能由审核页驱动
5. **操作记录** 必须落库，用于审计追溯
6. **reject/returnRetag** 必填reason，作为OpRecord写入
7. **拆分操作** 为原子事务，失败整体回滚

---

## 10. 文档关系说明

| 文档 | 状态 | 说明 |
|------|------|------|
| `docs/superpowers/specs/2026-05-02-file-parse-module-review-design.md` | 主文档 | 本文档 |
| `docs/FILE_PARSE_PAGE.md` | **已废弃** | 请参考主文档 §3.1 |
| `docs/MODULE_REVIEW_PAGE.md` | **已废弃** | 请参考主文档 §3.2 |
| `docs/MODULE_COMPARISON_API.md` | **已废弃** | 请参考主文档 §5.4 |
