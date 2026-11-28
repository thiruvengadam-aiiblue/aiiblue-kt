import uuid
from datetime import date, datetime

from sqlalchemy import (
    JSON,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base
from app.modules.projects.constants import ProjectFileCategory, ProjectStatus


class Project(Base):
    __tablename__ = "projects"
    __table_args__ = (
        Index("ix_projects_status", "status"),
        Index("ix_projects_project_type", "project_type"),
        Index("ix_projects_start_date", "start_date"),
        Index("ix_projects_created_at", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    short_description: Mapped[str] = mapped_column(String(500), nullable=False)
    detailed_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    project_type: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[ProjectStatus] = mapped_column(
        Enum(ProjectStatus, name="project_status"),
        nullable=False,
        default=ProjectStatus.PLANNING,
    )
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    frontend_technologies: Mapped[list[str]] = mapped_column(
        JSON, nullable=False, default=list
    )
    backend_technologies: Mapped[list[str]] = mapped_column(
        JSON, nullable=False, default=list
    )
    database: Mapped[str | None] = mapped_column(String(120), nullable=True)
    orm: Mapped[str | None] = mapped_column(String(120), nullable=True)
    infrastructure: Mapped[str | None] = mapped_column(Text, nullable=True)
    architecture_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    api_type: Mapped[str | None] = mapped_column(String(120), nullable=True)
    authentication_method: Mapped[str | None] = mapped_column(String(120), nullable=True)
    additional_technical_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    def __repr__(self) -> str:
        return f"Project(id={self.id!r}, name={self.name!r}, status={self.status!r})"


class ProjectFile(Base):
    __tablename__ = "project_files"
    __table_args__ = (
        Index("ix_project_files_project_category", "project_id", "category"),
        Index("ix_project_files_created_at", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_key: Mapped[str] = mapped_column(
        String(255), nullable=False, unique=True, index=True
    )
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    category: Mapped[ProjectFileCategory] = mapped_column(
        Enum(ProjectFileCategory, name="project_file_category"), nullable=False
    )
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    uploaded_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    def __repr__(self) -> str:
        return f"ProjectFile(id={self.id!r}, project_id={self.project_id!r})"
