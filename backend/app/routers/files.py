import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models import BatchFile

router = APIRouter(prefix="/api/files", tags=["files"])


async def get_file_by_id(file_id: str, db: AsyncSession) -> BatchFile:
    """Get file by ID with validation"""
    try:
        file_uuid = uuid.UUID(file_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid file_id format")

    result = await db.execute(select(BatchFile).where(BatchFile.id == file_uuid))
    file = result.scalar_one_or_none()
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    return file


@router.post("/{file_id}/parse/retry")
async def retry_file_parse(
    file_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Retry parsing file"""
    file = await get_file_by_id(file_id, db)

    file.status = "parsing"
    file.progress = 0
    await db.commit()

    return {"success": True}


@router.get("/{file_id}/preview")
async def preview_file(file_id: str, db: AsyncSession = Depends(get_db)):
    """Get file preview URL"""
    await get_file_by_id(file_id, db)

    return {"url": f"/mock/preview/{file_id}"}


@router.get("/{file_id}/export")
async def export_file(file_id: str, db: AsyncSession = Depends(get_db)):
    """Export file JSON"""
    await get_file_by_id(file_id, db)

    return {"url": f"/mock/export/file-{file_id}.json"}