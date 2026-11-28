import type { SelectOption } from '@/components/ui/select';

import type {
  ProjectFileCategory,
  ProjectListFilters,
  ProjectSortField,
  ProjectSortOrder,
  ProjectStatus,
} from '../types/project.types';

export const PROJECTS_ROUTE = '/projects';

export const PROJECTS_API_ENDPOINTS = {
  LIST: '/projects',
  DETAIL: (projectId: string) => `/projects/${projectId}`,
  ARCHIVE: (projectId: string) => `/projects/${projectId}/archive`,
  MEMBERS: (projectId: string) => `/projects/${projectId}/members`,
  MEMBER: (projectId: string, userId: string) =>
    `/projects/${projectId}/members/${userId}`,
  FILES: (projectId: string) => `/projects/${projectId}/files`,
  FILE: (projectId: string, fileId: string) =>
    `/projects/${projectId}/files/${fileId}`,
  FILE_DOWNLOAD: (projectId: string, fileId: string) =>
    `/projects/${projectId}/files/${fileId}/download`,
} as const;

export const PROJECT_STATUSES = [
  'PLANNING',
  'IN_DEVELOPMENT',
  'ACTIVE',
  'COMPLETED',
  'ARCHIVED',
] as const;

export const PROJECT_FILE_CATEGORIES = [
  'DOCUMENTATION',
  'ARCHITECTURE',
  'API_DOCUMENTATION',
  'DESIGN',
  'MEDIA',
  'TECHNICAL',
  'OTHER',
] as const;

export const PROJECT_SORT_FIELDS = [
  'created_at',
  'name',
  'project_type',
  'start_date',
  'status',
] as const;

export const PROJECT_SORT_ORDERS = ['asc', 'desc'] as const;

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNING: 'Planning',
  IN_DEVELOPMENT: 'In development',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived',
};

export const PROJECT_FILE_CATEGORY_LABELS: Record<ProjectFileCategory, string> = {
  DOCUMENTATION: 'Documentation',
  ARCHITECTURE: 'Architecture',
  API_DOCUMENTATION: 'API documentation',
  DESIGN: 'Design',
  MEDIA: 'Media',
  TECHNICAL: 'Technical',
  OTHER: 'Other',
};

export const PROJECT_STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...PROJECT_STATUSES.map((status) => ({
    value: status,
    label: PROJECT_STATUS_LABELS[status],
  })),
] as const satisfies ReadonlyArray<SelectOption>;

export const PROJECT_STATUS_FORM_OPTIONS: ReadonlyArray<SelectOption> =
  PROJECT_STATUSES.map((status) => ({
    value: status,
    label: PROJECT_STATUS_LABELS[status],
  }));

export const PROJECT_FILE_CATEGORY_OPTIONS: ReadonlyArray<SelectOption> =
  PROJECT_FILE_CATEGORIES.map((category) => ({
    value: category,
    label: PROJECT_FILE_CATEGORY_LABELS[category],
  }));

export const PROJECT_FILE_FILTER_OPTIONS = [
  { value: '', label: 'All categories' },
  ...PROJECT_FILE_CATEGORY_OPTIONS,
] as const satisfies ReadonlyArray<SelectOption>;

export const PROJECT_SORT_OPTIONS = [
  { value: 'created_at', label: 'Created date' },
  { value: 'name', label: 'Name' },
  { value: 'project_type', label: 'Project type' },
  { value: 'start_date', label: 'Start date' },
  { value: 'status', label: 'Status' },
] as const satisfies ReadonlyArray<{
  value: ProjectSortField;
  label: string;
}>;

export const PROJECT_SORT_ORDER_OPTIONS = [
  { value: 'desc', label: 'Newest first' },
  { value: 'asc', label: 'Oldest first' },
] as const satisfies ReadonlyArray<{
  value: ProjectSortOrder;
  label: string;
}>;

export const PROJECT_PAGE_SIZE_OPTIONS = [12, 20, 50] as const;

export const DEFAULT_PROJECT_LIST_FILTERS = {
  search: '',
  status: null,
  projectType: '',
  page: 1,
  pageSize: 12,
  sortBy: 'created_at',
  sortOrder: 'desc',
} as const satisfies ProjectListFilters;

export const PROJECT_VALIDATION_MESSAGES = {
  NAME_REQUIRED: 'Project name is required',
  NAME_TOO_LONG: 'Project name must be 120 characters or fewer',
  SHORT_DESCRIPTION_REQUIRED: 'Add a short description',
  SHORT_DESCRIPTION_TOO_LONG: 'Short description must be 500 characters or fewer',
  LONG_DESCRIPTION_TOO_LONG: 'Description must be 10,000 characters or fewer',
  TYPE_REQUIRED: 'Project type is required',
  TYPE_TOO_LONG: 'Project type must be 64 characters or fewer',
  START_DATE_REQUIRED: 'Start date is required',
  START_DATE_INVALID: 'Enter a valid start date',
  END_DATE_INVALID: 'Enter a valid end date',
  END_DATE_BEFORE_START: 'End date must be on or after the start date',
  TECHNOLOGY_TOO_LONG: 'Each technology must be 64 characters or fewer',
  TECHNOLOGIES_TOO_MANY: 'Add no more than 30 technologies',
  TECHNICAL_TEXT_TOO_LONG: 'Use 1,000 characters or fewer',
  FILE_DESCRIPTION_TOO_LONG: 'Description must be 500 characters or fewer',
  MEMBERS_REQUIRED: 'Select at least one employee',
} as const;

export const PROJECT_WIZARD_STEPS = [
  { id: 'method', label: 'Method', hint: 'Choose how to begin' },
  { id: 'sources', label: 'Sources', hint: 'Add optional files' },
  { id: 'analysis', label: 'Analysis', hint: 'Review demo suggestions' },
  { id: 'review', label: 'Review', hint: 'Confirm project details' },
  { id: 'create', label: 'Create', hint: 'Save and upload' },
] as const;

export type ProjectWizardStepId = (typeof PROJECT_WIZARD_STEPS)[number]['id'];

export const PROJECT_SOURCE_EXTENSIONS = ['.pdf', '.docx', '.md', '.txt'] as const;
export const PROJECT_UPLOADABLE_SOURCE_EXTENSIONS = ['.pdf', '.md', '.txt'] as const;

/** The backend rejects DOCX because its storage validator does not accept it yet. */
export const PROJECT_STORABLE_EXTENSIONS = [
  '.csv',
  '.gif',
  '.json',
  '.jpg',
  '.jpeg',
  '.md',
  '.pdf',
  '.png',
  '.txt',
  '.webp',
] as const;

export const PROJECT_MAX_WIZARD_ASSETS = 10;
export const PROJECT_MAX_FILES_PER_UPLOAD = 10;
