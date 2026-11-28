import '@testing-library/jest-dom/vitest';

import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AnimationProvider } from '@/components/ui/animation-provider';

import { DEFAULT_PROJECT_LIST_FILTERS } from '../constants/projects.constants';
import type { Project } from '../types/project.types';
import { Projects } from './projects';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  useProjects: vi.fn(),
  useProjectListFilters: vi.fn(),
  useAuth: vi.fn(),
  hasPermission: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));

vi.mock('@/features/auth', () => ({
  useAuth: mocks.useAuth,
  hasPermission: mocks.hasPermission,
  PERMISSIONS: { MANAGE_PROJECTS: 'projects:manage' },
}));

vi.mock('../hooks/use-projects', () => ({
  useProjects: mocks.useProjects,
  useProjectListFilters: mocks.useProjectListFilters,
}));

vi.mock('@/components/ui/toast', () => ({
  toast: {
    success: mocks.toastSuccess,
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

const admin = { id: 'admin-1', role: 'ADMIN' };
const employee = { id: 'employee-1', role: 'EMPLOYEE' };

const project: Project = {
  id: '3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34',
  name: 'Knowledge portal',
  shortDescription: 'Internal knowledge portal',
  detailedDescription: null,
  projectType: 'Knowledge platform',
  status: 'ACTIVE',
  startDate: '2026-01-01',
  endDate: null,
  frontendTechnologies: ['Next.js'],
  backendTechnologies: ['FastAPI'],
  database: 'PostgreSQL',
  orm: null,
  infrastructure: null,
  architectureDescription: null,
  apiType: null,
  authenticationMethod: null,
  additionalTechnicalNotes: null,
  createdAt: '2026-01-01T09:00:00Z',
  updatedAt: '2026-01-02T09:00:00Z',
};

function renderProjects() {
  return render(
    <AnimationProvider>
      <Projects />
    </AnimationProvider>,
  );
}

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );

  mocks.useProjectListFilters.mockReturnValue(DEFAULT_PROJECT_LIST_FILTERS);
  mocks.useAuth.mockReturnValue({ user: admin });
  mocks.hasPermission.mockImplementation(
    (user: { role: string } | null) => user?.role === 'ADMIN',
  );
  mocks.useProjects.mockReturnValue({
    isPending: false,
    isError: false,
    isFetching: false,
    data: { items: [project], total: 1, page: 1, pageSize: 12 },
    refetch: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('Projects explorer', () => {
  it('shows the create action and project cards to administrators', async () => {
    const user = userEvent.setup();
    renderProjects();

    expect(
      screen.getByRole('button', { name: /new project/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Knowledge portal')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /new project/i }));
    expect(mocks.push).toHaveBeenCalledWith('/projects/new');
  });

  it('hides management actions and explains visibility for employees', () => {
    mocks.useAuth.mockReturnValue({ user: employee });
    mocks.hasPermission.mockImplementation(() => false);
    renderProjects();

    expect(
      screen.queryByRole('button', { name: /new project/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Access is limited to projects assigned to your account/i),
    ).toBeInTheDocument();
  });

  it('updates the URL when search filters are applied', async () => {
    const user = userEvent.setup();
    renderProjects();

    await user.type(screen.getByLabelText('Search projects'), 'portal');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith('/projects?q=portal', {
        scroll: false,
      }),
    );
  });

  it('renders a recoverable error state when access is denied', async () => {
    const refetch = vi.fn();
    const error = new AxiosError('Forbidden');
    Object.assign(error, {
      response: { status: 403, data: { detail: 'Forbidden' } },
    });
    mocks.useProjects.mockReturnValue({
      isPending: false,
      isError: true,
      isFetching: false,
      error,
      refetch,
    });

    const user = userEvent.setup();
    renderProjects();

    expect(screen.getByRole('alert')).toHaveTextContent('Access denied');
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(refetch).toHaveBeenCalled();
  });

  it('shows an empty state with reset and create actions', () => {
    mocks.useProjects.mockReturnValue({
      isPending: false,
      isError: false,
      isFetching: false,
      data: { items: [], total: 0, page: 1, pageSize: 12 },
      refetch: vi.fn(),
    });

    renderProjects();

    expect(screen.getByText('No projects found')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /clear filters/i }),
    ).toBeInTheDocument();
  });
});
