import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional

from app.database import get_db
from app.models import Batch, BatchFile, Tag
from app.schemas import BatchSchema, BatchFileSchema, TagSchema
from app.utils.storage import save_file

router = APIRouter(prefix="/api/batches", tags=["batches"])


@router.get("/{batch_id}", response_model=BatchSchema)
async def get_batch(batch_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Batch).where(Batch.id == uuid.UUID(batch_id)))
    batch = result.scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return batch


@router.get("/{batch_id}/files", response_model=list[BatchFileSchema])
async def get_batch_files(batch_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(BatchFile).where(BatchFile.batch_id == uuid.UUID(batch_id))
    )
    return result.scalars().all()


@router.post("/{batch_id}/files", response_model=list[BatchFileSchema])
async def upload_files(
    batch_id: str,
    files: list[UploadFile] = File(...),
    db: AsyncSession = Depends(get_db)
):
    # Verify batch exists first
    result = await db.execute(select(Batch).where(Batch.id == uuid.UUID(batch_id)))
    batch = result.scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    batch_files = []
    for idx, upload_file in enumerate(files):
        file_path = await save_file(upload_file, batch_id, str(uuid.uuid4()))
        batch_file = BatchFile(
            batch_id=uuid.UUID(batch_id),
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
    result = await db.execute(
        select(Tag).where(Tag.batch_id == uuid.UUID(batch_id))
    )
    return result.scalars().all()


@router.post("/{batch_id}/parse/start")
async def start_parse(
    batch_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    task_id = f"parse-{batch_id}-{uuid.uuid4()}"
    return {"taskId": task_id, "status": "processing"}


@router.post("/{batch_id}/review/submit")
async def submit_review(batch_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Batch).where(Batch.id == uuid.UUID(batch_id)))
    batch = result.scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    batch.status = "submitted"
    await db.commit()
    return {"success": True}


@router.get("/{batch_id}/export")
async def export_batch(batch_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Batch).where(Batch.id == uuid.UUID(batch_id)))
    batch = result.scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return {"downloadUrl": f"/mock/export/batch-{batch_id}.json"}