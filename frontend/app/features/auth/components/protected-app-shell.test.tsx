import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { AnimationProvider } from '@/components/ui/animation-provider';

type Status = 'loading' | 'authenticated' | 'unauthenticated';

const { replace, logout, state } = vi.hoisted(() => ({
  replace: vi.fn(),
  logout: vi.fn(),
  state: {
    status: 'loading' as Status,
    role: 'ADMIN' as 'ADMIN' | 'EMPLOYEE',
    pathname: '/dashboard',
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => state.pathname,
}));

vi.mock('next-themes', () => ({
  useTheme: () => ({
    theme: 'system',
    setTheme: vi.fn(),
    resolvedTheme: 'light',
    themes: ['light', 'dark', 'system'],
  }),
}));

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    status: state.status,
    user: {
      id: '3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34',
      email: 'admin@example.com',
      fullName: 'Ada Administrator',
      role: state.role,
      isActive: true,
      createdAt: '2026-01-12T09:30:00Z',
    },
    logout,
  }),
}));

import { ProtectedAppShell } from './protected-app-shell';

function renderShell(children: ReactNode) {
  return render(<AnimationProvider>{children}</AnimationProvider>);
}

beforeEach(() => {
  replace.mockReset();
  logout.mockReset();
  state.status = 'authenticated';
  state.role = 'ADMIN';
  state.pathname = '/dashboard';
  window.history.replaceState({}, '', state.pathname);
});

describe('ProtectedAppShell', () => {
  it('does not render protected content while authentication is unresolved', () => {
    state.status = 'loading';

    const { container } = renderShell(
      <ProtectedAppShell>
        <p>protected content</p>
      </ProtectedAppShell>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading AiiKT');
    expect(screen.queryByText('protected content')).not.toBeInTheDocument();
    expect(container.querySelector('nav')).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated users and preserves the intended destination', async () => {
    state.status = 'unauthenticated';
    state.pathname = '/projects';
    window.history.replaceState({}, '', '/projects?view=all');

    renderShell(
      <ProtectedAppShell>
        <p>protected content</p>
      </ProtectedAppShell>,
    );

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith('/login?next=%2Fprojects%3Fview%3Dall'),
    );
    expect(screen.queryByText('protected content')).not.toBeInTheDocument();
  });

  it('renders all ADMIN navigation modules', () => {
    renderShell(
      <ProtectedAppShell>
        <p>protected content</p>
      </ProtectedAppShell>,
    );

    const navigation = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(navigation).toHaveTextContent('Dashboard');
    expect(navigation).toHaveTextContent('Projects');
    expect(navigation).toHaveTextContent('Chat');
    expect(navigation).toHaveTextContent('Settings');
    expect(navigation).toHaveTextContent('Users');
    expect(screen.getByText('protected content')).toBeInTheDocument();
  });

  it('hides the admin-only Users module from EMPLOYEE navigation', () => {
    state.role = 'EMPLOYEE';

    renderShell(
      <ProtectedAppShell>
        <p>protected content</p>
      </ProtectedAppShell>,
    );

    const navigation = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(navigation).toHaveTextContent('Dashboard');
    expect(navigation).toHaveTextContent('Projects');
    expect(navigation).toHaveTextContent('Chat');
    expect(navigation).toHaveTextContent('Settings');
    expect(navigation).not.toHaveTextContent('Users');
  });

  it('redirects employees away from unauthorized routes', async () => {
    state.role = 'EMPLOYEE';
    state.pathname = '/users';

    renderShell(
      <ProtectedAppShell>
        <p>protected content</p>
      </ProtectedAppShell>,
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(screen.queryByText('protected content')).not.toBeInTheDocument();
  });

  it('logs out from the user menu and returns to login', async () => {
    const event = userEvent.setup();
    logout.mockResolvedValue(undefined);

    renderShell(
      <ProtectedAppShell>
        <p>protected content</p>
      </ProtectedAppShell>,
    );

    await event.click(screen.getByRole('button', { name: 'User menu' }));
    await event.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
  });
});
