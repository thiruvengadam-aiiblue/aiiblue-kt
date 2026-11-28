import { apiClient } from '@/lib/api/api-client';

import { PROJECTS_API_ENDPOINTS } from '../constants/projects.constants';
import type {
  Project,
  ProjectDetail,
  ProjectFileCategory,
  ProjectFileFilters,
  ProjectFormValues,
  ProjectListFilters,
  ProjectMember,
} from '../types/project.types';
import {
  projectDetailSchema,
  projectFileListResponseSchema,
  projectFileUploadResponseSchema,
  projectListResponseSchema,
  projectMemberSchema,
  projectSchema,
} from '../types/project.types';
import { projectFiltersToSearchParams } from '../utils/project-filters';

type UploadProgressCallback = (progress: number) => void;

function optionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function toProjectCreatePayload(values: ProjectFormValues) {
  return {
    name: values.name.trim(),
    short_description: values.shortDescription.trim(),
    detailed_description: optionalText(values.detailedDescription),
    project_type: values.projectType.trim(),
    status: values.status,
    start_date: values.startDate,
    end_date: optionalText(values.endDate),
    frontend_technologies: values.frontendTechnologies
      .map((value) => value.trim())
      .filter(Boolean),
    backend_technologies: values.backendTechnologies
      .map((value) => value.trim())
      .filter(Boolean),
    database: optionalText(values.database),
    orm: optionalText(values.orm),
    infrastructure: optionalText(values.infrastructure),
    architecture_description: optionalText(values.architectureDescription),
    api_type: optionalText(values.apiType),
    authentication_method: optionalText(values.authenticationMethod),
    additional_technical_notes: optionalText(values.additionalTechnicalNotes),
  };
}

export async function listProjects(
  filters: ProjectListFilters,
): Promise<Awaited<ReturnType<typeof projectListResponseSchema.parse>>> {
  const { data } = await apiClient.get<unknown>(PROJECTS_API_ENDPOINTS.LIST, {
    params: projectFiltersToSearchParams(filters),
  });

  return projectListResponseSchema.parse(data);
}

export async function getProject(projectId: string): Promise<ProjectDetail> {
  const { data } = await apiClient.get<unknown>(
    PROJECTS_API_ENDPOINTS.DETAIL(projectId),
  );
  return projectDetailSchema.parse(data);
}

export async function createProject(values: ProjectFormValues): Promise<Project> {
  const { data } = await apiClient.post<unknown>(
    PROJECTS_API_ENDPOINTS.LIST,
    toProjectCreatePayload(values),
  );
  return projectSchema.parse(data);
}

export async function archiveProject(projectId: string): Promise<Project> {
  const { data } = await apiClient.patch<unknown>(
    PROJECTS_API_ENDPOINTS.ARCHIVE(projectId),
  );
  return projectSchema.parse(data);
}

export async function listProjectMembers(
  projectId: string,
): Promise<ProjectMember[]> {
  const { data } = await apiClient.get<unknown>(
    PROJECTS_API_ENDPOINTS.MEMBERS(projectId),
  );
  return zArrayParse(data);
}

function zArrayParse(data: unknown): ProjectMember[] {
  const schema = projectMemberSchema.array();
  return schema.parse(data);
}

export async function addProjectMembers(
  projectId: string,
  userIds: readonly string[],
): Promise<ProjectMember[]> {
  const { data } = await apiClient.post<unknown>(
    PROJECTS_API_ENDPOINTS.MEMBERS(projectId),
    { user_ids: [...userIds] },
  );
  return zArrayParse(data);
}

export async function removeProjectMember(
  projectId: string,
  userId: string,
): Promise<void> {
  await apiClient.delete(PROJECTS_API_ENDPOINTS.MEMBER(projectId, userId));
}

export async function listProjectFiles(
  projectId: string,
  filters: ProjectFileFilters,
): Promise<Awaited<ReturnType<typeof projectFileListResponseSchema.parse>>> {
  const params: Record<string, string | number> = {
    page: filters.page,
    page_size: filters.pageSize,
  };
  if (filters.category) params.category = filters.category;

  const { data } = await apiClient.get<unknown>(
    PROJECTS_API_ENDPOINTS.FILES(projectId),
    { params },
  );
  return projectFileListResponseSchema.parse(data);
}

export async function uploadProjectFiles(
  projectId: string,
  files: readonly File[],
  category: ProjectFileCategory,
  description: string,
  onProgress?: UploadProgressCallback,
): Promise<Awaited<ReturnType<typeof projectFileUploadResponseSchema.parse>>> {
  const body = new FormData();
  for (const file of files) body.append('files', file);
  body.append('category', category);
  if (description.trim()) body.append('description', description.trim());

  const { data } = await apiClient.post<unknown>(
    PROJECTS_API_ENDPOINTS.FILES(projectId),
    body,
    {
      headers: { 'Content-Type': undefined },
      onUploadProgress: onProgress
        ? (event) => {
            if (typeof event.progress === 'number') {
              onProgress(Math.min(100, Math.max(0, Math.round(event.progress * 100))));
            }
          }
        : undefined,
    },
  );

  return projectFileUploadResponseSchema.parse(data);
}

export async function deleteProjectFile(
  projectId: string,
  fileId: string,
): Promise<void> {
  await apiClient.delete(PROJECTS_API_ENDPOINTS.FILE(projectId, fileId));
}

export async function downloadProjectFile(
  projectId: string,
  fileId: string,
  attachment: boolean,
): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(
    PROJECTS_API_ENDPOINTS.FILE_DOWNLOAD(projectId, fileId),
    {
      params: { download: attachment },
      responseType: 'blob',
    },
  );

  return data;
}
