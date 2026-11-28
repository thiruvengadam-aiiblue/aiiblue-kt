import { z } from 'zod';

import {
  PROJECT_FILE_CATEGORIES,
  PROJECT_SORT_FIELDS,
  PROJECT_SORT_ORDERS,
  PROJECT_STATUSES,
  PROJECT_VALIDATION_MESSAGES,
} from '../constants/projects.constants';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const projectStatusSchema = z.enum(PROJECT_STATUSES);
export const projectFileCategorySchema = z.enum(PROJECT_FILE_CATEGORIES);
export const projectSortFieldSchema = z.enum(PROJECT_SORT_FIELDS);
export const projectSortOrderSchema = z.enum(PROJECT_SORT_ORDERS);

export type ProjectStatus = z.infer<typeof projectStatusSchema>;
export type ProjectFileCategory = z.infer<typeof projectFileCategorySchema>;
export type ProjectSortField = z.infer<typeof projectSortFieldSchema>;
export type ProjectSortOrder = z.infer<typeof projectSortOrderSchema>;

const apiProjectSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  short_description: z.string().min(1).max(500),
  detailed_description: z.string().min(1).max(10_000).nullable(),
  project_type: z.string().min(1).max(64),
  status: projectStatusSchema,
  start_date: z.string(),
  end_date: z.string().nullable(),
  frontend_technologies: z.array(z.string()),
  backend_technologies: z.array(z.string()),
  database: z.string().min(1).max(1_000).nullable(),
  orm: z.string().min(1).max(1_000).nullable(),
  infrastructure: z.string().min(1).max(1_000).nullable(),
  architecture_description: z.string().min(1).max(10_000).nullable(),
  api_type: z.string().min(1).max(1_000).nullable(),
  authentication_method: z.string().min(1).max(1_000).nullable(),
  additional_technical_notes: z.string().min(1).max(10_000).nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

function mapProject(project: z.infer<typeof apiProjectSchema>) {
  return {
    id: project.id,
    name: project.name,
    shortDescription: project.short_description,
    detailedDescription: project.detailed_description,
    projectType: project.project_type,
    status: project.status,
    startDate: project.start_date,
    endDate: project.end_date,
    frontendTechnologies: project.frontend_technologies,
    backendTechnologies: project.backend_technologies,
    database: project.database,
    orm: project.orm,
    infrastructure: project.infrastructure,
    architectureDescription: project.architecture_description,
    apiType: project.api_type,
    authenticationMethod: project.authentication_method,
    additionalTechnicalNotes: project.additional_technical_notes,
    createdAt: project.created_at,
    updatedAt: project.updated_at,
  };
}

export const projectSchema = apiProjectSchema.transform(mapProject);
export type Project = z.infer<typeof projectSchema>;

const apiProjectMemberSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  email: z.email(),
  full_name: z.string().min(1),
  role: z.enum(['ADMIN', 'EMPLOYEE']),
  assigned_at: z.string(),
});

export const projectMemberSchema = apiProjectMemberSchema.transform((member) => ({
  id: member.id,
  userId: member.user_id,
  email: member.email,
  fullName: member.full_name,
  role: member.role,
  assignedAt: member.assigned_at,
}));

export type ProjectMember = z.infer<typeof projectMemberSchema>;

export const projectDetailSchema = apiProjectSchema
  .extend({ members: z.array(apiProjectMemberSchema) })
  .transform((project) => ({
    ...mapProject(project),
    members: project.members.map((member) => projectMemberSchema.parse(member)),
  }));

export type ProjectDetail = z.infer<typeof projectDetailSchema>;

export const projectListResponseSchema = z
  .object({
    items: z.array(apiProjectSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    page_size: z.number().int().positive(),
  })
  .transform(({ items, page_size, ...pagination }) => ({
    items: items.map((item) => projectSchema.parse(item)),
    ...pagination,
    pageSize: page_size,
  }));

export type ProjectListResponse = z.infer<typeof projectListResponseSchema>;

export type ProjectListFilters = {
  search: string;
  status: ProjectStatus | null;
  projectType: string;
  page: number;
  pageSize: number;
  sortBy: ProjectSortField;
  sortOrder: ProjectSortOrder;
};

const apiProjectFileSchema = z.object({
  id: z.string().uuid(),
  project_id: z.string().uuid(),
  original_filename: z.string().min(1),
  mime_type: z.string().min(1),
  file_size: z.number().int().nonnegative(),
  category: projectFileCategorySchema,
  description: z.string().min(1).max(500).nullable(),
  uploaded_by: z.string().uuid().nullable(),
  created_at: z.string(),
});

export const projectFileSchema = apiProjectFileSchema.transform((file) => ({
  id: file.id,
  projectId: file.project_id,
  originalFilename: file.original_filename,
  mimeType: file.mime_type,
  fileSize: file.file_size,
  category: file.category,
  description: file.description,
  uploadedBy: file.uploaded_by,
  createdAt: file.created_at,
}));

export type ProjectFile = z.infer<typeof projectFileSchema>;

export const projectFileListResponseSchema = z
  .object({
    items: z.array(apiProjectFileSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    page_size: z.number().int().positive(),
  })
  .transform(({ items, page_size, ...pagination }) => ({
    items: items.map((item) => projectFileSchema.parse(item)),
    ...pagination,
    pageSize: page_size,
  }));

export type ProjectFileListResponse = z.infer<typeof projectFileListResponseSchema>;

export const projectFileUploadResponseSchema = z
  .object({ items: z.array(apiProjectFileSchema) })
  .transform(({ items }) => ({
    items: items.map((item) => projectFileSchema.parse(item)),
  }));

export type ProjectFileUploadResponse = z.infer<
  typeof projectFileUploadResponseSchema
>;

export type ProjectFileFilters = {
  category: ProjectFileCategory | null;
  page: number;
  pageSize: number;
};

export const projectFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, PROJECT_VALIDATION_MESSAGES.NAME_REQUIRED)
      .max(120, PROJECT_VALIDATION_MESSAGES.NAME_TOO_LONG),
    shortDescription: z
      .string()
      .trim()
      .min(1, PROJECT_VALIDATION_MESSAGES.SHORT_DESCRIPTION_REQUIRED)
      .max(500, PROJECT_VALIDATION_MESSAGES.SHORT_DESCRIPTION_TOO_LONG),
    detailedDescription: z
      .string()
      .trim()
      .max(10_000, PROJECT_VALIDATION_MESSAGES.LONG_DESCRIPTION_TOO_LONG),
    projectType: z
      .string()
      .trim()
      .min(1, PROJECT_VALIDATION_MESSAGES.TYPE_REQUIRED)
      .max(64, PROJECT_VALIDATION_MESSAGES.TYPE_TOO_LONG),
    status: projectStatusSchema,
    startDate: z
      .string()
      .min(1, PROJECT_VALIDATION_MESSAGES.START_DATE_REQUIRED)
      .refine(
        (value) => ISO_DATE_PATTERN.test(value),
        PROJECT_VALIDATION_MESSAGES.START_DATE_INVALID,
      ),
    endDate: z.string().refine(
      (value) => value === '' || ISO_DATE_PATTERN.test(value),
      PROJECT_VALIDATION_MESSAGES.END_DATE_INVALID,
    ),
    frontendTechnologies: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(64, PROJECT_VALIDATION_MESSAGES.TECHNOLOGY_TOO_LONG),
      )
      .max(30, PROJECT_VALIDATION_MESSAGES.TECHNOLOGIES_TOO_MANY),
    backendTechnologies: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(64, PROJECT_VALIDATION_MESSAGES.TECHNOLOGY_TOO_LONG),
      )
      .max(30, PROJECT_VALIDATION_MESSAGES.TECHNOLOGIES_TOO_MANY),
    database: z
      .string()
      .trim()
      .max(1_000, PROJECT_VALIDATION_MESSAGES.TECHNICAL_TEXT_TOO_LONG),
    orm: z
      .string()
      .trim()
      .max(1_000, PROJECT_VALIDATION_MESSAGES.TECHNICAL_TEXT_TOO_LONG),
    infrastructure: z
      .string()
      .trim()
      .max(1_000, PROJECT_VALIDATION_MESSAGES.TECHNICAL_TEXT_TOO_LONG),
    architectureDescription: z
      .string()
      .trim()
      .max(10_000, PROJECT_VALIDATION_MESSAGES.LONG_DESCRIPTION_TOO_LONG),
    apiType: z
      .string()
      .trim()
      .max(1_000, PROJECT_VALIDATION_MESSAGES.TECHNICAL_TEXT_TOO_LONG),
    authenticationMethod: z
      .string()
      .trim()
      .max(1_000, PROJECT_VALIDATION_MESSAGES.TECHNICAL_TEXT_TOO_LONG),
    additionalTechnicalNotes: z
      .string()
      .trim()
      .max(10_000, PROJECT_VALIDATION_MESSAGES.LONG_DESCRIPTION_TOO_LONG),
  })
  .refine(
    (values) =>
      values.endDate === '' || values.endDate >= values.startDate,
    {
      message: PROJECT_VALIDATION_MESSAGES.END_DATE_BEFORE_START,
      path: ['endDate'],
    },
  );

export type ProjectFormValues = z.infer<typeof projectFormSchema>;

export const projectFileUploadSchema = z.object({
  category: projectFileCategorySchema,
  description: z
    .string()
    .trim()
    .max(500, PROJECT_VALIDATION_MESSAGES.FILE_DESCRIPTION_TOO_LONG),
});

export type ProjectFileUploadValues = z.infer<typeof projectFileUploadSchema>;

export type ProjectSourceFile = {
  id: string;
  file: File;
  name: string;
  size: number;
  storable: boolean;
};

export type ProjectWizardSuggestion = {
  id: string;
  field: keyof ProjectFormValues;
  label: string;
  value: string | string[];
  provenance: string;
  rationale: string;
  decision: 'pending' | 'accepted' | 'edited' | 'rejected';
  editedValue?: string | string[];
};

export type ProjectCreationResult = {
  project: Project;
  uploads: Array<{
    name: string;
    status: 'pending' | 'uploading' | 'success' | 'failed';
    progress: number;
    error?: string;
  }>;
};
