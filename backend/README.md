# 投标标书智能助手 - 后端 API

## 技术栈

- Python 3.11
- FastAPI
- PostgreSQL 15
- SQLAlchemy 2.0 (async)
- Alembic
- Docker

## 快速开始

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 填入配置
```

### 3. 启动数据库

```bash
docker-compose up -d db
```

### 4. 运行迁移

```bash
alembic upgrade head
```

### 5. 启动服务

```bash
uvicorn app.main:app --reload
```

## Docker 部署

```bash
docker-compose up --build
```

## API 文档

启动服务后访问: http://localhost:8000/docs

## 测试

```bash
pytest
```

## 33 个 API 端点

### Batches
- GET    /api/batches/{batchId}              - 获取批次详情
- GET    /api/batches/{batchId}/files       - 获取文件列表
- POST   /api/batches/{batchId}/files       - 上传文件
- GET    /api/batches/{batchId}/tags        - 获取标签池
- POST   /api/batches/{batchId}/parse/start  - 开始解析
- POST   /api/batches/{batchId}/review/submit - 提交审核
- GET    /api/batches/{batchId}/export      - 导出 JSON

### Files
- POST   /api/files/{fileId}/parse/retry   - 重试解析
- GET    /api/files/{fileId}/preview       - 文件预览
- GET    /api/files/{fileId}/export        - 导出文件 JSON

### Tags
- PATCH  /api/tags/{tagName}               - 重命名标签
- POST   /api/tags/merge                   - 合并标签
- DELETE /api/tags/{tagName}               - 删除标签
- POST   /api/batches/{batchId}/tags/save  - 保存标签

### Modules
- PATCH  /api/modules/{moduleId}           - 更新模块
- POST   /api/modules/merge                - 合并模块
- POST   /api/modules/{moduleId}/split     - 拆分模块
- POST   /api/modules/{moduleId}/recompute-align - 重新计算对齐

### CandidateGroups
- GET    /api/candidate-groups             - 候选组列表
- GET    /api/candidate-groups/{id}        - 候选组详情
- POST   /api/candidate-groups             - 创建候选组
- POST   /api/candidate-groups/{id}/confirm - 确认生成
- POST   /api/candidate-groups/{id}/keep-baseline - 保留基准
- POST   /api/candidate-groups/{id}/return-retag - 退回重聚合
- POST   /api/candidate-groups/{id}/reject  - 驳回
- POST   /api/candidate-groups/{id}/ingest  - 入知识库
- POST   /api/candidate-groups/{id}/split  - 拆分
- POST   /api/candidate-groups/batch-ingest - 批量入库
- POST   /api/candidate-groups/batch-return - 批量退回
- GET    /api/candidate-groups/{id}/op-records - 操作记录