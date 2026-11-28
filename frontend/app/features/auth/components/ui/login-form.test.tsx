import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

type Status = 'loading' | 'authenticated' | 'unauthenticated';

const { login, replace, state } = vi.hoisted(() => ({
  login: vi.fn(),
  replace: vi.fn(),
  state: { status: 'unauthenticated' as Status },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({ status: state.status, login }),
}));

import { LoginForm } from './login-form';

const user = {
  id: '3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34',
  email: 'admin@example.com',
  fullName: 'Ada Administrator',
  role: 'ADMIN' as const,
  isActive: true,
  createdAt: '2026-01-12T09:30:00Z',
};

beforeEach(() => {
  login.mockReset();
  replace.mockReset();
  state.status = 'unauthenticated';
  window.history.replaceState({}, '', '/login');
});

describe('LoginForm', () => {
  it('renders a labelled, accessible sign-in form', () => {
    render(<LoginForm />);

    expect(screen.getByRole('form', { name: 'Sign in to AiiKT' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: /Sign in/i })).toHaveAttribute('type', 'submit');
  });

  it('shows field-level errors for required fields', async () => {
    const event = userEvent.setup();
    render(<LoginForm />);

    await event.click(screen.getByRole('button', { name: /Sign in/i }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('rejects an invalid email before calling the API', async () => {
    const event = userEvent.setup();
    render(<LoginForm />);

    await event.type(screen.getByLabelText(/^Email/), 'not-an-email');
    await event.type(screen.getByLabelText(/^Password/), 'StrongPass123');
    await event.click(screen.getByRole('button', { name: /Sign in/i }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('toggles password visibility with an accessible control', async () => {
    const event = userEvent.setup();
    render(<LoginForm />);

    const password = screen.getByLabelText(/^Password/);
    const toggle = screen.getByRole('button', { name: 'Show password' });

    expect(password).toHaveAttribute('type', 'password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await event.click(toggle);

    expect(password).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('submits valid credentials and returns to the intended destination', async () => {
    const event = userEvent.setup();
    login.mockResolvedValue(user);
    window.history.replaceState({}, '', '/login?next=%2Fprojects');

    render(<LoginForm />);

    await event.type(screen.getByLabelText(/^Email/), 'admin@example.com');
    await event.type(screen.getByLabelText(/^Password/), 'StrongPass123');
    await event.click(screen.getByRole('button', { name: /Sign in/i }));

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith({
        email: 'admin@example.com',
        password: 'StrongPass123',
      });
    });
    expect(replace).toHaveBeenCalledWith('/projects');
  });

  it('shows API error feedback when login fails', async () => {
    const event = userEvent.setup();
    login.mockRejectedValue(new Error('Invalid email or password'));

    render(<LoginForm />);

    await event.type(screen.getByLabelText(/^Email/), 'admin@example.com');
    await event.type(screen.getByLabelText(/^Password/), 'WrongPassword123');
    await event.click(screen.getByRole('button', { name: /Sign in/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Invalid email or password');
    expect(replace).not.toHaveBeenCalled();
  });

  it('disables submission and shows a busy button while loading', async () => {
    const event = userEvent.setup();
    let resolveLogin: ((value: typeof user) => void) | undefined;
    login.mockImplementation(
      () =>
        new Promise<typeof user>((resolve) => {
          resolveLogin = resolve;
        }),
    );

    render(<LoginForm />);

    await event.type(screen.getByLabelText(/^Email/), 'admin@example.com');
    await event.type(screen.getByLabelText(/^Password/), 'StrongPass123');
    await event.click(screen.getByRole('button', { name: /Sign in/i }));

    const button = screen.getByRole('button', { name: /Signing in/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');

    resolveLogin?.(user);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
  });

  it('prevents duplicate submissions from repeated clicks', async () => {
    const event = userEvent.setup();
    login.mockImplementation(() => new Promise<typeof user>(() => {}));

    render(<LoginForm />);

    await event.type(screen.getByLabelText(/^Email/), 'admin@example.com');
    await event.type(screen.getByLabelText(/^Password/), 'StrongPass123');

    const button = screen.getByRole('button', { name: /Sign in/i });
    await event.click(button);
    await event.click(button);

    expect(login).toHaveBeenCalledTimes(1);
  });

  it('redirects an already authenticated visitor without rendering the form', async () => {
    state.status = 'authenticated';

    render(<LoginForm />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('waits for session resolution before rendering', () => {
    state.status = 'loading';

    render(<LoginForm />);

    expect(screen.getByRole('status')).toHaveTextContent('Checking your session');
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });
});
