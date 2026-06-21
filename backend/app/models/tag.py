import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Integer, Float, Boolean, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base


def utc_now():
    """Return naive UTC datetime for database compatibility."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Tag(Base):
    __tablename__ = "tags"
    __table_args__ = (UniqueConstraint("batch_id", "name", name="uq_tag_batch_name"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    batch_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("batches.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    ai_generated: Mapped[bool] = mapped_column(Boolean, default=False)
    is_standard: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[str] = mapped_column(String(50), default="pending")
    note: Mapped[str] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)

    batch: Mapped["Batch"] = relationship("Batch", back_populates="tags")
    stats: Mapped["TagStats"] = relationship("TagStats", back_populates="tag", uselist=False, cascade="all, delete-orphan")


class TagStats(Base):
    __tablename__ = "tag_stats"

    tag_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True)
    module_count: Mapped[int] = mapped_column(Integer, default=0)
    same_tag: Mapped[int] = mapped_column(Integer, default=0)
    total_docs: Mapped[int] = mapped_column(Integer, default=0)
    high_count: Mapped[int] = mapped_column(Integer, default=0)
    avg_similarity: Mapped[float] = mapped_column(Float, default=0.0)

    tag: Mapped["Tag"] = relationship("Tag", back_populates="stats")