import uuid
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models import CandidateGroup, OpRecord
from app.schemas import CandidateGroupSchema, OpRecordSchema

router = APIRouter(prefix="/api/candidate-groups", tags=["candidate-groups"])


def parse_uuid(value: str, name: str) -> uuid.UUID:
    """Parse UUID string, raise HTTPException if invalid"""
    try:
        return uuid.UUID(value)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail=f"Invalid {name}: {value}")


@router.get("", response_model=list[CandidateGroupSchema])
async def list_candidate_groups(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CandidateGroup))
    return result.scalars().all()


@router.get("/{group_id}", response_model=CandidateGroupSchema)
async def get_candidate_group(group_id: str, db: AsyncSession = Depends(get_db)):
    group_id = parse_uuid(group_id, "group_id")
    result = await db.execute(
        select(CandidateGroup).where(CandidateGroup.id == group_id)
    )
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return group


@router.post("")
async def create_candidate_group(
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    batch_id = body.get("batch_id")
    if not batch_id:
        raise HTTPException(status_code=400, detail="batch_id is required")

    group = CandidateGroup(
        batch_id=parse_uuid(batch_id, "batch_id"),
        name=body.get("name", body.get("tag", "")),
        tag=body.get("tag", ""),
        industry=body.get("industry", ""),
        baseline_module_id=parse_uuid(bm) if (bm := body.get("baseline_module_id")) else None,
        stage="identified",
    )
    db.add(group)
    await db.commit()
    return {"groupId": str(group.id)}


@router.post("/{group_id}/confirm")
async def confirm_group(group_id: str, db: AsyncSession = Depends(get_db)):
    group_id = parse_uuid(group_id, "group_id")
    result = await db.execute(
        select(CandidateGroup).where(CandidateGroup.id == group_id)
    )
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    group.stage = "confirmed"
    await db.commit()
    return {"success": True}


@router.post("/{group_id}/keep-baseline")
async def keep_baseline(group_id: str, db: AsyncSession = Depends(get_db)):
    """Keep baseline module"""
    group_id = parse_uuid(group_id, "group_id")
    result = await db.execute(
        select(CandidateGroup).where(CandidateGroup.id == group_id)
    )
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    op_record = OpRecord(
        group_id=group_id,
        action="keep_baseline",
        user_name="system",
        detail="保留基准模块",
        tone="blue",
    )
    db.add(op_record)
    await db.commit()
    return {"success": True}


@router.post("/{group_id}/ingest")
async def ingest_group(group_id: str, db: AsyncSession = Depends(get_db)):
    group_id = parse_uuid(group_id, "group_id")
    result = await db.execute(
        select(CandidateGroup).where(CandidateGroup.id == group_id)
    )
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    group.stage = "ingested"

    op_record = OpRecord(
        group_id=group_id,
        action="ingest",
        user_name="system",
        detail="入知识库",
        tone="green",
    )
    db.add(op_record)
    await db.commit()
    return {"success": True}


@router.post("/{group_id}/reject")
async def reject_group(
    group_id: str,
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Reject group - reason required"""
    group_id = parse_uuid(group_id, "group_id")
    reason = body.get("reason")
    if not reason:
        raise HTTPException(status_code=400, detail="reason is required")

    result = await db.execute(
        select(CandidateGroup).where(CandidateGroup.id == group_id)
    )
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    op_record = OpRecord(
        group_id=group_id,
        action="reject",
        reason=reason,
        user_name="system",
        detail=f"驳回原因: {reason}",
        tone="red",
    )
    db.add(op_record)
    group.stage = "rejected"
    await db.commit()
    return {"success": True}


@router.post("/{group_id}/return-retag")
async def return_retag(
    group_id: str,
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Return for retag - reason required"""
    group_id = parse_uuid(group_id, "group_id")
    reason = body.get("reason")
    if not reason:
        raise HTTPException(status_code=400, detail="reason is required")

    result = await db.execute(
        select(CandidateGroup).where(CandidateGroup.id == group_id)
    )
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    group.stage = "aggregating"

    op_record = OpRecord(
        group_id=group_id,
        action="return_retag",
        reason=reason,
        user_name="system",
        detail=f"退回重聚合原因: {reason}",
        tone="orange",
    )
    db.add(op_record)
    await db.commit()
    return {"success": True}


@router.post("/{group_id}/split")
async def split_group(
    group_id: str,
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """Split candidate group"""
    group_id = parse_uuid(group_id, "group_id")
    templates = body.get("templates", [])

    result = await db.execute(
        select(CandidateGroup).where(CandidateGroup.id == group_id)
    )
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    new_groups = []
    for template in templates:
        new_group = CandidateGroup(
            batch_id=group.batch_id,
            name=template.get("name", group.name),
            tag=template.get("tag", group.tag),
            template_title=template.get("template_title", ""),
            industry=template.get("industry", group.industry or ""),
            high_count=0,
            same_tag=0,
            total_count=0,
            avg_similarity=0.0,
            source_docs=0,
            diff_summary=template.get("diff_summary", ""),
            recommend="medium",
            version_suggest="待审核",
            stage="identified",
            baseline_doc="",
            baseline_title="",
            baseline_page="",
            baseline_summary="",
            members=[],
            commons=[],
            diffs=[],
            not_reuse=[],
            suggestion="hold",
        )
        db.add(new_group)
        new_groups.append(new_group)

    await db.commit()
    return {"success": True, "newGroups": [str(g.id) for g in new_groups]}


@router.get("/{group_id}/op-records", response_model=list[OpRecordSchema])
async def get_op_records(group_id: str, db: AsyncSession = Depends(get_db)):
    group_id = parse_uuid(group_id, "group_id")
    result = await db.execute(
        select(OpRecord).where(OpRecord.group_id == group_id)
    )
    return result.scalars().all()


@router.post("/batch-ingest")
async def batch_ingest(
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    ids = body.get("ids", [])
    succeeded = []
    failed = []
    for id in ids:
        try:
            gid = parse_uuid(id, "id")
            result = await db.execute(
                select(CandidateGroup).where(CandidateGroup.id == gid)
            )
            group = result.scalar_one_or_none()
            if group:
                group.stage = "ingested"
                succeeded.append(id)
        except Exception:
            failed.append(id)
    await db.commit()
    return {"succeeded": succeeded, "failed": failed}


@router.post("/batch-return")
async def batch_return(
    body: dict = Body(...),
    db: AsyncSession = Depends(get_db)
):
    ids = body.get("ids", [])
    succeeded = []
    failed = []
    for id in ids:
        try:
            gid = parse_uuid(id, "id")
            result = await db.execute(
                select(CandidateGroup).where(CandidateGroup.id == gid)
            )
            group = result.scalar_one_or_none()
            if group:
                group.stage = "aggregating"
                succeeded.append(id)
        except Exception:
            failed.append(id)
    await db.commit()
    return {"succeeded": succeeded, "failed": failed}