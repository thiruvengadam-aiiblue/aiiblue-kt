import '@testing-library/jest-dom/vitest';

import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ReactNode } from 'react';

import type { Project } from '../types/project.types';
import { ProjectWizard } from './project-wizard';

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
  user: undefined as { id: string; role: string } | undefined,
  create: vi.fn(),
  upload: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/features/auth', () => ({
  PERMISSIONS: { MANAGE_PROJECTS: 'projects:manage' },
  hasPermission: (user: { role: string } | null) => user?.role === 'ADMIN',
  useAuth: () => ({ user: mocks.user }),
}));

vi.mock('../hooks/use-projects', () => ({
  useCreateProject: () => ({ mutateAsync: mocks.create, isPending: false }),
  useUploadProjectFiles: () => ({ mutateAsync: mocks.upload, isPending: false }),
}));

vi.mock('@/components/ui/toast', () => ({
  toast: {
    success: mocks.toastSuccess,
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('../utils/project-analyzer', async (importOriginal) => {
  const original = await importOriginal<
    typeof import('../utils/project-analyzer')
  >();

  return {
    ...original,
    runDemoAnalysis: (
      values: Parameters<typeof original.runDemoAnalysis>[0],
      files: Parameters<typeof original.runDemoAnalysis>[1],
    ) => Promise.resolve(original.createDemoSuggestions(values, files)),
  };
});

const createdProject: Project = {
  id: '3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34',
  name: 'api notes knowledge base',
  shortDescription: 'Centralize requirements, architecture, and delivery notes for api notes.',
  detailedDescription: null,
  projectType: 'Knowledge platform',
  status: 'PLANNING',
  startDate: '2026-01-01',
  endDate: null,
  frontendTechnologies: ['Next.js', 'React'],
  backendTechnologies: ['FastAPI', 'Python'],
  database: 'PostgreSQL',
  orm: null,
  infrastructure: null,
  architectureDescription: null,
  apiType: null,
  authenticationMethod: null,
  additionalTechnicalNotes: null,
  createdAt: '2026-01-01T09:00:00Z',
  updatedAt: '2026-01-01T09:00:00Z',
};

function renderWizard() {
  return render(<ProjectWizard />);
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

  mocks.create.mockResolvedValue(createdProject);
  mocks.upload.mockResolvedValue({ items: [] });
  mocks.user = { id: 'admin-1', role: 'ADMIN' };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('Project creation wizard', () => {
  it('blocks employees from project creation', () => {
    mocks.user = { id: 'employee-1', role: 'EMPLOYEE' };
    renderWizard();

    expect(screen.getByText(/administrator access required/i)).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('creates a blank project and uploads only storable sources', async () => {
    const user = userEvent.setup();
    mocks.user = { id: 'admin-1', role: 'ADMIN' };
    renderWizard();

    await user.click(screen.getByRole('button', { name: /^next$/i }));
    await user.upload(
      screen.getByLabelText('Source files'),
      [
        new File(['# Brief'], 'brief.md', { type: 'text/markdown' }),
        new File(['docx bytes'], 'spec.docx', {
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        }),
      ],
    );
    expect(screen.getByText('Analysis only')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^next$/i }));
    await user.click(screen.getByRole('button', { name: /run demo analysis/i }));
    expect(
      await screen.findByText(/6 sample suggestions are ready/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^next$/i }));

    await user.type(screen.getByLabelText('Project name'), 'Knowledge portal');
    await user.type(
      screen.getByLabelText('Short description'),
      'Internal knowledge portal',
    );
    await user.type(screen.getByLabelText('Project type'), 'Platform');
    await user.click(
      screen.getByRole('button', { name: /continue to create/i }),
    );

    await user.click(screen.getByRole('button', { name: /create project/i }));

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Knowledge portal',
        shortDescription: 'Internal knowledge portal',
        projectType: 'Platform',
      }),
    );
    expect(mocks.upload).toHaveBeenCalledTimes(1);
    expect(mocks.upload).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: createdProject.id,
        category: 'DOCUMENTATION',
      }),
    );
    expect(
      await screen.findByText(/project created successfully/i),
    ).toBeInTheDocument();
  });

  it('applies accepted demo suggestions to the form', async () => {
    const user = userEvent.setup();
    renderWizard();

    await user.click(screen.getByRole('button', { name: /^next$/i }));
    await user.click(screen.getByRole('button', { name: /^next$/i }));
    await user.click(screen.getByRole('button', { name: /run demo analysis/i }));
    expect(
      await screen.findByText(/6 sample suggestions are ready/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^next$/i }));

    const acceptButtons = screen.getAllByRole('button', { name: 'Accept' });
    await user.click(acceptButtons[0]);

    expect(screen.getByLabelText('Project name')).toHaveValue(
      'Project knowledge knowledge base',
    );
  });

  it('recovers from a failed upload with retry', async () => {
    const user = userEvent.setup();
    mocks.upload
      .mockRejectedValueOnce(new Error('Upload failed'))
      .mockResolvedValueOnce({ items: [] });
    renderWizard();

    await user.click(screen.getByRole('button', { name: /^next$/i }));
    await user.upload(
      screen.getByLabelText('Source files'),
      new File(['# Brief'], 'brief.md', { type: 'text/markdown' }),
    );
    await user.click(screen.getByRole('button', { name: /^next$/i }));
    await user.click(screen.getByRole('button', { name: /run demo analysis/i }));
    expect(
      await screen.findByText(/6 sample suggestions are ready/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^next$/i }));

    await user.type(screen.getByLabelText('Project name'), 'Knowledge portal');
    await user.type(
      screen.getByLabelText('Short description'),
      'Internal knowledge portal',
    );
    await user.type(screen.getByLabelText('Project type'), 'Platform');
    await user.click(
      screen.getByRole('button', { name: /continue to create/i }),
    );
    await user.click(screen.getByRole('button', { name: /create project/i }));

    const retry = await screen.findByRole('button', {
      name: /retry 1 failed upload/i,
    });
    await user.click(retry);

    await waitFor(() => expect(mocks.upload).toHaveBeenCalledTimes(2));
    expect(
      screen.queryByRole('button', { name: /retry 1 failed upload/i }),
    ).not.toBeInTheDocument();
  });
});
