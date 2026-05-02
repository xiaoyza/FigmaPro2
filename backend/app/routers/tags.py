import uuid
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from app.database import get_db
from app.models import Tag, TagStats

router = APIRouter(prefix="/api", tags=["tags"])


@router.patch("/tags/{tag_name}")
async def rename_tag(
    tag_name: str,
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Rename tag - tag_name from path, new_name from body"""
    new_name = body.get("name")
    if not new_name:
        raise HTTPException(status_code=400, detail="name is required in body")

    result = await db.execute(
        select(Tag).where(Tag.name == tag_name)
    )
    tag = result.scalar_one_or_none()
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    tag.name = new_name
    await db.commit()
    return {"success": True}


@router.post("/tags/merge")
async def merge_tags(
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Merge tags - source and target from body"""
    source = body.get("source")
    target = body.get("target")
    if not source or not target:
        raise HTTPException(status_code=400, detail="source and target are required")

    # Find and update source tags to target name
    result = await db.execute(
        select(Tag).where(Tag.name == source)
    )
    source_tags = result.scalars().all()

    target_result = await db.execute(
        select(Tag).where(Tag.name == target)
    )
    target_tag = target_result.scalar_one_or_none()
    if not target_tag:
        raise HTTPException(status_code=404, detail="Target tag not found")

    for source_tag in source_tags:
        source_tag.name = target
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
    try:
        batch_uuid = uuid.UUID(batch_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid batch_id format")

    tags_data = body.get("tags", [])
    for tag_data in tags_data:
        tag_name = tag_data.get("name")
        if not tag_name:
            continue  # Skip tags without name
        tag = Tag(
            batch_id=batch_uuid,
            name=tag_data.get("name"),
            ai_generated=tag_data.get("ai_generated", False),
            is_standard=tag_data.get("is_standard", False),
            status=tag_data.get("status", "pending"),
            note=tag_data.get("note"),
        )
        db.add(tag)
    await db.commit()
    return {"success": True}