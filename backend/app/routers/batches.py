import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional

from app.database import get_db
from app.models import Batch, BatchFile, Tag
from app.schemas import BatchSchema, BatchFileSchema, TagSchema, ComparisonTaskSchema
from app.utils.storage import save_file


# In-memory task tracking (in production, use Redis or similar)
_comparison_tasks: dict[str, dict] = {}

router = APIRouter(prefix="/api/batches", tags=["batches"])


def parse_uuid(value: str, name: str) -> uuid.UUID:
    """Parse UUID string, raise HTTPException if invalid"""
    try:
        return uuid.UUID(value)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail=f"Invalid {name}: {value}")


@router.get("/{batch_id}", response_model=BatchSchema)
async def get_batch(batch_id: str, db: AsyncSession = Depends(get_db)):
    batch_id = parse_uuid(batch_id, "batch_id")
    result = await db.execute(select(Batch).where(Batch.id == batch_id))
    batch = result.scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return batch


@router.get("/{batch_id}/files", response_model=list[BatchFileSchema])
async def get_batch_files(batch_id: str, db: AsyncSession = Depends(get_db)):
    batch_id = parse_uuid(batch_id, "batch_id")
    result = await db.execute(
        select(BatchFile).where(BatchFile.batch_id == batch_id)
    )
    return result.scalars().all()


@router.post("/{batch_id}/files", response_model=list[BatchFileSchema])
async def upload_files(
    batch_id: str,
    files: list[UploadFile] = File(...),
    db: AsyncSession = Depends(get_db)
):
    # Verify batch exists first
    batch_id = parse_uuid(batch_id, "batch_id")
    result = await db.execute(select(Batch).where(Batch.id == batch_id))
    batch = result.scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    batch_files = []
    for idx, upload_file in enumerate(files):
        file_path = await save_file(upload_file, str(batch_id), str(uuid.uuid4()))
        batch_file = BatchFile(
            batch_id=batch_id,
            code=f"文档{chr(65 + idx)}",
            name=upload_file.filename,
            size=str(upload_file.size),
            file_type=upload_file.content_type,
            status="done",
            progress=100,
            file_path=file_path,
        )
        db.add(batch_file)
        batch_files.append(batch_file)
    await db.commit()
    return batch_files


@router.get("/{batch_id}/tags", response_model=list[TagSchema])
async def get_batch_tags(batch_id: str, db: AsyncSession = Depends(get_db)):
    """Get batch tag pool"""
    batch_id = parse_uuid(batch_id, "batch_id")
    result = await db.execute(
        select(Tag).where(Tag.batch_id == batch_id)
    )
    return result.scalars().all()


@router.post("/{batch_id}/parse/start")
async def start_parse(
    batch_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    batch_id = parse_uuid(batch_id, "batch_id")
    task_id = f"parse-{batch_id}-{uuid.uuid4()}"
    return {"taskId": task_id, "status": "processing"}


@router.post("/{batch_id}/review/submit")
async def submit_review(batch_id: str, db: AsyncSession = Depends(get_db)):
    batch_id = parse_uuid(batch_id, "batch_id")
    result = await db.execute(select(Batch).where(Batch.id == batch_id))
    batch = result.scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    batch.status = "submitted"
    await db.commit()
    return {"success": True}


@router.get("/{batch_id}/export")
async def export_batch(batch_id: str, db: AsyncSession = Depends(get_db)):
    batch_id = parse_uuid(batch_id, "batch_id")
    result = await db.execute(select(Batch).where(Batch.id == batch_id))
    batch = result.scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return {"downloadUrl": f"/mock/export/batch-{batch_id}.json"}


@router.post("/{batch_id}/module-comparison/start", response_model=ComparisonTaskSchema)
async def start_module_comparison(
    batch_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Start module comparison for a batch"""
    batch_id = parse_uuid(batch_id, "batch_id")
    # Verify batch exists
    result = await db.execute(select(Batch).where(Batch.id == batch_id))
    batch = result.scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    task_id = f"comparison-{batch_id}-{uuid.uuid4()}"
    _comparison_tasks[task_id] = {
        "taskId": task_id,
        "status": "processing",
        "progress": 0,
        "batch_id": batch_id,
    }
    return ComparisonTaskSchema(**_comparison_tasks[task_id])


@router.get("/{batch_id}/module-comparison/{task_id}/progress", response_model=ComparisonTaskSchema)
async def get_module_comparison_progress(
    batch_id: str,
    task_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get module comparison progress"""
    task = _comparison_tasks.get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task["batch_id"] != batch_id:
        raise HTTPException(status_code=400, detail="Task does not belong to this batch")
    return ComparisonTaskSchema(**task)


@router.post("/{batch_id}/module-comparison/{task_id}/cancel")
async def cancel_module_comparison(
    batch_id: str,
    task_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Cancel a module comparison task"""
    task = _comparison_tasks.get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task["batch_id"] != batch_id:
        raise HTTPException(status_code=400, detail="Task does not belong to this batch")
    task["status"] = "cancelled"
    return {"success": True, "taskId": task_id, "status": "cancelled"}