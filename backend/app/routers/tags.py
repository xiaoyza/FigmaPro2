import uuid
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from app.database import get_db
from app.models import Tag, TagStats

router = APIRouter(prefix="/api", tags=["tags"])


def parse_uuid(value: str, name: str) -> uuid.UUID:
    """Parse UUID string, raise HTTPException if invalid"""
    try:
        return uuid.UUID(value)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail=f"Invalid {name}: {value}")


@router.patch("/tags/{tag_name}")
async def rename_tag(
    tag_name: str,
    batch_id: str,
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Rename tag - tag_name from path, batch_id from query, new_name from body"""
    batch_id = parse_uuid(batch_id, "batch_id")
    new_name = body.get("name")
    if not new_name:
        raise HTTPException(status_code=400, detail="name is required in body")

    result = await db.execute(
        select(Tag).where(Tag.name == tag_name, Tag.batch_id == batch_id)
    )
    tag = result.scalar_one_or_none()
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")

    # Check if new name already exists in this batch
    existing = await db.execute(
        select(Tag).where(Tag.name == new_name, Tag.batch_id == batch_id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Tag name already exists in this batch")

    tag.name = new_name
    await db.commit()
    return {"success": True}


@router.post("/tags/merge")
async def merge_tags(
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Merge tags - delete source tags instead of renaming to avoid unique constraint violation"""
    source = body.get("source")
    target = body.get("target")
    batch_id = body.get("batch_id")
    if not source or not target:
        raise HTTPException(status_code=400, detail="source and target are required")
    if not batch_id:
        raise HTTPException(status_code=400, detail="batch_id is required")

    batch_uuid = parse_uuid(batch_id, "batch_id")

    # Verify target tag exists in this batch
    target_result = await db.execute(
        select(Tag).where(Tag.name == target, Tag.batch_id == batch_uuid)
    )
    target_tag = target_result.scalar_one_or_none()
    if not target_tag:
        raise HTTPException(status_code=404, detail="Target tag not found")

    # Delete source tags (they will be merged into target)
    delete_result = await db.execute(
        delete(Tag).where(Tag.name == source, Tag.batch_id == batch_uuid)
    )
    if delete_result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Source tag not found")

    await db.commit()
    return {"success": True}


@router.delete("/tags/{tag_name:path}")
async def delete_tag(tag_name: str, db: AsyncSession = Depends(get_db)):
    """Delete tag - :path handles slashes in tag names"""
    result = await db.execute(delete(Tag).where(Tag.name == tag_name))
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Tag not found")
    await db.commit()
    return {"success": True}


@router.post("/batches/{batch_id}/tags/save")
async def save_tags(
    batch_id: str,
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Save tags to batch"""
    batch_uuid = parse_uuid(batch_id, "batch_id")

    tags_data = body.get("tags", [])
    for tag_data in tags_data:
        tag_name = tag_data.get("name")
        if not tag_name:
            continue  # Skip tags without name

        # Check if tag already exists in this batch
        existing = await db.execute(
            select(Tag).where(Tag.name == tag_name, Tag.batch_id == batch_uuid)
        )
        if existing.scalar_one_or_none():
            continue  # Skip duplicates

        tag = Tag(
            batch_id=batch_uuid,
            name=tag_name,
            ai_generated=tag_data.get("ai_generated", False),
            is_standard=tag_data.get("is_standard", False),
            status=tag_data.get("status", "pending"),
            note=tag_data.get("note"),
        )
        db.add(tag)
    await db.commit()
    return {"success": True}