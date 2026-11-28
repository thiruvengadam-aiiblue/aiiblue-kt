from datetime import date, datetime
from typing import Annotated, Self
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

from app.modules.auth.authorization.constants import UserRole
from app.modules.projects.constants import (
    INVALID_PROJECT_DATE_RANGE_DETAIL,
    MAX_PROJECT_FILE_DESCRIPTION_LENGTH,
    ProjectFileCategory,
    ProjectStatus,
)
from app.modules.users.schemas import EmailAddress


def _strip(value: object) -> object:
    return value.strip() if isinstance(value, str) else value


def _unique_values(values: list[object]) -> list[object]:
    seen: set[object] = set()
    result: list[object] = []
    for value in values:
        if value not in seen:
            seen.add(value)
            result.append(value)
    return result


ProjectName = Annotated[
    str, BeforeValidator(_strip), StringConstraints(min_length=1, max_length=120)
]
ProjectType = Annotated[
    str, BeforeValidator(_strip), StringConstraints(min_length=1, max_length=64)
]
ShortDescription = Annotated[
    str, BeforeValidator(_strip), StringConstraints(min_length=1, max_length=500)
]
LongDescription = Annotated[
    str, BeforeValidator(_strip), StringConstraints(min_length=1, max_length=10_000)
]
TechnicalText = Annotated[
    str, BeforeValidator(_strip), StringConstraints(min_length=1, max_length=1_000)
]
Technology = Annotated[
    str, BeforeValidator(_strip), StringConstraints(min_length=1, max_length=64)
]
TechnologyList = Annotated[list[Technology], AfterValidator(_unique_values)]
FileDescription = Annotated[
    str, BeforeValidator(_strip), StringConstraints(min_length=1, max_length=500)
]


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: ProjectName
    short_description: ShortDescription
    detailed_description: LongDescription | None = None
    project_type: ProjectType
    status: ProjectStatus = ProjectStatus.PLANNING
    start_date: date
    end_date: date | None = None
    frontend_technologies: TechnologyList = Field(default_factory=list, max_length=30)
    backend_technologies: TechnologyList = Field(default_factory=list, max_length=30)
    database: TechnicalText | None = None
    orm: TechnicalText | None = None
    infrastructure: TechnicalText | None = None
    architecture_description: LongDescription | None = None
    api_type: TechnicalText | None = None
    authentication_method: TechnicalText | None = None
    additional_technical_notes: LongDescription | None = None

    @model_validator(mode="after")
    def validate_date_range(self) -> Self:
        if self.end_date is not None and self.end_date < self.start_date:
            raise ValueError(INVALID_PROJECT_DATE_RANGE_DETAIL)
        return self


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: ProjectName | None = None
    short_description: ShortDescription | None = None
    detailed_description: LongDescription | None = None
    project_type: ProjectType | None = None
    status: ProjectStatus | None = None
    start_date: date | None = None
    end_date: date | None = None
    frontend_technologies: TechnologyList | None = Field(
        default=None, max_length=30
    )
    backend_technologies: TechnologyList | None = Field(
        default=None, max_length=30
    )
    database: TechnicalText | None = None
    orm: TechnicalText | None = None
    infrastructure: TechnicalText | None = None
    architecture_description: LongDescription | None = None
    api_type: TechnicalText | None = None
    authentication_method: TechnicalText | None = None
    additional_technical_notes: LongDescription | None = None

    @model_validator(mode="after")
    def require_at_least_one_field(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("At least one project field must be provided")
        return self

    @model_validator(mode="after")
    def reject_null_required_fields(self) -> Self:
        for field in ("name", "short_description", "project_type", "status", "start_date"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self

    @model_validator(mode="after")
    def validate_date_range(self) -> Self:
        if (
            self.start_date is not None
            and self.end_date is not None
            and self.end_date < self.start_date
        ):
            raise ValueError(INVALID_PROJECT_DATE_RANGE_DETAIL)
        return self


class ProjectRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: ProjectName
    short_description: ShortDescription
    detailed_description: LongDescription | None
    project_type: ProjectType
    status: ProjectStatus
    start_date: date
    end_date: date | None
    frontend_technologies: TechnologyList
    backend_technologies: TechnologyList
    database: TechnicalText | None
    orm: TechnicalText | None
    infrastructure: TechnicalText | None
    architecture_description: LongDescription | None
    api_type: TechnicalText | None
    authentication_method: TechnicalText | None
    additional_technical_notes: LongDescription | None
    created_at: datetime
    updated_at: datetime


class ProjectMemberRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    email: EmailAddress
    full_name: str
    role: UserRole
    assigned_at: datetime


class ProjectDetailResponse(ProjectRead):
    members: list[ProjectMemberRead]


class ProjectListResponse(BaseModel):
    items: list[ProjectRead]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)


class ProjectMemberIdsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_ids: Annotated[
        list[UUID], AfterValidator(_unique_values), Field(min_length=1, max_length=100)
    ]


class ProjectFileRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    original_filename: str
    mime_type: str
    file_size: int = Field(ge=0)
    category: ProjectFileCategory
    description: Annotated[
        str,
        StringConstraints(
            min_length=1, max_length=MAX_PROJECT_FILE_DESCRIPTION_LENGTH
        ),
    ] | None
    uploaded_by: UUID | None
    created_at: datetime


class ProjectFileListResponse(BaseModel):
    items: list[ProjectFileRead]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)


class ProjectFileUploadResponse(BaseModel):
    items: list[ProjectFileRead]
