import '@testing-library/jest-dom/vitest';

import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AnimationProvider } from '@/components/ui/animation-provider';
import type { User } from '@/features/users/types/user.types';
import { Users } from '@/features/users/components/users';

const adminId = '9c8e7d6c-5b4a-4f3e-8d2c-1b0a9f8e7d6c';
const employeeId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

const admin: User = {
  id: adminId,
  email: 'ada@example.com',
  fullName: 'Ada Administrator',
  role: 'ADMIN',
  isActive: true,
  createdAt: '2026-01-01T09:00:00Z',
};

const employee: User = {
  id: employeeId,
  email: 'grace@example.com',
  fullName: 'Grace Hopper',
  role: 'EMPLOYEE',
  isActive: true,
  createdAt: '2026-02-02T09:00:00Z',
};

const inactive: User = {
  id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
  email: 'linus@example.com',
  fullName: 'Linus Torvalds',
  role: 'EMPLOYEE',
  isActive: false,
  createdAt: '2026-03-03T09:00:00Z',
};

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  search: '',
  auth: {
    status: 'authenticated' as 'authenticated' | 'loading',
    user: null as User | null,
    refreshSession: vi.fn(),
  },
  list: vi.fn(),
  detail: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  role: vi.fn(),
  status: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ replace: mocks.replace }),
  useSearchParams: () => new URLSearchParams(mocks.search),
}));

vi.mock('@/features/auth', () => ({
  PERMISSIONS: { MANAGE_USERS: 'users:manage' },
  hasPermission: (user: { role: string } | null) =>
    user?.role === 'ADMIN',
  useAuth: () => mocks.auth,
}));

vi.mock('@/features/users/hooks/use-users', () => ({
  userKeys: { all: ['users'] },
  useUserListFilters: () => {
    const params = new URLSearchParams(mocks.search);
    const role = params.get('role');

    return {
      search: params.get('search') ?? '',
      role: role === 'ADMIN' || role === 'EMPLOYEE' ? role : null,
      isActive: null,
      page: Number(params.get('page') ?? '1'),
      pageSize: 20,
      sortBy: 'created_at',
      sortOrder: 'asc',
    };
  },
  useUsers: mocks.list,
  useUser: mocks.detail,
  useCreateUser: () => ({
    mutateAsync: mocks.create,
    isPending: false,
    reset: vi.fn(),
  }),
  useUpdateUser: () => ({
    mutateAsync: mocks.update,
    isPending: false,
    reset: vi.fn(),
  }),
  useChangeUserRole: () => ({
    mutateAsync: mocks.role,
    isPending: false,
    reset: vi.fn(),
  }),
  useChangeUserStatus: () => ({
    mutateAsync: mocks.status,
    isPending: false,
    reset: vi.fn(),
  }),
}));

vi.mock('@/components/ui/toast', () => ({
  toast: { success: mocks.toastSuccess },
}));

function apiError(status: number, detail: string): AxiosError {
  return new AxiosError(detail, 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    statusText: '',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
    data: { detail },
  });
}

function successfulList(items: User[] = [admin, employee, inactive]) {
  return {
    data: { items, total: items.length, page: 1, pageSize: 20 },
    isPending: false,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  };
}

function renderUsers() {
  return render(
    <AnimationProvider>
      <Users />
    </AnimationProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.search = '';
  mocks.auth.status = 'authenticated';
  mocks.auth.user = admin;
  mocks.replace.mockImplementation(() => {});
  mocks.list.mockReturnValue(successfulList());
  mocks.detail.mockReturnValue({
    data: null,
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  });
  mocks.create.mockResolvedValue(employee);
  mocks.update.mockResolvedValue(employee);
  mocks.role.mockResolvedValue({ ...employee, role: 'ADMIN' });
  mocks.status.mockResolvedValue({ ...employee, isActive: false });
  mocks.toastSuccess.mockImplementation(() => {});

  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Users management page', () => {
  it('renders the user list and management actions for administrators', async () => {
    renderUsers();

    expect(screen.getByRole('heading', { name: 'Users' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /create user/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Ada Administrator').length).toBeGreaterThan(0);
    expect(screen.getAllByText('ada@example.com').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Employee').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Inactive').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Mar 3, 2026').length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('button', { name: 'Actions for Grace Hopper' }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('Showing 1–3 of 3 users')).toBeInTheDocument();
  });

  it('hides management actions from non-administrators', async () => {
    mocks.auth.user = { ...employee };
    renderUsers();

    expect(
      screen.getByRole('heading', { name: 'Administrator access required' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /create user/i }),
    ).not.toBeInTheDocument();
    expect(mocks.list).toHaveBeenCalledWith(expect.any(Object), {
      enabled: false,
    });
  });

  it('updates the URL when searching, filtering, and paginating', async () => {
    const user = userEvent.setup();
    const list = successfulList();
    mocks.list.mockReturnValue({
      ...list,
      data: { ...list.data, total: 100 },
    });
    renderUsers();

    await user.type(screen.getByLabelText('Search'), 'grace');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(mocks.replace).toHaveBeenCalledWith('/users?search=grace', {
      scroll: false,
    });

    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    await user.click(screen.getByRole('option', { name: 'Administrator' }));
    expect(mocks.replace).toHaveBeenLastCalledWith('/users?role=ADMIN', {
      scroll: false,
    });

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(mocks.replace).toHaveBeenLastCalledWith('/users?page=2', {
      scroll: false,
    });
  });

  it('reflects URL search parameters in the list query', () => {
    mocks.search = 'search=ada&role=ADMIN&page=3';
    renderUsers();

    expect(mocks.list).toHaveBeenCalledWith(
      expect.objectContaining({
        search: 'ada',
        role: 'ADMIN',
        page: 3,
      }),
      { enabled: true },
    );
    expect(screen.getByLabelText('Search')).toHaveValue('ada');
  });

  it('shows loading, empty, and error states', async () => {
    mocks.list.mockReturnValue({
      ...successfulList([]),
      isPending: true,
    });
    const { unmount } = renderUsers();
    expect(screen.getByRole('status', { name: 'Loading users' })).toBeInTheDocument();
    unmount();

    mocks.list.mockReturnValue(successfulList([]));
    renderUsers();
    expect(
      screen.getByRole('heading', { name: 'No users found' }),
    ).toBeInTheDocument();
    cleanup();

    mocks.list.mockReturnValue({
      ...successfulList([]),
      isPending: false,
      isError: true,
      error: apiError(403, 'Forbidden'),
    });
    renderUsers();
    expect(
      await screen.findByRole('heading', { name: /couldn’t load users/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('You do not have permission to manage users.'),
    ).toBeInTheDocument();
  });

  it('validates and submits the create form', async () => {
    const user = userEvent.setup();
    renderUsers();

    await user.click(screen.getByRole('button', { name: /create user/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /create user/i }));

    expect(
      await screen.findByText('Email is required'),
    ).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText('Full name'), 'New User');
    await user.type(within(dialog).getByLabelText('Email'), 'new@example.com');
    await user.type(within(dialog).getByLabelText('Password'), 'StrongPass123');
    await user.click(within(dialog).getByRole('button', { name: /create user/i }));

    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith({
        email: 'new@example.com',
        fullName: 'New User',
        password: 'StrongPass123',
        role: 'EMPLOYEE',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mocks.toastSuccess).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'User created' }),
    );
  });

  it('shows API errors inside the create dialog', async () => {
    const user = userEvent.setup();
    mocks.create.mockRejectedValue(
      apiError(409, 'A user with this email already exists'),
    );
    renderUsers();

    await user.click(screen.getByRole('button', { name: /create user/i }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Full name'), 'New User');
    await user.type(within(dialog).getByLabelText('Email'), 'grace@example.com');
    await user.type(within(dialog).getByLabelText('Password'), 'StrongPass123');
    await user.click(within(dialog).getByRole('button', { name: /create user/i }));

    expect(
      await within(dialog).findByRole('alert'),
    ).toHaveTextContent('A user with this email already exists');
  });

  it('edits a profile through the row action', async () => {
    const user = userEvent.setup();
    renderUsers();

    await user.click(
      screen.getAllByRole('button', { name: 'Actions for Grace Hopper' })[0]!,
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Edit profile' }));
    const dialog = await screen.findByRole('dialog');
    const nameInput = within(dialog).getByLabelText('Full name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Grace Murray Hopper');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith({
        userId: employeeId,
        values: {
          email: 'grace@example.com',
          fullName: 'Grace Murray Hopper',
        },
      }),
    );
  });

  it('changes roles and account status with confirmation dialogs', async () => {
    const user = userEvent.setup();
    renderUsers();

    await user.click(
      screen.getAllByRole('button', { name: 'Actions for Grace Hopper' })[0]!,
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Change role' }));
    const roleDialog = await screen.findByRole('dialog');
    expect(roleDialog).toHaveTextContent(/revokes all active sessions/i);
    await user.click(within(roleDialog).getByRole('button', { name: 'Change role' }));
    await waitFor(() =>
      expect(mocks.role).toHaveBeenCalledWith({
        userId: employeeId,
        role: 'ADMIN',
      }),
    );

    await user.click(
      screen.getAllByRole('button', { name: 'Actions for Grace Hopper' })[0]!,
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Deactivate' }));
    const statusDialog = await screen.findByRole('dialog');
    expect(statusDialog).toHaveTextContent(/block new sessions/i);
    await user.click(within(statusDialog).getByRole('button', { name: 'Deactivate' }));
    await waitFor(() =>
      expect(mocks.status).toHaveBeenCalledWith({
        userId: employeeId,
        isActive: false,
      }),
    );
  });

  it('disables self role and status changes', async () => {
    const user = userEvent.setup();
    renderUsers();

    await user.click(
      screen.getAllByRole('button', {
        name: 'Actions for Ada Administrator',
      })[0]!,
    );

    expect(
      await screen.findByRole('menuitem', { name: 'Change role' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('menuitem', { name: 'Deactivate' }),
    ).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: 'Edit profile' })).toBeEnabled();
  });

  it('closes dialogs with Escape', async () => {
    const user = userEvent.setup();
    renderUsers();

    await user.click(screen.getByRole('button', { name: /create user/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
