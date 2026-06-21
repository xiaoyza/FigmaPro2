import uuid
from datetime import datetime, timezone, timedelta
from sqlalchemy import String, Integer, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base

# Use local timezone (naive datetime for database compatibility)
def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)

class Batch(Base):
    __tablename__ = "batches"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(500), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="draft")
    total_docs: Mapped[int] = mapped_column(Integer, default=0)
    parsed: Mapped[int] = mapped_column(Integer, default=0)
    parsing: Mapped[int] = mapped_column(Integer, default=0)
    modules: Mapped[int] = mapped_column(Integer, default=0)
    groups_count: Mapped[int] = mapped_column(Integer, default=0)
    reviewing: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, onupdate=utc_now)

    files: Mapped[list["BatchFile"]] = relationship("BatchFile", back_populates="batch", cascade="all, delete-orphan")
    tags: Mapped[list["Tag"]] = relationship("Tag", back_populates="batch", cascade="all, delete-orphan")
    candidate_groups: Mapped[list["CandidateGroup"]] = relationship("CandidateGroup", back_populates="batch", cascade="all, delete-orphan")


class BatchFile(Base):
    __tablename__ = "batch_files"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    batch_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("batches.id", ondelete="CASCADE"))
    code: Mapped[str] = mapped_column(String(20), nullable=False)
    name: Mapped[str] = mapped_column(String(500), nullable=False)
    size: Mapped[str] = mapped_column(String(50))
    file_type: Mapped[str] = mapped_column(String(20))
    status: Mapped[str] = mapped_column(String(50), default="uploading")
    progress: Mapped[int] = mapped_column(Integer, default=0)
    pages: Mapped[int] = mapped_column(Integer, default=0)
    module_count: Mapped[int] = mapped_column(Integer, default=0)
    tag_count: Mapped[int] = mapped_column(Integer, default=0)
    aggregated: Mapped[bool] = mapped_column(Boolean, default=False)
    warn: Mapped[str] = mapped_column(String, nullable=True)
    file_path: Mapped[str] = mapped_column(String(1000))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)

    batch: Mapped["Batch"] = relationship("Batch", back_populates="files")
    modules: Mapped[list["ParsedModule"]] = relationship("ParsedModule", back_populates="file", cascade="all, delete-orphan")