import sqlalchemy as sa
from alembic import op

revision = "f4e7b2a9c1d8"
down_revision = "d8f9a0b1c2e3"
branch_labels = None
depends_on = None

project_status_enum = sa.Enum(
    "PLANNING",
    "IN_DEVELOPMENT",
    "ACTIVE",
    "COMPLETED",
    "ARCHIVED",
    name="project_status",
)
project_file_category_enum = sa.Enum(
    "DOCUMENTATION",
    "ARCHITECTURE",
    "API_DOCUMENTATION",
    "DESIGN",
    "MEDIA",
    "TECHNICAL",
    "OTHER",
    name="project_file_category",
)


def upgrade() -> None:
    op.create_table(
        "projects",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("short_description", sa.String(length=500), nullable=False),
        sa.Column("detailed_description", sa.Text(), nullable=True),
        sa.Column("project_type", sa.String(length=64), nullable=False),
        sa.Column("status", project_status_enum, nullable=False),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=True),
        sa.Column(
            "frontend_technologies",
            sa.JSON(),
            server_default=sa.text("'[]'::json"),
            nullable=False,
        ),
        sa.Column(
            "backend_technologies",
            sa.JSON(),
            server_default=sa.text("'[]'::json"),
            nullable=False,
        ),
        sa.Column("database", sa.String(length=120), nullable=True),
        sa.Column("orm", sa.String(length=120), nullable=True),
        sa.Column("infrastructure", sa.Text(), nullable=True),
        sa.Column("architecture_description", sa.Text(), nullable=True),
        sa.Column("api_type", sa.String(length=120), nullable=True),
        sa.Column("authentication_method", sa.String(length=120), nullable=True),
        sa.Column("additional_technical_notes", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_projects_name", "projects", ["name"], unique=False)
    op.create_index("ix_projects_status", "projects", ["status"], unique=False)
    op.create_index(
        "ix_projects_project_type", "projects", ["project_type"], unique=False
    )
    op.create_index("ix_projects_start_date", "projects", ["start_date"], unique=False)
    op.create_index(
        "ix_projects_created_at", "projects", ["created_at"], unique=False
    )

    op.create_table(
        "project_files",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("storage_key", sa.String(length=255), nullable=False),
        sa.Column("mime_type", sa.String(length=100), nullable=False),
        sa.Column("file_size", sa.Integer(), nullable=False),
        sa.Column("category", project_file_category_enum, nullable=False),
        sa.Column("description", sa.String(length=500), nullable=True),
        sa.Column("uploaded_by", sa.Uuid(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["uploaded_by"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_project_files_project_id", "project_files", ["project_id"])
    op.create_index("ix_project_files_storage_key", "project_files", ["storage_key"], unique=True)
    op.create_index("ix_project_files_uploaded_by", "project_files", ["uploaded_by"])
    op.create_index("ix_project_files_created_at", "project_files", ["created_at"])
    op.create_index(
        "ix_project_files_project_category",
        "project_files",
        ["project_id", "category"],
        unique=False,
    )

    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        # NOT VALID preserves any pre-existing membership rows referencing
        # project UUIDs created before the projects table existed, while still
        # enforcing the constraint for new writes.
        op.execute(
            "ALTER TABLE project_memberships "
            "ADD CONSTRAINT fk_project_memberships_project_id "
            "FOREIGN KEY (project_id) REFERENCES projects (id) "
            "ON DELETE CASCADE NOT VALID"
        )
    else:
        op.create_foreign_key(
            "fk_project_memberships_project_id",
            "project_memberships",
            "projects",
            ["project_id"],
            ["id"],
            ondelete="CASCADE",
        )


def downgrade() -> None:
    op.drop_constraint(
        "fk_project_memberships_project_id",
        "project_memberships",
        type_="foreignkey",
    )
    op.drop_table("project_files")
    op.drop_table("projects")
    project_file_category_enum.drop(op.get_bind(), checkfirst=True)
    project_status_enum.drop(op.get_bind(), checkfirst=True)
