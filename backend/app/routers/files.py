import uuid
from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models import BatchFile

router = APIRouter(prefix="/api/files", tags=["files"])


@router.post("/{file_id}/parse/retry")
async def retry_file_parse(
    file_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Retry parsing file"""
    try:
        file_uuid = uuid.UUID(file_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid file_id format")

    result = await db.execute(
        select(BatchFile).where(BatchFile.id == file_uuid)
    )
    file = result.scalar_one_or_none()
    if not file:
        raise HTTPException(status_code=404, detail="File not found")

    file.status = "parsing"
    file.progress = 0
    await db.commit()

    return {"success": True}


@router.get("/{file_id}/preview")
async def preview_file(file_id: str, db: AsyncSession = Depends(get_db)):
    """Get file preview URL"""
    try:
        file_uuid = uuid.UUID(file_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid file_id format")

    result = await db.execute(
        select(BatchFile).where(BatchFile.id == file_uuid)
    )
    file = result.scalar_one_or_none()
    if not file:
        raise HTTPException(status_code=404, detail="File not found")

    return {"url": f"/mock/preview/{file_id}"}


@router.get("/{file_id}/export")
async def export_file(file_id: str, db: AsyncSession = Depends(get_db)):
    """Export file JSON"""
    try:
        file_uuid = uuid.UUID(file_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid file_id format")

    result = await db.execute(
        select(BatchFile).where(BatchFile.id == file_uuid)
    )
    file = result.scalar_one_or_none()
    if not file:
        raise HTTPException(status_code=404, detail="File not found")

    return {"url": f"/mock/export/file-{file_id}.json"}