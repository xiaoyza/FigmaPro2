# 文件解析页面 · 详细设计与开发说明

> 文件路径：`src/app/components/pages/FileParse.tsx`
> 路由 Key：`file-parse`
> 业务定位：批量上传文档 → 解析 → 模块标签化 → 同标签逐一比较 → 高一致识别 → 提交审核

本文档面向后端 / 前端 / 联调工程师，详细说明本页所有按键、显示内容、状态流转、子页面以及对应后端接口契约。所有字段命名、状态枚举、阈值口径与代码完全一致。

---

## 1. 顶层信息

| 项 | 值 |
| --- | --- |
| 页面标题 | `文件解析 · 批次工作台` |
| 页面副标题 | `批量上传 → 文档解析 → 模块标签化 → 同标签逐一比较 → 高一致模块识别 → 提交审核` |
| 高一致阈值常量 | `HIGH_THRESHOLD = 80`（百分比，前后端必须保持一致） |
| 当前批次示例 | `国网华东云平台服务采购 · 批次 #BP-2026-041801` |
| 支持文件格式（MVP） | `PDF`、`Word(.docx)`；PPT / TXT / Markdown 标注「后续支持」并禁用 |

---

## 2. PageHeader 顶部按键（actions 区）

按从左到右顺序：

| 序号 | 按键文案 | Icon | 功能说明 | 触发动作 / 状态 | 对应后端接口（建议） |
| --- | --- | --- | --- | --- | --- |
| 1 | 上传文件 | `Upload` | 打开本地文件选择器，支持多选；隐藏 `<input>` 限定 `accept=".pdf,.doc,.docx"` | `openFilePicker()` → 调用 `fileInputRef.current.click()` | `POST /batches/{batchId}/files`（multipart） |
| 2 | 开始解析 | `Sparkles` | 对当前批次内所有 `uploading / draft` 文档触发解析 | 设置批次状态：`draft → parsing` | `POST /batches/{batchId}/parse:start` |
| 3 | 标签管理 | `Settings2` | 打开右侧标签管理 Sheet（详见 §7） | `setTagManagerOpen(true)` | 内部数据，结合 `GET /batches/{id}/tags` |
| 4 | 模块比对 | `Target` / `Loader2`（处理中） | 启动跨文档模块比对任务，弹出进度对话框 | `handleStartComparison()`；`comparisonStatus === 'processing'` 时禁用 | 详见 `MODULE_COMPARISON_API.md`（已交付） |
| 5 | 导出 JSON | `Download` | 导出当前批次的解析结果（文档/模块/标签）为 JSON | `handleExportJSON()` 浏览器端落盘 | `GET /batches/{id}/export?format=json` |
| 6 | 提交审核 | `Send`（实色） | 将批次内所有「待审核」候选组提交至 `模块审核` 页面 | 批次状态：`wait_submit → submitted` | `POST /batches/{batchId}/review:submit` |

> 【重要】「模块比对」按钮在进行中显示 `Loader2 + 比对进行中...` 文案，且 `disabled = true`，防止重复触发。

---

## 3. 顶部批次概览卡（Batch Overview Card）

显示一组关键统计与流水线进度。**所有数字必须由后端返回**：

| 显示项 | 字段名 | 说明 |
| --- | --- | --- |
| 批次名称 | `batchName` | `国网华东云平台服务采购 · 批次 #BP-2026-041801` |
| 批次状态 Badge | `batchStatus` | 枚举见 §4 |
| 文档总数 | `total` | `fileList.length` |
| 已解析 | `parsed` | `status === "done"` 的数量（emerald） |
| 解析中 | `parsing` | `status === "parsing"` 的数量（violet） |
| 已识别模块 | `modules` | `Σ file.modules`（blue） |
| 候选组 | `groups` | 跨文档聚合后已生成的候选模块组数量（indigo） |
| 待审核 | `reviewing` | 候选组中状态为 `pending` 的数量（amber） |

**链路可视化（6 步流水线）**：批量上传 → 文档解析 → 模块标签化 → 同标签逐一比较 → 高一致模块识别 → 提交审核。各步状态：`ok=true` 绿色已完成；`active=true` 主色当前；其余灰色。

---

## 4. 批次状态枚举 `BatchStatus`

```ts
type BatchStatus =
  | "draft"          // 草稿：批次创建中，尚未开始解析
  | "parsing"        // 解析中：正在解析文档并提取模块
  | "wait_aggregate" // 待聚合：文档解析完成，等待生成候选组
  | "aggregating"    // 聚合中：正在进行跨文档聚合与高一致识别
  | "wait_submit"    // 待提交审核：候选组已生成，等待提交审核
  | "submitted"      // 已提交审核：候选组已进入审核流程
  | "partial_failed" // 部分失败：部分文档解析失败，需要重试
```

每个状态对应文案、配色、描述见 `batchStatusTone`（FileParse.tsx 第 174 行）。

---

## 5. 三栏主体（Grid `300px / 1fr / 340px`）

### 5.1 左栏 · 文档列表（Document List）

**头部**：
- 标题 `文档列表` + 显示 `已过滤数 / 总数`
- 已勾选时：右上角显示 `已选 N`

**筛选**（两组下拉，h=7）：
- 状态：`全部状态 / 上传中 / 解析中 / 已完成 / 失败`（对应 `FileStatus`）
- 类型：`PDF / Word`（启用） + `PPT / TXT / Markdown`（disabled，标记「后续支持」）

**上传区**（虚线框）：
- 支持点击 + 拖拽（`onDrop / onDragOver / onDragLeave`），拖入时主色高亮 + scale-1.01
- 提示文案：`点击或拖拽上传` / 拖入时变 `松开即可上传`
- 副提示：`支持格式：PDF、Word（.docx）· PPT / TXT / Markdown 后续支持`

**列表项（`BatchFile`）**：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 主键 |
| `code` | string | 文档代号 `文档A / 文档B ...` |
| `name` | string | 文件名（含扩展名） |
| `size` | string | 已格式化（`8.4 MB`） |
| `type` | `pdf \| word \| ppt \| txt \| md` | 控制图标与配色 |
| `status` | `FileStatus` | 见下 |
| `progress` | number | 0–100，仅 `uploading / parsing` 显示进度条 |
| `pages` | number | 页数（解析后填充） |
| `modules` | number | 已识别模块数 |
| `tags` | number | 已识别标签数 |
| `time` | string | 上传/解析时间 `HH:mm` |
| `aggregated` | boolean | 是否参与了跨文档聚合，true 时显示蓝色 `已聚合` Badge |
| `warn` | string? | 失败原因（仅 `failed` 显示，附带「重试」按钮） |

**FileStatus 枚举**：`uploading / parsing / done / failed`（颜色见 `statusTone` L160）。

**项交互**：
- 单击行：`setActiveFileId(f.id)`，左侧显示 2px 主色边
- 行内 Checkbox：进入 `selectedFiles` 多选集
- 失败行内的「重试」按钮：调用 `POST /files/{id}/parse:retry`

### 5.2 中栏 · 当前文档详情（Current File Detail）

**Header**：图标 + 文档代号 + 文件名 + 状态 Badge；副行 `N 页 · X MB · 提取模块 N 个 · 识别标签 N 个`。

右侧两枚小按钮：
- `查看原文`：在线预览 PDF / Word（`GET /files/{id}/preview`）
- `导出 JSON`：单文档导出（`GET /files/{id}/export?format=json`）

**Tabs（`middleTab`）四个标签页**：

| value | 文案 | 内容 |
| --- | --- | --- |
| `summary` | 摘要 | AI 摘要正文 + 长度切换（`300 / 500 / 自定义`，对应字符数） + 「重新生成」按钮 |
| `toc` | 目录 | 文档章节树（递归展示） |
| `modules` | 模块 | 解析后的 `ParsedModule[]`，每行附四个 ghost 操作按钮：修改标签 / 合并模块 / 拆分模块 / 标记忽略 |
| `locate` | 定位 | 在 PDF 原文上定位某模块；附「上一模块 / 下一模块 / 跳转 PDF 原文」 |

**Modules Tab 行内按钮**：

| Icon | title | 行为 | 后端接口 |
| --- | --- | --- | --- |
| `Pencil` | 修改标签 | 打开模块详情抽屉（§8） | `PATCH /modules/{id}` |
| `Merge` | 合并模块 | 选择目标模块合并 | `POST /modules:merge` |
| `Split` | 拆分模块 | 选择拆分点 | `POST /modules/{id}:split` |
| `EyeOff` | 标记忽略 | 排除该模块进入聚合 | `PATCH /modules/{id}` `{ ignored: true }` |

### 5.3 右栏 · 标签池 / 聚合结果（Tag Pool）

- 头部 `标签池 · 聚合结果` + 指标说明 Tooltip + 计数
- 搜索框：`tagSearch`
- 状态切换 Tab（5 选 1）：`全部 / 待聚合 / 已聚合 / 待审核 / 已确认`（对应 `TagStatus`）

**TagCard 字段（每行）**：

| 字段 | 含义 |
| --- | --- |
| `name` | 标签名称（`#技术方案`） |
| `aiGenerated` | true 时展示紫色 `AI 新增` Badge |
| `standard` | true 时展示蓝色 `标准` Badge |
| `moduleCount` | 模块数量 |
| `sameTag` | 含此标签的文档数（同标签数）|
| `totalDocs` | 当前批次文档总数 |
| `high` | 以当前选中文档为基准，高一致文档数 |
| `avgSim` | 高一致部分平均相似度（%） |
| `status` | `pending / aggregated / reviewing / confirmed` |
| `note` | 系统点评 |

**点击一行**：`handleOpenAlign(tagName)` → 切换下半区「同标签对齐比对区」聚焦到该标签，并把 `alignModuleId` 设为当前文档下该标签的第一个模块。

---

## 6. 下半区 · 同标签对齐比对区（Align Compare）

三栏布局 `340px / 1fr / 320px`。

### 6.1 左：当前基准模块（Baseline）

- 顶部标题 `当前基准模块` + 星标
- 卡片显示：所属文档代号 + 文件名、模块名、标签 Badge、页码 `pageRange`、摘要
- 底部 4 项指标：高一致 / 同标签 / 总文档（三个迷你统计块）+ 高一致部分平均相似度

### 6.2 中：逐一比对结果表格（AlignItem[]）

| 列 | 字段 | 说明 |
| --- | --- | --- |
| 对比文档 | `fileCode + fileName` | 对端文档 |
| 对比模块 | `moduleName` | 对端模块名 |
| 相似度 | `similarity` | 进度条 + 百分比；`>= HIGH_THRESHOLD` 绿色，否则琥珀 |
| 结论 | 自动算 | `高一致 / 低一致` Badge |
| 差异摘要 | `diffSummary` | 文本摘要 |
| 操作 | — | `查看差异`（ghost）跳转差异详情 |

底部说明：明确「平均相似度仅统计高一致项」（避免业务方误解）。

**头部按键**：
- `重新计算`：以当前基准模块为参考重算所有相似度（`POST /modules/{baselineId}:recompute-align`）
- `筛选`：在结果表内进一步过滤（按结论 / 文档 / 相似度区间）

### 6.3 右：AI 提炼 + 操作（Action Panel）

- 高一致共性内容（绿块）
- 主要差异点（琥珀块）
- 建议生成候选模块组（主色块）+ 推荐模板名称
- 4 枚操作按钮（2×2 网格）：
  - `生成候选组`（实色，`POST /candidate-groups`）
  - `提交审核`（外色，提交至 ModuleReview 页）
  - `重点关注`（外色，标星）
  - `重新打标签`（灰，回到标签池重选）

---

## 7. 子页面 / 抽屉 · 标签管理 Sheet（720px）

> 入口：顶部「标签管理」按键。`tagManagerOpen` 控制开关。

### 7.1 头部
- 标题 `标签管理`
- 描述：说明可重命名 / 合并近义 / 标记标准 / 删除等

### 7.2 内容区
- 顶部一栏：合并建议 + `应用归并` `忽略` 按钮（系统智能建议）
- 搜索框 + `新增` 按钮
- 标签卡片列表（基于 `tagPool: TagCard[]`），每张卡片右侧 4 个图标按钮：

| Icon | title | Handler | 行为 | 后端 |
| --- | --- | --- | --- | --- |
| `Pencil` | 重命名 | `handleRenameTag` | 打开重命名 Dialog | `PATCH /tags/{name}` |
| `Merge` | 合并相近 | `handleMergeTag` | 打开合并 Dialog（选目标标签） | `POST /tags:merge` |
| `Check` | 标记为标准 | `handleMarkAsStandard` | 设 `standard=true, aiGenerated=false, status='confirmed'`；已是标准时禁用 | `PATCH /tags/{name}` |
| `X` | 删除 | `handleDeleteTag` | `confirm()` 后从池中移除（关联模块将失去标签） | `DELETE /tags/{name}` |

### 7.3 三个 Dialog 子组件

**重命名 Dialog**（`renameDialogOpen`）
- 显示：当前标签名（只读）+ 新名称 Input
- 校验：新名称不能为空（`renameNewName.trim()`）
- 确认 → `confirmRenameTag()`

**合并 Dialog**（`mergeDialogOpen`）
- 显示：源标签（只读）+ 目标标签 Select（排除自身）
- 提示：合并后模块数累加，覆盖文档取较大值
- 确认 → `confirmMergeTag()`

**新增 Dialog**（`addTagDialogOpen`）
- 输入新标签名
- 默认创建为 `aiGenerated=false, standard=false, status='pending'`，统计字段全部为 0
- 确认 → `confirmAddTag()`

### 7.4 底部
- `保存变更` 按钮：批量提交所有标签管理操作（`POST /batches/{id}/tags:save`）

---

## 8. 子页面 / 抽屉 · 模块详情 Sheet（480px）

> 入口：模块行 `Pencil` 修改标签按钮。`moduleDetail` 持有目标 `ParsedModule`。

显示内容：
- 模块标题 + 页码 + 置信度（`confidence%`）
- 当前标签 Badge
- `替换为` 区域：可选择新标签
- 「保存」「取消」两枚按钮

后端：`PATCH /modules/{moduleId}` `{ tag: newTag }`。

---

## 9. 子页面 / 对话框 · 模块比对进度（Module Comparison Dialog）

> 入口：顶部「模块比对」按键。详细接口契约见已交付的 `MODULE_COMPARISON_API.md`。

显示内容（受控状态）：

| 状态字段 | 含义 |
| --- | --- |
| `comparisonTaskId` | 任务 ID（启动后由后端返回） |
| `comparisonStatus` | `'idle' \| 'processing' \| 'completed' \| 'failed' \| 'cancelled'` |
| `comparisonProgress` | 0–100 |
| `comparisonCurrentTag` | 当前正在比对的标签 |
| `comparisonProcessed` | 已完成模块对数 |
| `comparisonTotal` | 模块对总数 |
| `comparisonEstimatedSeconds` | 预估剩余秒数 |

底部按键：
- 进行中：`取消` `handleCancelComparison()` + `最小化` `handleMinimizeComparison()`
- 完成 / 失败：`关闭` + `查看结果` 跳转
- 进行中关闭对话框等于最小化（任务继续在后台执行）

---

## 10. 状态机摘要

```
[文档级]
uploading → parsing → done
                 ↘  failed → (retry) → parsing

[标签级]
pending → aggregated → reviewing → confirmed

[批次级]
draft → parsing → wait_aggregate → aggregating → wait_submit → submitted
                                              ↘ partial_failed
```

---

## 11. 推荐后端接口清单（汇总）

| Method | Path | 说明 |
| --- | --- | --- |
| POST | `/batches` | 新建批次 |
| POST | `/batches/{batchId}/files` | 多文件上传 |
| POST | `/files/{id}/parse:retry` | 重试解析 |
| POST | `/batches/{batchId}/parse:start` | 开始解析 |
| GET  | `/batches/{batchId}` | 拉批次概览 + 状态 + 统计 |
| GET  | `/batches/{batchId}/files` | 文档列表（支持 status/type 过滤） |
| GET  | `/files/{id}` | 单文档详情（含 summary / toc / modules） |
| GET  | `/files/{id}/preview` | 在线预览原文 |
| GET  | `/files/{id}/export?format=json` | 单文档导出 |
| GET  | `/batches/{id}/export?format=json` | 批次导出 |
| GET  | `/batches/{id}/tags` | 标签池 |
| PATCH| `/tags/{name}` | 重命名 / 标准化 |
| POST | `/tags:merge` | 合并标签 |
| DELETE| `/tags/{name}` | 删除标签 |
| POST | `/batches/{id}/tags:save` | 批量保存标签变更 |
| PATCH| `/modules/{id}` | 改标签 / 标记忽略 |
| POST | `/modules:merge` | 合并模块 |
| POST | `/modules/{id}:split` | 拆分模块 |
| POST | `/modules/{baselineId}:recompute-align` | 重算逐一比对 |
| POST | `/candidate-groups` | 生成候选组 |
| POST | `/comparison-tasks` 等 | 见 `MODULE_COMPARISON_API.md` |
| POST | `/batches/{batchId}/review:submit` | 提交审核 |

---

## 12. 给后端工程师的注意事项

1. **`HIGH_THRESHOLD = 80` 必须前后端常量一致**，并允许在系统设置中调整。
2. **「高一致部分平均相似度」**：仅对相似度 ≥ 阈值的项求平均，**不能对全部项求平均**，否则与 UI 文案矛盾（详见 §6.2 表格底部说明）。
3. **逐一比较是以基准模块为参考**：基准模块是当前选中文档（`activeFileId`）+ 当前选中模块（`alignModuleId`）。基准切换会引起所有 `high / avgSim` 数字变化。
4. **批次状态机不可逆**：`submitted` 后只能由审核页驱动后续状态。
5. **模块比对任务**与文档解析是独立任务，可并行；二者都使用任务化、可取消、可最小化的模式。
6. **导出 JSON** 必须包含 `batch / files / modules / tags / candidateGroups` 五段，方便审核页与知识库重放。
