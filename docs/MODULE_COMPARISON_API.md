# 模块比对功能 - 前后端接口设计文档

## 功能概述

模块比对功能用于在完成标签管理后，对批次内所有文档的模块进行**同标签逐一比对**，计算相似度。该功能为长耗时异步任务，需要实时进度反馈。

---

## 业务流程

```
用户点击"模块比对" 
  ↓
前端调用启动接口，获得 taskId
  ↓
前端打开进度弹窗，每秒轮询进度
  ↓
后端异步执行比对任务
  ↓
前端实时更新进度条、当前标签、预估时间
  ↓
任务完成后显示结果摘要
  ↓
用户可查看详细结果或关闭弹窗
```

---

## API 接口设计

### 1. 启动模块比对任务

**接口路径**
```
POST /api/batches/{batchId}/module-comparison/start
```

> **注意**：路径使用 `/api/batches/{batchId}`（复数batches），与主文档保持一致。

**请求参数**
```typescript
{
  tagIds?: string[];        // 可选：指定要比对的标签ID列表，不传则比对所有标签
  includeFiles?: string[];  // 可选：指定要比对的文档ID列表，不传则所有文档
}
```

**响应示例**
```json
{
  "taskId": "task_1746105600123",
  "status": "processing",
  "totalTags": 12,
  "totalPairs": 120,
  "message": "模块比对任务已启动"
}
```

**响应字段说明**
- `taskId`: 任务唯一标识，用于后续查询进度
- `status`: 任务状态（固定为 `processing`）
- `totalTags`: 预计处理的标签数量
- `totalPairs`: 预计比对的模块对数量
- `message`: 提示信息

**错误响应**
```json
{
  "error": "BATCH_NOT_FOUND",
  "message": "批次不存在或已删除"
}
```

---

### 2. 查询比对进度

**接口路径**
```
GET /api/batches/{batchId}/module-comparison/{taskId}/progress
```

**响应示例（进行中）**
```json
{
  "taskId": "task_1746105600123",
  "status": "processing",
  "progress": 45,
  "currentTag": "技术方案",
  "processedPairs": 54,
  "totalPairs": 120,
  "estimatedSeconds": 28,
  "startTime": "2026-05-01T10:24:35Z"
}
```

**响应示例（已完成）**
```json
{
  "taskId": "task_1746105600123",
  "status": "completed",
  "progress": 100,
  "currentTag": "",
  "processedPairs": 120,
  "totalPairs": 120,
  "estimatedSeconds": 0,
  "startTime": "2026-05-01T10:24:35Z",
  "completedTime": "2026-05-01T10:26:18Z",
  "results": {
    "batchId": "batch_20260501_001",
    "taskId": "task_1746105600123",
    "completedAt": "2026-05-01T10:26:18Z",
    "tagComparisons": [
      {
        "tagId": "tag_001",
        "tagName": "技术方案",
        "modules": [
          {
            "moduleId": "mA-1",
            "fileId": "f1",
            "fileName": "国网云平台-招标文件正文.pdf",
            "moduleName": "第三章 · 总体技术方案",
            "contentPreview": "双活数据中心 + 云原生微服务..."
          },
          {
            "moduleId": "mB-2",
            "fileId": "f2",
            "fileName": "中国移动集采-技术需求.docx",
            "moduleName": "技术架构设计方案",
            "contentPreview": "基于容器化的云原生架构..."
          }
        ],
        "similarityMatrix": [
          {
            "moduleAId": "mA-1",
            "moduleBId": "mB-2",
            "similarity": 92,
            "diffSummary": "整体架构一致，但扩展性指标存在差异"
          },
          {
            "moduleAId": "mA-1",
            "moduleBId": "mC-1",
            "similarity": 88,
            "diffSummary": "技术栈相同，但云原生实现细节不同"
          }
        ],
        "avgSimilarity": 90
      }
    ],
    "summary": {
      "totalTags": 12,
      "totalPairs": 120,
      "averageSimilarity": 85,
      "highSimilarityPairs": 78
    }
  }
}
```

**响应字段说明**
- `status`: 任务状态
  - `processing`: 进行中
  - `completed`: 已完成
  - `failed`: 失败
  - `cancelled`: 已取消
- `progress`: 完成百分比（0-100）
- `currentTag`: 当前正在处理的标签名称
- `processedPairs`: 已完成的比对对数
- `totalPairs`: 总比对对数
- `estimatedSeconds`: 预估剩余时间（秒）
- `results`: 完成后返回的结果对象（仅 `status=completed` 时返回）

**错误响应**
```json
{
  "error": "TASK_NOT_FOUND",
  "message": "任务不存在或已过期"
}
```

---

### 3. 取消比对任务

**接口路径**
```
POST /api/batches/{batchId}/module-comparison/{taskId}/cancel
```

**响应示例**
```json
{
  "success": true,
  "message": "任务已取消"
}
```

**错误响应**
```json
{
  "success": false,
  "error": "TASK_ALREADY_COMPLETED",
  "message": "任务已完成，无法取消"
}
```

---

## 数据结构定义

### ModuleComparisonResult（比对结果）
```typescript
interface ModuleComparisonResult {
  batchId: string;              // 批次ID
  taskId: string;               // 任务ID
  completedAt: string;          // 完成时间（ISO 8601）
  tagComparisons: TagComparison[];  // 各标签的比对结果
  summary: {
    totalTags: number;          // 总标签数
    totalPairs: number;         // 总比对对数
    averageSimilarity: number;  // 平均相似度
    highSimilarityPairs: number; // 高相似度对数（>=80%，与前端HIGH_THRESHOLD保持一致）
  };
}
```

### TagComparison（单个标签的比对结果）
```typescript
interface TagComparison {
  tagId: string;                // 标签ID
  tagName: string;              // 标签名称
  modules: ModuleInTag[];       // 该标签下的所有模块
  similarityMatrix: SimilarityPair[];  // 相似度矩阵
  avgSimilarity: number;        // 该标签下的平均相似度
}
```

### ModuleInTag（标签内的模块）
```typescript
interface ModuleInTag {
  moduleId: string;             // 模块ID
  fileId: string;               // 所属文件ID
  fileName: string;             // 所属文件名称
  moduleName: string;           // 模块名称
  contentPreview: string;       // 内容预览（前200字符）
}
```

### SimilarityPair（相似度对）
```typescript
interface SimilarityPair {
  moduleAId: string;            // 模块A的ID
  moduleBId: string;            // 模块B的ID
  similarity: number;           // 相似度（0-100）
  diffSummary?: string;         // 差异摘要（可选）
}
```

---

## 前端实现要点

### 1. 轮询策略
- 任务启动后，前端每 **1 秒** 调用一次进度接口
- 收到 `status=completed/failed/cancelled` 后停止轮询
- 用户关闭弹窗但任务未完成时，轮询继续（后台执行）
- 组件卸载时清理定时器，避免内存泄漏

### 2. 用户体验优化
- **进度条**：显示 `progress` 百分比
- **当前标签**：显示 `currentTag`，让用户知道当前处理到哪里
- **统计信息**：显示 `processedPairs / totalPairs`
- **预估时间**：显示 `estimatedSeconds`，格式化为"剩余 X 秒"
- **最小化**：用户可关闭弹窗，任务继续后台运行
- **取消**：提供取消按钮，调用取消接口
- **完成后**：显示结果摘要，提供"查看详细结果"入口

### 3. 错误处理
- 网络异常：自动重试 3 次，超时后提示用户
- 任务失败：显示失败原因，提供"重新开始"按钮
- 任务取消：显示取消提示，提供"重新开始"按钮

---

## 后端实现要点

### 1. 异步任务设计
- 使用任务队列（如 Redis Queue、Celery、Bull）管理长耗时任务
- 每个任务分配唯一 `taskId`
- 任务状态存储在 Redis 中，设置过期时间（如 1 小时）

### 2. 进度计算
```python
# 伪代码示例
total_tags = len(tags)
total_pairs = sum(len(tag.modules) * (len(tag.modules) - 1) / 2 for tag in tags)
processed_pairs = 0

for i, tag in enumerate(tags):
    modules = tag.modules
    for j in range(len(modules)):
        for k in range(j + 1, len(modules)):
            similarity = calculate_similarity(modules[j], modules[k])
            save_similarity_result(modules[j].id, modules[k].id, similarity)
            processed_pairs += 1
            
            # 更新进度
            progress = int((processed_pairs / total_pairs) * 100)
            update_task_progress(task_id, progress, tag.name, processed_pairs)
```

### 3. 相似度算法（建议）
- **文本预处理**：去除标点、停用词，分词
- **向量化**：TF-IDF 或 BERT 词嵌入
- **相似度计算**：余弦相似度（Cosine Similarity）
- **阈值定义**：
  - ≥ 90%：极高相似度（几乎一致）
  - 80-89%：高相似度（>=80%为高一致）
  - 60-79%：中等相似度
  - < 60%：低相似度

### 4. 性能优化
- **批量计算**：使用向量化计算，避免逐对遍历
- **并行处理**：多线程/多进程处理不同标签
- **缓存**：相同模块对的相似度结果缓存
- **增量计算**：若模块内容未变化，复用历史结果

---

## 测试用例

### 正常流程
1. 用户点击"模块比对"
2. 前端调用 `POST /api/batches/{batchId}/module-comparison/start`
3. 后端返回 `taskId` 和 `totalPairs`
4. 前端每秒调用 `GET /api/batches/{batchId}/module-comparison/{taskId}/progress`
5. 后端返回实时进度 `{ progress: 45, currentTag: "技术方案", ... }`
6. 任务完成后，后端返回 `{ status: "completed", results: {...} }`
7. 前端显示完成提示和结果摘要

### 异常流程
1. **取消任务**：用户点击"取消"，前端调用取消接口，任务终止
2. **任务失败**：后端处理异常，返回 `{ status: "failed" }`，前端提示重试
3. **网络中断**：前端检测到轮询失败，自动重试 3 次后提示用户

---

## 前端代码位置

- **组件文件**：`/src/app/components/pages/FileParse.tsx`
- **状态管理**：第 299-308 行
- **启动函数**：`handleStartComparison()`（第 507 行）
- **轮询函数**：`startComparisonPolling(taskId)`（第 521 行）
- **取消函数**：`handleCancelComparison()`（第 576 行）
- **进度弹窗**：第 1822-1961 行

---

## 注意事项

1. **任务过期**：后端应设置任务结果的过期时间（建议 1 小时），避免占用过多存储
2. **并发控制**：同一批次同时只能有一个比对任务运行
3. **数据一致性**：比对过程中若批次数据发生变化（如删除文档），需要处理数据不一致情况
4. **日志记录**：记录任务启动、进度更新、完成/失败的日志，便于排查问题
5. **API 限流**：防止前端异常导致的高频轮询，建议设置 1 秒最多 1 次请求

---

## 后续扩展

1. **WebSocket 推送**：替代轮询，实时推送进度更新
2. **结果可视化**：在前端展示相似度热力图、聚类分析
3. **导出报告**：支持导出比对结果为 Excel/PDF 报告
4. **历史记录**：保存历史比对结果，支持查看历史版本
5. **智能推荐**：基于相似度结果，推荐最佳模板组合

---

## 联系方式

如有疑问或需要调整接口设计，请联系前端团队。
