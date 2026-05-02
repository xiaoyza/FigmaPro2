from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class OpRecordSchema(BaseModel):
    id: str
    group_id: str
    action: str
    time: datetime
    user_name: Optional[str] = None
    detail: Optional[str] = None
    reason: Optional[str] = None
    tone: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class CandidateGroupSchema(BaseModel):
    id: str
    batch_id: str
    name: str
    template_title: str
    tag: str
    industry: str
    high_count: int
    same_tag: int
    total_count: int
    avg_similarity: float
    source_docs: int
    diff_summary: str
    recommend: str
    version_suggest: str
    stage: str
    baseline_doc: str
    baseline_title: str
    baseline_page: str
    baseline_summary: str
    baseline_module_id: Optional[str] = None
    members: list
    commons: list[str]
    diffs: list[str]
    not_reuse: list[str]
    suggestion: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)