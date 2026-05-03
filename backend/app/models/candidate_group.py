import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Integer, Float, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now():
    """Return naive UTC datetime for database compatibility."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class CandidateGroup(Base):
    __tablename__ = "candidate_groups"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    batch_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("batches.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(500))
    template_title: Mapped[str] = mapped_column(String(500))
    tag: Mapped[str] = mapped_column(String(200))
    industry: Mapped[str] = mapped_column(String(200))
    high_count: Mapped[int] = mapped_column(Integer, default=0)
    same_tag: Mapped[int] = mapped_column(Integer, default=0)
    total_count: Mapped[int] = mapped_column(Integer, default=0)
    avg_similarity: Mapped[float] = mapped_column(Float, default=0.0)
    source_docs: Mapped[int] = mapped_column(Integer, default=0)
    diff_summary: Mapped[str] = mapped_column(Text)
    recommend: Mapped[str] = mapped_column(String(20))
    version_suggest: Mapped[str] = mapped_column(String(500))
    stage: Mapped[str] = mapped_column(String(50), default="identified")
    baseline_doc: Mapped[str] = mapped_column(String(500))
    baseline_title: Mapped[str] = mapped_column(String(500))
    baseline_page: Mapped[str] = mapped_column(String(50))
    baseline_summary: Mapped[str] = mapped_column(Text)
    baseline_module_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=True)
    members: Mapped[dict] = mapped_column(JSONB, default=list)
    commons: Mapped[list] = mapped_column(ARRAY(Text), default=list)
    diffs: Mapped[list] = mapped_column(ARRAY(Text), default=list)
    not_reuse: Mapped[list] = mapped_column(ARRAY(Text), default=list)
    suggestion: Mapped[str] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, onupdate=utc_now)

    batch: Mapped["Batch"] = relationship("Batch", back_populates="candidate_groups")
    op_records: Mapped[list["OpRecord"]] = relationship("OpRecord", back_populates="group_", cascade="all, delete-orphan")


class OpRecord(Base):
    __tablename__ = "op_records"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    group_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("candidate_groups.id", ondelete="CASCADE"))
    action: Mapped[str] = mapped_column(String(100), nullable=False)
    time: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    user_name: Mapped[str] = mapped_column(String(200))
    detail: Mapped[str] = mapped_column(Text)
    reason: Mapped[str] = mapped_column(Text, nullable=True)
    tone: Mapped[str] = mapped_column(String(50))

    group_: Mapped["CandidateGroup"] = relationship("CandidateGroup", back_populates="op_records")