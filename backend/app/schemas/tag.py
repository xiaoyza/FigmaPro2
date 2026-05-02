from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class TagStatsSchema(BaseModel):
    tag_id: str
    module_count: int
    same_tag: int
    total_docs: int
    high_count: int
    avg_similarity: float

    model_config = ConfigDict(from_attributes=True)


class TagSchema(BaseModel):
    id: str
    batch_id: str
    name: str
    ai_generated: bool
    is_standard: bool
    status: str
    note: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)