import '@testing-library/jest-dom/vitest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { AnimationProvider } from '@/components/ui/animation-provider';
import {
  useAuth,
  type AuthContextValue,
  type AuthStatus,
  type AuthUser,
} from '@/features/auth';

import { Dashboard } from './dashboard';

vi.mock('@/features/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/auth')>();

  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

const adminUser: AuthUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'ada@example.com',
  fullName: 'Ada Lovelace',
  role: 'ADMIN',
  isActive: true,
  createdAt: '2025-04-10T12:00:00.000Z',
};

function mockAuth(user: AuthUser | null, status: AuthStatus) {
  const value: AuthContextValue = {
    status,
    user,
    isLoading: status === 'loading',
    login: vi.fn(async () => adminUser),
    logout: vi.fn(async () => {}),
    refreshSession: vi.fn(async () => {}),
    clearSession: vi.fn(),
  };

  vi.mocked(useAuth).mockReturnValue(value);
}

function renderDashboard() {
  return render(
    <AnimationProvider>
      <Dashboard />
    </AnimationProvider>,
  );
}

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
});

beforeEach(() => {
  mockAuth(adminUser, 'authenticated');
});

describe('Dashboard', () => {
  it('shows a loading state while authentication is pending', () => {
    mockAuth(null, 'loading');
    renderDashboard();

    expect(
      screen.getByRole('status', { name: /loading dashboard/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('shows real account details and role-appropriate destinations', () => {
    renderDashboard();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /welcome back, ada/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('ada@example.com')).toBeInTheDocument();
    expect(screen.getAllByText('Administrator').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Active').length).toBeGreaterThan(0);
    expect(screen.getByText('April 2025')).toBeInTheDocument();

    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));

    expect(hrefs).toContain('/projects');
    expect(hrefs).toContain('/chat');
    expect(hrefs).toContain('/settings');
    expect(hrefs).toContain('/users');
  });

  it('does not expose administration destinations to employees', () => {
    mockAuth({ ...adminUser, role: 'EMPLOYEE' }, 'authenticated');
    renderDashboard();

    expect(screen.getByRole('link', { name: /projects/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /users/i })).not.toBeInTheDocument();
    expect(screen.getAllByText('Employee').length).toBeGreaterThan(0);
  });

  it('reflects an inactive account status', () => {
    mockAuth({ ...adminUser, isActive: false }, 'authenticated');
    renderDashboard();

    expect(screen.getAllByText('Inactive').length).toBeGreaterThan(0);
  });
});
