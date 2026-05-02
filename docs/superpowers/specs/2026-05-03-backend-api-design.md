# 投标标书智能助手 - 后端 API 设计

> 日期：2026-05-03
> 范围：后端 REST API
> 技术栈：Python 3.11 + FastAPI + PostgreSQL 15

---

## 1. 概述

### 1.1 系统定位

投标标书智能助手后端，为前端提供 RESTful API，支持：
- 批次管理
- 文件上传与解析
- 标签管理
- 模块比对
- 候选模块组审核

### 1.2 技术栈

| 项目 | 选择 |
|------|------|
| 语言 | Python 3.11 |
| 框架 | FastAPI |
| 数据库 | PostgreSQL 15 |
| ORM | SQLAlchemy 2.0 (async) + Alembic |
| AI | GLM/MiniMax (OpenAI 兼容 API) |
| 文件存储 | 本地磁盘 `./uploads/` |
| 部署 | Docker + Docker Compose |

### 1.3 高一致阈值

```python
HIGH_THRESHOLD = 80  # 与前端 types/index.ts:3 保持一致
```

---

## 2. 数据库设计

### 2.1 ER 关系图

```
batches (批次)
  │
  ├── batch_files (文件)  1:N
  │     └── parsed_modules (模块)  1:N
  │           └── module_tags (模块标签) M:N
  ├── tags (标签)  1:N
  │     └── tag_stats (标签统计)  1:1
  └── candidate_groups (候选模块组)  1:N
        └── op_records (操作记录)  1:N
```

### 2.2 表结构

#### batches - 批次表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| name | VARCHAR(500) | 批次名称 |
| status | VARCHAR(50) | draft/parsing/wait_aggregate/aggregating/wait_submit/submitted/partial_failed |
| total_docs | INT | 总文档数 |
| parsed | INT | 已解析数 |
| parsing | INT | 解析中数 |
| modules | INT | 模块数 |
| groups_count | INT | 候选组数量 |
| reviewing | INT | 待审核数 |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

#### batch_files - 文件表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| batch_id | UUID FK | 关联批次 |
| code | VARCHAR(20) | 文档代码，如"文档A" |
| name | VARCHAR(500) | 文件名 |
| size | VARCHAR(50) | 文件大小 |
| file_type | VARCHAR(20) | pdf/word/ppt/txt/md |
| status | VARCHAR(50) | uploading/parsing/done/failed |
| progress | INT | 进度 0-100 |
| pages | INT | 页数 |
| module_count | INT | 模块数 |
| tag_count | INT | 标签数 |
| aggregated | BOOLEAN | 是否参与聚合 |
| warn | TEXT | 失败原因 |
| file_path | VARCHAR(1000) | 存储路径 |
| created_at | TIMESTAMP | 创建时间 |

#### parsed_modules - 解析模块表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| file_id | UUID FK | 关联文件 |
| name | VARCHAR(500) | 模块名称 |
| module_type | VARCHAR(100) | 模块类型 |
| page_range | VARCHAR(50) | 页码范围，如"P23-P58" |
| summary | TEXT | AI 生成的摘要 |
| confidence | FLOAT | 置信度 0-100 |
| ignored | BOOLEAN | 是否忽略 |
| created_at | TIMESTAMP | 创建时间 |

#### tags - 标签表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| batch_id | UUID FK | 关联批次 |
| name | VARCHAR(200) | 标签名称 |
| ai_generated | BOOLEAN | 是否 AI 生成 |
| is_standard | BOOLEAN | 是否标准标签 |
| status | VARCHAR(50) | pending/aggregated/reviewing/confirmed |
| note | TEXT | 备注 |
| UNIQUE | (batch_id, name) | 唯一约束 |

#### tag_stats - 标签统计表（反范式优化）

| 字段 | 类型 | 说明 |
|------|------|------|
| tag_id | UUID FK | 关联标签 |
| module_count | INT | 模块数量 |
| same_tag | INT | 覆盖文档数 |
| total_docs | INT | 总文档数 |
| high_count | INT | 高一致数量 (>=80%) |
| avg_similarity | FLOAT | 高一致平均相似度 |

#### candidate_groups - 候选模块组表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| batch_id | UUID FK | 关联批次 |
| name | VARCHAR(500) | 组名称 |
| template_title | VARCHAR(500) | 模板标题 |
| tag | VARCHAR(200) | 标签 |
| industry | VARCHAR(200) | 行业 |
| high_count | INT | 高一致数量 |
| same_tag | INT | 同标签数 |
| total_count | INT | 总文档数 |
| avg_similarity | FLOAT | 平均相似度 |
| source_docs | INT | 来源文档数 |
| diff_summary | TEXT | 差异摘要 |
| recommend | VARCHAR(20) | high/medium/low |
| version_suggest | VARCHAR(500) | 版本建议 |
| stage | VARCHAR(50) | identified/aggregating/pending/confirmed/ingested |
| baseline_doc | VARCHAR(500) | 基准文档 |
| baseline_title | VARCHAR(500) | 基准模块标题 |
| baseline_page | VARCHAR(50) | 基准页码 |
| baseline_summary | TEXT | 基准摘要 |
| baseline_module_id | UUID FK | 基准模块 |
| members | JSONB | 组成员 |
| commons | TEXT[] | 共性内容 |
| diffs | TEXT[] | 差异点 |
| not_reuse | TEXT[] | 不复用原因 |
| suggestion | VARCHAR(20) | direct/split/hold |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

#### op_records - 操作记录表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| group_id | UUID FK | 关联候选组 |
| action | VARCHAR(100) | 操作类型 |
| time | TIMESTAMP | 操作时间 |
| user_name | VARCHAR(200) | 操作人 |
| detail | TEXT | 详情描述 |
| reason | TEXT | 原因（驳回/退回必填） |
| tone | VARCHAR(50) | 颜色标识 |

### 2.3 索引

```sql
CREATE INDEX idx_files_batch ON batch_files(batch_id);
CREATE INDEX idx_modules_file ON parsed_modules(file_id);
CREATE INDEX idx_tags_batch ON tags(batch_id);
CREATE INDEX idx_candidate_groups_batch ON candidate_groups(batch_id);
CREATE INDEX idx_candidate_groups_stage ON candidate_groups(stage);
CREATE INDEX idx_op_records_group ON op_records(group_id);
```

---

## 3. API 路径设计

### 3.1 路径规范

- 使用标准 REST 风格，**不使用冒号路径**
- 路径参数使用 `{id}` 风格
- 集合操作使用复数形式

### 3.2 API 清单

#### 批次 Batch

| 方法 | 路径 | 功能 |
|------|------|------|
| GET | `/api/batches/{batchId}` | 获取批次详情 |
| GET | `/api/batches/{batchId}/files` | 获取文件列表 |
| POST | `/api/batches/{batchId}/files` | 上传文件 (form-data) |
| GET | `/api/batches/{batchId}/tags` | 获取标签池 |
| POST | `/api/batches/{batchId}/parse/start` | 开始解析 |
| POST | `/api/batches/{batchId}/review/submit` | 提交审核 |
| GET | `/api/batches/{batchId}/export?format=json` | 导出 JSON |

#### 文件 File

| 方法 | 路径 | 功能 |
|------|------|------|
| POST | `/api/files/{fileId}/parse/retry` | 重试解析 |
| GET | `/api/files/{fileId}/preview` | 文件预览 |
| GET | `/api/files/{fileId}/export` | 导出文件 JSON |

#### 比对 Comparison

| 方法 | 路径 | 功能 |
|------|------|------|
| POST | `/api/batches/{batchId}/module-comparison/start` | 开始比对 |
| GET | `/api/batches/{batchId}/module-comparison/{taskId}/progress` | 轮询进度 |
| POST | `/api/batches/{batchId}/module-comparison/{taskId}/cancel` | 取消比对 |
| POST | `/api/modules/{moduleId}/recompute-align` | 重新计算对齐 |

#### 标签 Tag

| 方法 | 路径 | 功能 |
|------|------|------|
| PATCH | `/api/tags/{tagName}` | 重命名标签 |
| POST | `/api/tags/merge` | 合并标签 |
| DELETE | `/api/tags/{tagName}` | 删除标签 |
| POST | `/api/batches/{batchId}/tags/save` | 保存标签 |

#### 模块 Module

| 方法 | 路径 | 功能 |
|------|------|------|
| PATCH | `/api/modules/{moduleId}` | 更新模块 |
| POST | `/api/modules/merge` | 合并模块 |
| POST | `/api/modules/{moduleId}/split` | 拆分模块 |

#### 候选模块组 CandidateGroup

| 方法 | 路径 | 功能 |
|------|------|------|
| GET | `/api/candidate-groups` | 候选组列表 |
| GET | `/api/candidate-groups/{id}` | 候选组详情 |
| POST | `/api/candidate-groups` | 创建候选组 |
| POST | `/api/candidate-groups/{id}/confirm` | 确认生成 |
| POST | `/api/candidate-groups/{id}/keep-baseline` | 保留基准 |
| POST | `/api/candidate-groups/{id}/return-retag` | 退回重聚合 |
| POST | `/api/candidate-groups/{id}/reject` | 驳回 |
| POST | `/api/candidate-groups/{id}/ingest` | 入知识库 |
| POST | `/api/candidate-groups/{id}/split` | 拆分 |
| POST | `/api/candidate-groups/batch-ingest` | 批量入库 |
| POST | `/api/candidate-groups/batch-return` | 批量退回 |
| GET | `/api/candidate-groups/{id}/op-records` | 操作记录 |

---

## 4. 核心业务逻辑

### 4.1 高一致阈值处理

```python
HIGH_THRESHOLD = 80

def is_high_similarity(score: float) -> bool:
    return score >= HIGH_THRESHOLD

def calculate_avg_similarity(scores: list[float]) -> float:
    """仅统计高一致项的平均相似度"""
    high_scores = [s for s in scores if is_high_similarity(s)]
    if not high_scores:
        return 0.0
    return sum(high_scores) / len(high_scores)
```

### 4.2 文件存储结构

```
./uploads/
└── {batch_id}/
    └── {file_id}/
        ├── original.pdf
        └── parsed/
            └── modules.json
```

### 4.3 异步任务处理

使用 FastAPI BackgroundTasks 处理：

```python
@router.post("/batches/{batch_id}/parse/start")
async def start_parse(batch_id: str, background_tasks: BackgroundTasks):
    task_id = f"parse-{batch_id}-{int(time.time())}"
    background_tasks.add_task(parse_batch_files, batch_id, task_id)
    return {"taskId": task_id, "status": "processing"}
```

### 4.4 AI 服务接口

```python
class AIService(Protocol):
    async def compare_modules(self, text_a: str, text_b: str) -> float:
        """返回 0-100 的相似度"""
        ...

    async def extract_summary(self, text: str) -> str:
        """提取摘要"""
        ...

    async def extract_tags(self, text: str) -> list[str]:
        """提取标签"""
        ...
```

---

## 5. Docker 部署

### 5.1 Dockerfile

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### 5.2 docker-compose.yml

```yaml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "8000:8000"
    volumes:
      - ./uploads:/app/uploads
      - ./data:/app/data
    environment:
      - DATABASE_URL=postgresql+asyncpg://postgres:postgres@db:5432/bidding
      - AI_BASE_URL=https://open.bigmodel.cn/api/paas/v4
      - AI_API_KEY=${AI_API_KEY}
    depends_on:
      - db

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=bidding
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=postgres
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  postgres_data:
  uploads:
```

---

## 6. 项目结构

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI 入口
│   ├── config.py            # 配置
│   ├── database.py          # 数据库连接
│   ├── models/              # SQLAlchemy 模型
│   │   ├── __init__.py
│   │   ├── batch.py
│   │   ├── file.py
│   │   ├── module.py
│   │   ├── tag.py
│   │   └── candidate_group.py
│   ├── schemas/            # Pydantic schemas
│   │   ├── __init__.py
│   │   ├── batch.py
│   │   ├── file.py
│   │   ├── tag.py
│   │   └── candidate_group.py
│   ├── routers/             # API 路由
│   │   ├── __init__.py
│   │   ├── batches.py
│   │   ├── files.py
│   │   ├── tags.py
│   │   ├── modules.py
│   │   └── candidate_groups.py
│   ├── services/           # 业务逻辑
│   │   ├── __init__.py
│   │   ├── parse.py        # 文档解析
│   │   ├── compare.py      # 模块比对
│   │   └── ai.py          # AI 服务
│   └── utils/
│       ├── __init__.py
│       └── storage.py      # 文件存储
├── alembic/                # 数据库迁移
│   ├── env.py
│   └── versions/
├── uploads/                # 文件存储
├── tests/
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## 7. 依赖清单

```
# Core
fastapi>=0.115.0
uvicorn[standard]>=0.30.0

# Database
sqlalchemy[asyncio]>=2.0.0
asyncpg>=0.29.0
alembic>=1.13.0

# File Processing
pymupdf>=1.23.0
pdfplumber>=0.10.0
python-multipart>=0.0.9

# AI
openai>=1.0.0

# Utilities
pydantic>=2.0.0
python-dotenv>=1.0.0
```

---

## 8. 验收标准

### 8.1 API 功能验收

- [ ] 所有 33 个 API 端点可正常访问
- [ ] 文件上传下载功能正常
- [ ] 数据库 CRUD 操作正确
- [ ] 异步任务可正常执行
- [ ] AI 接口可调用

### 8.2 数据验收

- [ ] 数据库迁移正常执行
- [ ] 高一致阈值 80% 正确计算
- [ ] 操作记录正确落库

### 8.3 部署验收

- [ ] Docker 构建成功
- [ ] Docker Compose 启动成功
- [ ] Volume 持久化正常
