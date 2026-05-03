from datetime import datetime
from typing import Optional
import uuid
from pydantic import BaseModel, ConfigDict, model_validator


class TagStatsSchema(BaseModel):
    tag_id: str
    module_count: int
    same_tag: int
    total_docs: int
    high_count: int
    avg_similarity: float

    @model_validator(mode='before')
    @classmethod
    def convert_uuids_to_str(cls, data):
        if hasattr(data, '__dict__'):
            result = {}
            for key, value in data.__dict__.items():
                if isinstance(value, uuid.UUID):
                    result[key] = str(value)
                else:
                    result[key] = value
            return result
        return data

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

    @model_validator(mode='before')
    @classmethod
    def convert_uuids_to_str(cls, data):
        if hasattr(data, '__dict__'):
            result = {}
            for key, value in data.__dict__.items():
                if isinstance(value, uuid.UUID):
                    result[key] = str(value)
                else:
                    result[key] = value
            return result
        return data

    model_config = ConfigDict(from_attributes=True)