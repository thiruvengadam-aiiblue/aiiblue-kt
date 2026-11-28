import '@testing-library/jest-dom/vitest';

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ReactNode } from 'react';

import { ProjectDetails } from './project-details';

vi.mock('framer-motion', () => ({
  useReducedMotion: () => true,
  AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
  m: {
    div: ({
      children,
      ...props
    }: { children: ReactNode } & Record<string, unknown>) => {
      const domProps = { ...props };
      delete domProps.initial;
      delete domProps.animate;
      delete domProps.exit;
      delete domProps.transition;
      return <div {...domProps}>{children}</div>;
    },
  },
}));

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  user: undefined as { id: string; role: string } | undefined,
  detail: vi.fn(),
  archive: vi.fn(),
  files: vi.fn(),
  upload: vi.fn(),
  removeFile: vi.fn(),
  download: vi.fn(),
  members: vi.fn(),
  assignable: vi.fn(),
  addMembers: vi.fn(),
  removeMember: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock('@/features/auth', () => ({
  PERMISSIONS: { MANAGE_PROJECTS: 'projects:manage' },
  hasPermission: (user: { role: string } | null) => user?.role === 'ADMIN',
  useAuth: () => ({ user: mocks.user }),
}));

vi.mock('../hooks/use-projects', () => ({
  useProject: mocks.detail,
  useArchiveProject: () => ({ mutateAsync: mocks.archive, isPending: false }),
  useProjectFiles: mocks.files,
  useUploadProjectFiles: () => ({ mutateAsync: mocks.upload, isPending: false }),
  useDeleteProjectFile: () => ({ mutateAsync: mocks.removeFile, isPending: false }),
  useAssignableEmployees: mocks.assignable,
  useAddProjectMembers: () => ({ mutateAsync: mocks.addMembers, isPending: false }),
  useRemoveProjectMember: () => ({ mutateAsync: mocks.removeMember, isPending: false }),
}));

vi.mock('../api/projects.api', () => ({
  downloadProjectFile: mocks.download,
}));

vi.mock('@/components/ui/toast', () => ({
  toast: {
    success: mocks.toastSuccess,
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

const projectId = '3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34';
const fileId = '8f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f35';

const project = {
  id: projectId,
  name: 'Knowledge portal',
  shortDescription: 'Internal knowledge portal',
  detailedDescription: 'Detailed architecture notes.',
  projectType: 'Knowledge platform',
  status: 'ACTIVE',
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  frontendTechnologies: ['Next.js', 'React'],
  backendTechnologies: ['FastAPI'],
  database: 'PostgreSQL',
  orm: 'SQLAlchemy',
  infrastructure: 'Docker',
  architectureDescription: 'Modular monolith',
  apiType: 'REST',
  authenticationMethod: 'JWT cookies',
  additionalTechnicalNotes: 'Local file storage',
  createdAt: '2026-01-01T09:00:00Z',
  updatedAt: '2026-01-02T09:00:00Z',
  members: [
    {
      id: 'membership-1',
      projectId,
      userId: 'employee-1',
      fullName: 'Grace Hopper',
      email: 'grace@example.com',
      role: 'EMPLOYEE',
      assignedAt: '2026-01-05T09:00:00Z',
    },
  ],
};

const file = {
  id: fileId,
  projectId,
  originalFilename: 'brief.md',
  mimeType: 'text/markdown',
  fileSize: 42,
  category: 'DOCUMENTATION',
  description: 'Project brief',
  uploadedBy: null,
  createdAt: '2026-01-03T09:00:00Z',
};

function apiError(status: number): AxiosError {
  const error = new AxiosError('Request failed');
  Object.assign(error, {
    response: {
      status,
      statusText: '',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { detail: 'Forbidden' },
    },
  });
  return error;
}

function renderDetails() {
  return render(<ProjectDetails projectId={projectId} />);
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

  mocks.user = { id: 'admin-1', role: 'ADMIN' };
  mocks.detail.mockReturnValue({
    isPending: false,
    isError: false,
    error: null,
    data: project,
    refetch: vi.fn(),
  });
  mocks.archive.mockResolvedValue(project);
  mocks.files.mockReturnValue({
    isPending: false,
    isFetching: false,
    isError: false,
    error: null,
    data: { items: [file], total: 1, page: 1, pageSize: 12 },
    refetch: vi.fn(),
  });
  mocks.upload.mockResolvedValue({ items: [] });
  mocks.removeFile.mockResolvedValue(undefined);
  mocks.download.mockResolvedValue(new Blob(['bytes']));
  mocks.assignable.mockReturnValue({
    isPending: false,
    isError: false,
    error: null,
    data: {
      items: [
        {
          id: 'employee-2',
          email: 'linus@example.com',
          fullName: 'Linus Torvalds',
          role: 'EMPLOYEE',
        },
      ],
      total: 1,
    },
  });
  mocks.addMembers.mockResolvedValue([]);
  mocks.removeMember.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('Project details', () => {
  it('shows overview, technical details, and the chat placeholder', () => {
    renderDetails();

    expect(
      screen.getByRole('heading', { name: 'Knowledge portal' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Detailed architecture notes.')).toBeInTheDocument();
    expect(screen.getByText('PostgreSQL')).toBeInTheDocument();
    expect(screen.getByText('Project chat is coming soon')).toBeInTheDocument();
  });

  it('shows an access-denied state for unauthorized employees', () => {
    mocks.detail.mockReturnValue({
      isPending: false,
      isError: true,
      error: apiError(403),
      refetch: vi.fn(),
    });
    renderDetails();

    expect(screen.getByText('Project access denied')).toBeInTheDocument();
  });

  it('archives a project for administrators but hides the action from employees', async () => {
    const user = userEvent.setup();
    const { unmount } = renderDetails();

    await user.click(screen.getByRole('button', { name: /^archive$/i }));
    await user.click(
      screen.getByRole('button', { name: /archive project/i }),
    );
    await waitFor(() => expect(mocks.archive).toHaveBeenCalledWith(projectId));
    expect(mocks.push).toHaveBeenCalledWith('/projects');
    unmount();

    mocks.user = { id: 'employee-1', role: 'EMPLOYEE' };
    renderDetails();
    expect(
      screen.queryByRole('button', { name: /^archive$/i }),
    ).not.toBeInTheDocument();
  });

  it('filters, uploads, downloads, and deletes project files', async () => {
    const user = userEvent.setup();
    renderDetails();

    await user.click(screen.getByRole('tab', { name: /documents & assets/i }));

    expect(screen.getByText('brief.md')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /download brief.md/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /download brief.md/i }));
    expect(mocks.download).toHaveBeenCalledWith(projectId, fileId, true);

    await user.click(screen.getByRole('button', { name: /upload files/i }));
    const fileInput = screen.getByLabelText('Files');
    fireEvent.change(fileInput, {
      target: {
        files: [
          new File(['# Notes'], 'notes.md', { type: 'text/markdown' }),
          new File(['docx'], 'spec.docx', {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          }),
        ],
      },
    });
    expect(
      screen.getByText(/docx files cannot be stored/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^upload 1$/i }));
    expect(mocks.upload).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId,
        category: 'DOCUMENTATION',
      }),
    );

    await user.click(screen.getByRole('button', { name: /delete brief.md/i }));
    await user.click(screen.getByRole('button', { name: /delete file/i }));
    expect(mocks.removeFile).toHaveBeenCalledWith({
      projectId,
      fileId,
    });
  });

  it('assigns and removes project members for administrators', async () => {
    const user = userEvent.setup();
    renderDetails();

    await user.click(screen.getByRole('tab', { name: /^team$/i }));
    await user.click(
      screen.getByRole('button', { name: /assign employees/i }),
    );

    expect(screen.getByText('Linus Torvalds')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /linus torvalds/i }));
    await user.click(screen.getByRole('button', { name: /^assign 1$/i }));
    expect(mocks.addMembers).toHaveBeenCalledWith({
      projectId,
      userIds: ['employee-2'],
    });

    await user.click(
      screen.getByRole('button', { name: /remove grace hopper/i }),
    );
    await user.click(screen.getByRole('button', { name: /remove member/i }));
    expect(mocks.removeMember).toHaveBeenCalledWith({
      projectId,
      userId: 'employee-1',
    });
  });
});
