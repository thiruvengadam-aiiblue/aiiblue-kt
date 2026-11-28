import MockAdapter from 'axios-mock-adapter';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { apiClient } from '@/lib/api/api-client';

import { DEFAULT_PROJECT_LIST_FILTERS } from '../constants/projects.constants';
import type { ProjectFormValues } from '../types/project.types';
import {
  createProject,
  downloadProjectFile,
  listProjects,
  toProjectCreatePayload,
  uploadProjectFiles,
} from './projects.api';

const mock = new MockAdapter(apiClient);

const projectId = '3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34';
const fileId = '8f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f35';

const apiProject = {
  id: projectId,
  name: 'Knowledge portal',
  short_description: 'Internal knowledge portal',
  detailed_description: null,
  project_type: 'Knowledge platform',
  status: 'ACTIVE',
  start_date: '2026-01-01',
  end_date: null,
  frontend_technologies: ['Next.js'],
  backend_technologies: ['FastAPI'],
  database: null,
  orm: null,
  infrastructure: null,
  architecture_description: null,
  api_type: null,
  authentication_method: null,
  additional_technical_notes: null,
  created_at: '2026-01-01T09:00:00Z',
  updated_at: '2026-01-02T09:00:00Z',
};

const apiFile = {
  id: fileId,
  project_id: projectId,
  original_filename: 'brief.md',
  mime_type: 'text/markdown',
  file_size: 42,
  category: 'DOCUMENTATION',
  description: null,
  uploaded_by: null,
  created_at: '2026-01-03T09:00:00Z',
};

const formValues: ProjectFormValues = {
  name: 'Knowledge portal',
  shortDescription: 'Internal knowledge portal',
  detailedDescription: '',
  projectType: 'Knowledge platform',
  status: 'ACTIVE',
  startDate: '2026-01-01',
  endDate: '',
  frontendTechnologies: ['Next.js'],
  backendTechnologies: ['FastAPI'],
  database: '',
  orm: '',
  infrastructure: '',
  architectureDescription: '',
  apiType: '',
  authenticationMethod: '',
  additionalTechnicalNotes: '',
};

beforeEach(() => {
  mock.reset();
});

afterAll(() => {
  mock.restore();
});

describe('projects API', () => {
  it('maps list filters to the backend query parameters and parses projects', async () => {
    mock.onGet('/projects').reply(200, {
      items: [apiProject],
      total: 1,
      page: 2,
      page_size: 20,
    });

    const result = await listProjects({
      ...DEFAULT_PROJECT_LIST_FILTERS,
      search: 'portal',
      status: 'ACTIVE',
      projectType: 'Knowledge platform',
      page: 2,
      pageSize: 20,
    });

    const params = mock.history.get[0]?.params as URLSearchParams;
    expect(params.get('q')).toBe('portal');
    expect(params.get('status')).toBe('ACTIVE');
    expect(params.get('type')).toBe('Knowledge platform');
    expect(params.get('page')).toBe('2');
    expect(params.get('page_size')).toBe('20');
    expect(params.get('sort_by')).toBeNull();
    expect(params.get('sort_order')).toBeNull();
    expect(result.items[0]?.shortDescription).toBe('Internal knowledge portal');
    expect(result.pageSize).toBe(20);
  });

  it('converts blank optional form values to null in the create payload', () => {
    expect(toProjectCreatePayload(formValues)).toMatchObject({
      name: 'Knowledge portal',
      short_description: 'Internal knowledge portal',
      detailed_description: null,
      end_date: null,
      database: null,
      frontend_technologies: ['Next.js'],
      backend_technologies: ['FastAPI'],
    });
  });

  it('posts the create payload and parses the response', async () => {
    mock.onPost('/projects').reply(201, apiProject);

    const project = await createProject(formValues);

    expect(JSON.parse(String(mock.history.post[0]?.data))).toMatchObject({
      name: 'Knowledge portal',
      status: 'ACTIVE',
      start_date: '2026-01-01',
    });
    expect(project.id).toBe(projectId);
  });

  it('uploads FormData with one part per file and a category', async () => {
    mock.onPost(`/projects/${projectId}/files`).reply(201, { items: [apiFile] });
    const file = new File(['# Brief'], 'brief.md', { type: 'text/markdown' });

    const result = await uploadProjectFiles(
      projectId,
      [file],
      'DOCUMENTATION',
      'Project brief',
    );

    const request = mock.history.post[0];
    expect(request?.data).toBeInstanceOf(FormData);
    const body = request?.data as FormData;
    expect(body.getAll('files')).toHaveLength(1);
    expect(body.get('category')).toBe('DOCUMENTATION');
    expect(body.get('description')).toBe('Project brief');
    expect(result.items[0]?.originalFilename).toBe('brief.md');
  });

  it('requests downloads as blobs with the attachment flag', async () => {
    mock
      .onGet(`/projects/${projectId}/files/${fileId}/download`)
      .reply(200, 'bytes');

    await downloadProjectFile(projectId, fileId, true);

    expect(mock.history.get[0]?.params).toEqual({ download: true });
    expect(mock.history.get[0]?.responseType).toBe('blob');
  });
});
