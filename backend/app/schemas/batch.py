from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, model_validator
import uuid


class ComparisonTaskSchema(BaseModel):
    taskId: str
    status: str  # processing, completed, cancelled
    progress: Optional[int] = None  # 0-100
    batch_id: str
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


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

    @model_validator(mode='before')
    @classmethod
    def convert_uuids_to_str(cls, data):
        if hasattr(data, '__dict__'):
            # Convert from SQLAlchemy model
            result = {}
            for key, value in data.__dict__.items():
                if isinstance(value, uuid.UUID):
                    result[key] = str(value)
                else:
                    result[key] = value
            return result
        return data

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

    @model_validator(mode='before')
    @classmethod
    def convert_uuids_to_str(cls, data):
        if hasattr(data, '__dict__'):
            # Convert from SQLAlchemy model
            result = {}
            for key, value in data.__dict__.items():
                if isinstance(value, uuid.UUID):
                    result[key] = str(value)
                else:
                    result[key] = value
            return result
        return data

    model_config = ConfigDict(from_attributes=True)