import uuid
from fastapi import APIRouter, Depends, HTTPException, Body, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models import ParsedModule

router = APIRouter(prefix="/api/modules", tags=["modules"])


def parse_uuid(value: str, name: str) -> uuid.UUID:
    """Parse UUID string, raise HTTPException if invalid"""
    try:
        return uuid.UUID(value)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail=f"Invalid {name}: {value}")


async def get_module_by_id(module_id: str, db: AsyncSession) -> ParsedModule:
    """Get module by ID with validation"""
    module_uuid = parse_uuid(module_id, "module_id")
    result = await db.execute(select(ParsedModule).where(ParsedModule.id == module_uuid))
    module = result.scalar_one_or_none()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module


@router.patch("/{module_id}")
async def update_module(
    module_id: str,
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Update module info"""
    module = await get_module_by_id(module_id, db)

    if "ignored" in body:
        module.ignored = body["ignored"]
    if "name" in body:
        module.name = body["name"]
    if "module_type" in body:
        module.module_type = body["module_type"]

    await db.commit()
    return {"success": True}


@router.post("/merge")
async def merge_modules(
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Merge modules"""
    source_id = body.get("sourceId")
    target_id = body.get("targetId")

    if not source_id or not target_id:
        raise HTTPException(status_code=400, detail="sourceId and targetId are required")

    target = await get_module_by_id(target_id, db)
    source = await get_module_by_id(source_id, db)

    await db.delete(source)
    await db.commit()
    return {"success": True}


@router.post("/{module_id}/split")
async def split_module(
    module_id: str,
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Split module"""
    split_points = body.get("splitPoints", [])

    module = await get_module_by_id(module_id, db)

    new_modules = []
    for i, point in enumerate(split_points):
        new_module = ParsedModule(
            file_id=module.file_id,
            name=f"{module.name}_part_{i+1}",
            module_type=module.module_type,
            page_range=f"P{i+1}",
            summary=module.summary,
            confidence=module.confidence,
        )
        db.add(new_module)
        new_modules.append(new_module)

    await db.commit()
    return {"success": True, "newModules": [str(m.id) for m in new_modules]}


@router.post("/{module_id}/recompute-align")
async def recompute_align(
    module_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Recompute alignment for module"""
    module = await get_module_by_id(module_id, db)

    # TODO: Add actual recompute task to background_tasks
    return {"success": True}