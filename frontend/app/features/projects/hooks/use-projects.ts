'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';

import {
  DEFAULT_USER_LIST_FILTERS,
} from '@/features/users/constants/users.constants';
import { listUsers } from '@/features/users/api/users.api';

import * as projectsApi from '../api/projects.api';
import { parseProjectListFilters } from '../utils/project-filters';
import type {
  Project,
  ProjectFileCategory,
  ProjectFileFilters,
  ProjectFormValues,
  ProjectListFilters,
} from '../types/project.types';

export const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (filters: ProjectListFilters) => [...projectKeys.lists(), filters] as const,
  details: () => [...projectKeys.all, 'detail'] as const,
  detail: (projectId: string) => [...projectKeys.details(), projectId] as const,
  members: (projectId: string) =>
    [...projectKeys.detail(projectId), 'members'] as const,
  files: (projectId: string, filters: ProjectFileFilters) =>
    [...projectKeys.detail(projectId), 'files', filters] as const,
};

export function useProjectListFilters(): ProjectListFilters {
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  return useMemo(
    () => parseProjectListFilters(new URLSearchParams(query)),
    [query],
  );
}

export function useProjects(
  filters: ProjectListFilters,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: projectKeys.list(filters),
    queryFn: () => projectsApi.listProjects(filters),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

export function useProject(projectId: string | null) {
  return useQuery({
    queryKey: projectKeys.detail(projectId ?? 'none'),
    queryFn: () => {
      if (!projectId) throw new Error('A project ID is required');
      return projectsApi.getProject(projectId);
    },
    enabled: Boolean(projectId),
  });
}

export function useProjectFiles(
  projectId: string,
  filters: ProjectFileFilters,
) {
  return useQuery({
    queryKey: projectKeys.files(projectId, filters),
    queryFn: () => projectsApi.listProjectFiles(projectId, filters),
  });
}

export function useProjectMembers(projectId: string) {
  return useQuery({
    queryKey: projectKeys.members(projectId),
    queryFn: () => projectsApi.listProjectMembers(projectId),
  });
}

export function useAssignableEmployees(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ['users', 'list', { role: 'EMPLOYEE', is_active: true }],
    queryFn: () =>
      listUsers({
        ...DEFAULT_USER_LIST_FILTERS,
        role: 'EMPLOYEE',
        isActive: true,
        pageSize: 100,
      }),
    enabled: options.enabled ?? true,
  });
}

function useProjectMutation() {
  const queryClient = useQueryClient();

  function syncProject(project: Project) {
    queryClient.setQueryData(projectKeys.detail(project.id), project);
    void queryClient.invalidateQueries({ queryKey: projectKeys.all });
  }

  function refreshProject(projectId: string) {
    void queryClient.invalidateQueries({
      queryKey: projectKeys.detail(projectId),
    });
    void queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
  }

  return { syncProject, refreshProject };
}

export function useCreateProject() {
  const { syncProject } = useProjectMutation();

  return useMutation({
    mutationFn: (values: ProjectFormValues) => projectsApi.createProject(values),
    onSuccess: syncProject,
  });
}

export function useArchiveProject() {
  const { refreshProject } = useProjectMutation();

  return useMutation({
    mutationFn: (projectId: string) => projectsApi.archiveProject(projectId),
    onSuccess: (_project, projectId) => refreshProject(projectId),
  });
}

export function useAddProjectMembers() {
  const { refreshProject } = useProjectMutation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      projectId,
      userIds,
    }: {
      projectId: string;
      userIds: string[];
    }) => projectsApi.addProjectMembers(projectId, userIds),
    onSuccess: (_members, { projectId }) => {
      refreshProject(projectId);
      void queryClient.invalidateQueries({
        queryKey: projectKeys.members(projectId),
      });
    },
  });
}

export function useRemoveProjectMember() {
  const { refreshProject } = useProjectMutation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      projectId,
      userId,
    }: {
      projectId: string;
      userId: string;
    }) => projectsApi.removeProjectMember(projectId, userId),
    onSuccess: (_result, { projectId }) => {
      refreshProject(projectId);
      void queryClient.invalidateQueries({
        queryKey: projectKeys.members(projectId),
      });
    },
  });
}

export function useUploadProjectFiles() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      projectId,
      files,
      category,
      description,
      onProgress,
    }: {
      projectId: string;
      files: File[];
      category: ProjectFileCategory;
      description: string;
      onProgress?: (progress: number) => void;
    }) =>
      projectsApi.uploadProjectFiles(
        projectId,
        files,
        category,
        description,
        onProgress,
      ),
    onSuccess: (_result, { projectId }) => {
      void queryClient.invalidateQueries({
        queryKey: [...projectKeys.detail(projectId), 'files'],
      });
    },
  });
}

export function useDeleteProjectFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      projectId,
      fileId,
    }: {
      projectId: string;
      fileId: string;
    }) => projectsApi.deleteProjectFile(projectId, fileId),
    onSuccess: (_result, { projectId }) => {
      void queryClient.invalidateQueries({
        queryKey: [...projectKeys.detail(projectId), 'files'],
      });
    },
  });
}
