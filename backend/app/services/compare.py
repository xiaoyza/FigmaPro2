import uuid
import logging
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models import ParsedModule
from app.services.ai import compare_modules


def parse_uuid(value: str) -> uuid.UUID:
    try:
        return uuid.UUID(value)
    except ValueError:
        raise ValueError(f"Invalid UUID format: {value}")

logger = logging.getLogger(__name__)


async def run_module_comparison(batch_id: str, task_id: str) -> dict:
    """
    Execute module comparison task for a batch.
    This is a placeholder - actual implementation would iterate through
    all modules and compare them.
    """
    logger.info(f"Starting module comparison for batch {batch_id}, task {task_id}")

    # TODO: Implement actual comparison logic
    # 1. Get all files in batch
    # 2. Get all modules for each file
    # 3. Compare modules pairwise
    # 4. Calculate high consistency metrics

    return {
        "task_id": task_id,
        "status": "completed",
        "batch_id": batch_id,
    }


async def compute_module_similarity(module_a_id: str, module_b_id: str, db: AsyncSession) -> float:
    """
    Compute similarity between two modules.
    Returns similarity score (0-100).
    """
    # Get module A
    result_a = await db.execute(
        select(ParsedModule).where(ParsedModule.id == parse_uuid(module_a_id))
    )
    module_a = result_a.scalar_one_or_none()

    # Get module B
    result_b = await db.execute(
        select(ParsedModule).where(ParsedModule.id == parse_uuid(module_b_id))
    )
    module_b = result_b.scalar_one_or_none()

    if not module_a or not module_b:
        raise ValueError("Module not found")

    # Compare summaries
    try:
        similarity = await compare_modules(module_a.summary or "", module_b.summary or "")
    except Exception as e:
        logger.error(f"AI comparison failed: {e}")
        raise
    return similarity