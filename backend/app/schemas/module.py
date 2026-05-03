from datetime import datetime
from typing import Optional
import uuid
from pydantic import BaseModel, ConfigDict, model_validator


class ParsedModuleSchema(BaseModel):
    id: str
    file_id: str
    name: str
    module_type: str
    page_range: str
    summary: str
    confidence: float
    ignored: bool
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