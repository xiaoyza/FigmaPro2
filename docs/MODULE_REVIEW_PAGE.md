# 模块审核页面 · 详细设计与开发说明

> 文件路径：`src/app/components/pages/ModuleReview.tsx`
> 路由 Key：`module-review`
> 业务定位：审核「候选模块组」是否值得沉淀入库 —— 同一标签下，跨文档聚合并完成「以基准模块为参考的逐一高一致比较」后形成的可复用候选集合。

---

## 1. 顶层信息

| 项 | 值 |
| --- | --- |
| 页面标题 | `候选模块组审核` |
| 页面副标题 | `在完成多文档聚合与逐一高一致比较后，审核每个标签下的候选模块组是否值得沉淀入库` |
| 高一致阈值 | `HIGH_THRESHOLD = 80`（与文件解析页保持一致） |
| 页面唯一对象 | 候选模块组 `ModuleGroup`（见 §3） |

---

## 2. PageHeader 顶部按键

| 序号 | 文案 | Icon | 行为 | 后端接口（建议） |
| --- | --- | --- | --- | --- |
| 1 | 标签管理 | `Tags` | 打开右侧标签管理 Sheet（详见 §10） | `GET / PATCH /tags` |
| 2 | 批量退回重聚合 | `Undo2` | 对全部「待审核」候选执行退回操作，回到 `aggregating` | `POST /candidate-groups:batch-return` |
| 3 | 批量确认入库 | `ShieldCheck`（实色） | 对当前列表中已勾选的候选批量入库 | `POST /candidate-groups:batch-ingest` |

---

## 3. 数据模型（核心）

### 3.1 `ModuleGroup`（候选模块组）

```ts
interface ModuleGroup {
  id: string;                    // 主键（如 g-01）
  name: string;                  // 业务名称：售后服务、双活数据中心 · 高可用
  templateTitle: string;         // 推荐模板标题（生成入库后的模板名）
  tag: string;                   // 来源标签（#售后服务）
  industry: string;              // 行业：通用 / 政务信息化 / 金融银行 / 能源电力
  high: number;                  // 高一致文档数（逐一比较通过阈值）
  sameTag: number;               // 同标签文档数
  total: number;                 // 总文档数
  avgSim: number;                // 高一致部分平均相似度（%）
  sourceDocs: number;            // 来源文档份数（一般 == sameTag）
  diffSummary: string;           // 主要差异（一句话）
  recommend: 'high' | 'medium' | 'low';   // 系统推荐等级
  versionSuggest: string;        // 版本建议文案：「建议合并为 v3.1」
  updatedAt: string;             // 'YYYY-MM-DD HH:mm'
  stage: GroupStage;             // 阶段（见下）
  baselineDoc: string;           // 基准来源文档名
  baselineTitle: string;         // 基准模块标题
  baselinePage: string;          // 'P56-P61'
  baselineSummary: string;       // 基准模块正文摘要
  members: GroupMember[];        // 组内成员（含基准）
  commons: string[];             // 高一致共性（可复用骨架）
  diffs: string[];               // 关键差异点
  notReuse: string[];            // 不建议复用
  suggestion: 'direct' | 'split' | 'hold';   // 建议入库方式
}
```

### 3.2 `GroupStage`（5 阶段流水线）

```ts
type GroupStage =
  | 'identified'    // 待识别（系统初识，未确认成组）
  | 'aggregating'   // 待聚合
  | 'pending'       // 待审核（人工审核入口）
  | 'confirmed'     // 已确认（待入库）
  | 'ingested';     // 已入库（沉淀完成）
```

颜色与文案见 `stageLabel`（ModuleReview.tsx L101）。

### 3.3 `GroupMember`

```ts
interface GroupMember {
  doc: string;
  moduleTitle: string;
  similarity: number | null;   // null 表示自身基准
  isBaseline?: boolean;
  diff: string;                // 差异摘要
}
```

### 3.4 推荐等级 `Recommend`

```ts
type Recommend = 'high' | 'medium' | 'low';
```
颜色见 `recommendLabel`：高（emerald）/ 中（amber）/ 低（slate）。

### 3.5 入库方式建议 `suggestion`

| 值 | 文案 | 含义 |
| --- | --- | --- |
| `direct` | 直接入库 | 共性高、差异小 |
| `split` | 拆分后入库 | 行业 / 场景差异显著 |
| `hold` | 暂不入库 | 共性弱，建议持续观察 |

---

## 4. 阶段流水线 Pipeline（Card 顶部）

5 个圆形序号步骤水平排布：`identified → aggregating → pending → confirmed → ingested`，每步右侧显示 `共 N 组`。
- 点击任意一步：`setStage(s.key)` 切换主筛选
- 当前激活：背景 `bg-primary/5`，文字主色
- 步骤间使用 `w-6 h-px` 横线连接
- 卡底固定提示句：

> 候选模块组指：同一批次、相同标签、跨文档聚合并完成逐一高一致比较后形成的可复用候选集合。高一致阈值默认 ≥ 85%。

---

## 5. 列表筛选栏（Filter Bar）

工具栏元素（按从左到右）：

| 控件 | 状态字段 | 选项 |
| --- | --- | --- |
| 切换组（4 选 1） | `stage` | 全部 / 待审核 / 已确认 / 已入库（每个后挂数量） |
| 关键字搜索 | `keyword` | 在 `name / tag / templateTitle` 中匹配 |
| 行业 Select | `industry` | 全部 / 通用 / 政务信息化 / 金融银行 / 能源电力 |
| 标签 Select | `tagFilter` | 全部 / 售后服务 / 技术方案 / 商务条款 / 项目团队 / 资质证明 / 实施计划 / 业务连续性 |
| 推荐等级 | `recFilter` | 全部 / 高 / 中 / 低 |
| 高一致数量 | `highFilter` | 全部 / ≥3 / ≥5 |
| 平均相似度 | `simFilter` | 全部 / ≥85% / ≥90% |
| 更多 | — | 预留高级筛选 |

**已勾选时**右侧出现 3 枚批量动作：
- `确认入库`（emerald）：对所选执行 `ingest`
- `拆分`：批量拆分（不常用，一般单条进行）
- `驳回`（red）：对所选执行 `reject`

---

## 6. 列表表格（核心展示）

10 列：

| # | 列名 | 字段 | 备注 |
| --- | --- | --- | --- |
| 1 | 勾选框 | `checked[]` | 全选 = 当前过滤集 |
| 2 | 模块组 / 推荐模板 | `name` + `templateTitle` + `sourceDocs` + `industry` | 副行展示来源/行业 |
| 3 | 来源标签 | `#tag` | 灰色小 chip |
| 4 | 高一致指标 | `high / sameTag / total + avgSim%` | `MetricLine` + 进度条 `high/total` |
| 5 | 主要差异 | `diffSummary` | 截断 `max-w-[200px]` |
| 6 | 推荐 | `recommend` | Badge 高/中/低 |
| 7 | 版本建议 | `versionSuggest` | 文本 |
| 8 | 更新时间 | `updatedAt` 取日期部分 | 紧凑 |
| 9 | 状态 | `stageLabel[stage]` | Badge |
| 10 | 操作 | 3 枚图标按钮 | 行内快捷 |

**行内操作**（行点击进入详情，按钮 `stopPropagation()`）：

| Icon | title | onClick | 后端 |
| --- | --- | --- | --- |
| `CheckCircle2`（绿） | 确认入库 | `setConfirmAction('ingest')` | `POST /candidate-groups/{id}:ingest` |
| `Split` | 拆分 | `setSplitOpen(true)` | 见 §9 |
| `Undo2` | 退回 | `setConfirmAction('returnRetag')` | `POST /candidate-groups/{id}:return-retag` |

底部固定提示：`共 N 组候选 · 高一致阈值 ≥ 85%（仅统计高一致部分的平均相似度）` + 分页器。

---

## 7. 详情抽屉（Sheet, 760px）

打开方式：行 `onClick={setSelected(g)}`。共 6 个区段：

### 7.1 头部
- 图标 + 标题 `{name} · 候选模块组`
- 阶段 Badge + 推荐 Badge
- 描述：`推荐模板：... · 来源标签 #... · 行业`

### 7.2 组概览（Overview）
- `MetricLine`（高一致 / 同标签 / 总文档 / 高一致部分平均相似度）
- 建议入库方式 Badge（`direct / split / hold`） + 版本建议

### 7.3 操作栏（Action Bar）—— 6 枚按键

| 文案 | Icon | confirmAction key | 性质 | 后端 |
| --- | --- | --- | --- | --- |
| 确认生成标准模块 | `CheckCircle2` | `confirm` | primary | `POST /candidate-groups/{id}:confirm` |
| 拆分为两个模板 | `Split` | — 直接打开 splitOpen | dialog | 见 §9 |
| 只保留基准版本 | `FileText` | `keepBaseline` | warn | `POST /candidate-groups/{id}:keep-baseline` |
| 退回重新打标签 | `Undo2` | `returnRetag` | warn | `POST /candidate-groups/{id}:return-retag` |
| 驳回 | `XCircle` | `reject` | danger | `POST /candidate-groups/{id}:reject` |
| 入知识库 | `BookOpen` | `ingest` | success | `POST /candidate-groups/{id}:ingest` |

### 7.4 基准模块信息（Baseline）
- 卡片：基准标题 + `baselineDoc · baselinePage` + 基准摘要
- 右上角 `更换基准` 按钮 → 弹出选择列表（`PATCH /candidate-groups/{id}` `{ baselineMemberIndex: n }`）

### 7.5 组内成员表（Members）
逐一比较结果表格（4 列）：

| 列 | 内容 |
| --- | --- |
| 文档 / 模块 | `doc` + `moduleTitle` |
| 相似度 | 进度条 + 百分比；基准行显示 `—` |
| 一致性 | `基准 / 高一致 / 低一致` Badge |
| 差异摘要 | `diff` |
| — | `查看差异` ghost 按钮（跳到 Compare 页或 inline 展开） |

底部说明文字（业务方常质疑此口径）：
> 平均相似度 X% 仅统计以基准模块为参考、相似度 ≥ 85% 的高一致文档，不包含低一致噪音。

### 7.6 三栏摘要：共性 / 差异 / 不复用

3 列等宽 grid：
- 高一致共性（emerald）—— 可直接作为模板骨架
- 关键差异点（amber）—— 应转为变量占位
- 不建议复用（red）—— 不进入模板

数据源：`commons[] / diffs[] / notReuse[]`。

### 7.7 标准模块编辑区（Tabs · 5 个标签页）

入库前必填，提示 Badge `必须编辑后方可入库`。

| Tab | 字段 | 必填 |
| --- | --- | --- |
| `content` 标准正文 | 模板标题（Input） + 标准正文（Textarea, mono, 240px） | 正文必填 ★ |
| `variables` 变量占位 | 变量列表 `{{项目名称}} / {{工期天数}} / {{可用性要求}}` 等，每条含 `name / example / type` + `新增变量` 按钮 | 可空 |
| `conditions` 适用条件 | 适用行业（Input）、适用场景（Textarea）、不适用场景（Textarea） | 可空 |
| `version` 版本说明 | 版本号、版本说明、更新日期 | 推荐填 |
| `history` 操作记录 | 时间线（按 `opRecords[selectedId]` 渲染），只读 | — |

提交栏（底部边框上）：
- `保存并入库`（实色，等价于 confirm + ingest）
- `保存草稿`（外色）
- 右侧提示：`入库后将生成版本记录，可在模块知识库中查看和管理`

---

## 8. 通用确认对话框（Confirm Dialog）

控制字段：`confirmAction: 'confirm' | 'keepBaseline' | 'returnRetag' | 'reject' | 'ingest' | null`，对应配置见 `actionConfigs`（包含 `title / desc / impact[] / reasonLabel / reasonRequired / confirmText / tone`）。

布局：
1. 标题 + 描述
2. 影响对象卡（候选组名 + 标签 + 行业 + 指标）
3. 影响范围列表（来自 `cfg.impact[]`）
4. 备注 / 原因 Textarea（部分动作必填，例如 `reject / returnRetag` 必填以便审计追溯）

校验：`reasonRequired && trim().length === 0` 时提交按钮禁用。

按钮：
- `取消`：关闭对话框
- 主确认：颜色随 `tone`（primary / warn / danger / success），文案来自 `cfg.confirmText`

---

## 9. 拆分对话框（Split Dialog）—— 拆分为两个标准模板

入口：详情 `拆分为两个模板` 按钮 / 列表行内 `Split`。
布局：左右两栏（蓝/紫色调）每栏即一个新模板：

| 栏 | 用途 | 自动填充 |
| --- | --- | --- |
| 模板 A（蓝） | 政务/能源版本 | 标题 `{templateTitle}（政务版）`；正文取 `commons[0..1]`；预付款 20% / 12 月质保；驻场 1 名 |
| 模板 B（紫） | 金融版本 | 标题 `{templateTitle}（金融版）`；预付款 30% / 24 月质保；架构师须 CISSP |

每栏字段：模板标题（Input）+ 正文草案（Textarea）+ 适用条件（Textarea）+ 包含来源成员（Checkbox 列表，可选取消勾选）。

底部琥珀色提示：
> 拆分后原候选模块组将被替换为两个新的「已确认」候选，仍需进入「入知识库」步骤才会对外可用；本动作将记入操作记录。

按钮：`取消` / `确认拆分为两个模板`（`POST /candidate-groups/{id}:split`，body 含两份模板草稿）。

---

## 10. 子页面 / 抽屉 · 标签管理 Sheet（520px）

入口：顶部 `标签管理` 按钮。

每张标签卡展示：
- `#tagName` + （可选）`标准` Badge
- 别名列表：`售后 / 运维服务 / 技术服务` 等
- 覆盖统计：`覆盖 N 份文档 · M 个候选模块`
- 右上 2 枚按钮：`重命名` `合并`

底部固定提示：
> 标签合并将自动把候选模块组归并到合并后的标签下，并以当前基准模块为参考重新计算高一致指标。

> 注：本页的「标签管理」与文件解析页的「标签管理」是同一标签体系，但视角不同：文件解析端聚焦标签生成与 AI 建议，审核端聚焦合并/标准化对候选组的影响。后端建议共用同一套 `/tags` 接口。

---

## 11. 操作记录（History）数据结构

```ts
interface OpRecord {
  action: string;     // 「进入待审核」「确认生成」「拆分」...
  time: string;       // 'YYYY-MM-DD HH:mm'
  user: string;       // 操作人姓名
  detail: string;     // 详情描述
  tone: string;       // CSS 配色（emerald / amber / sky / red / slate）
}
```

覆盖动作：进入待审核、更换基准、调整标签、确认生成、拆分、只保留基准、退回重聚合、驳回、入知识库等。**前端只读、不可编辑**。

后端接口：`GET /candidate-groups/{id}/op-records`。

---

## 12. 后端接口清单（汇总）

| Method | Path | 说明 |
| --- | --- | --- |
| GET    | `/candidate-groups` | 候选组列表（支持 stage/industry/tag/recommend/high/sim/keyword 过滤 + 分页） |
| GET    | `/candidate-groups/{id}` | 详情（含 members / commons / diffs / notReuse） |
| GET    | `/candidate-groups/{id}/op-records` | 操作记录时间线 |
| PATCH  | `/candidate-groups/{id}` | 改基准、改 templateTitle / industry / variables 等 |
| POST   | `/candidate-groups/{id}:confirm` | 确认生成标准模块 |
| POST   | `/candidate-groups/{id}:keep-baseline` | 只保留基准版本 |
| POST   | `/candidate-groups/{id}:return-retag` | 退回重新打标签 |
| POST   | `/candidate-groups/{id}:reject` | 驳回（reasonRequired） |
| POST   | `/candidate-groups/{id}:ingest` | 入知识库 |
| POST   | `/candidate-groups/{id}:split` | 拆分为两个模板 |
| POST   | `/candidate-groups:batch-ingest` | 批量入库 |
| POST   | `/candidate-groups:batch-return` | 批量退回重聚合 |
| GET    | `/tags` | 全部标签 + 别名 + 覆盖统计 |
| PATCH  | `/tags/{name}` | 重命名 / 标准化 |
| POST   | `/tags:merge` | 合并标签（自动重算指标） |

---

## 13. 后端工程师注意事项

1. **每次操作必须落库为 `OpRecord`**（包含动作、用户、时间、详情）。前端的 `操作记录` Tab 直接渲染该数据，是审计核心。
2. **`reject / returnRetag` 必填原因**：前端会校验 `reasonRequired`，后端也应再校验，原因写入 `OpRecord.detail`。
3. **拆分接口（split）** 应原子操作：原候选组转入「已替换」终态；新生成两条「已确认」候选。事务失败应整体回滚。
4. **入库接口（ingest）** 触发知识库写入：在 `模块知识库` 中创建新版本，并更新 `versionSuggest → versionId` 引用。
5. **批量动作** 应支持部分失败：返回 `{ succeeded: [], failed: [{ id, reason }] }`，前端会提示「部分失败」。
6. **指标实时性**：`high / sameTag / total / avgSim` 在合并标签或更换基准后必须重算，建议异步更新（任务化）+ ETag 校验。
7. **HIGH_THRESHOLD = 80** 与文件解析页同步；建议放入系统设置。
