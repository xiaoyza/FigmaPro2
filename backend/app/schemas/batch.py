from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class BatchFileSchema(BaseModel):
    id: str
    batch_id: str
    code: str
    name: str
    size: str
    file_type: str
    status: str
    progress: int
    pages: int
    module_count: int
    tag_count: int
    aggregated: bool
    warn: Optional[str] = None
    file_path: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BatchSchema(BaseModel):
    id: str
    name: str
    status: str
    total_docs: int
    parsed: int
    parsing: int
    modules: int
    groups_count: int
    reviewing: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)