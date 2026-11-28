export { AuthProvider } from './components/auth-provider';
export { LoginForm } from './components/ui/login-form';
export { ProtectedAppShell } from './components/protected-app-shell';
export { RootRedirect } from './components/root-redirect';
export { useAuth } from './hooks/use-auth';
export type { AuthContextValue } from './hooks/use-auth';

export { AUTH_API_ENDPOINTS, AUTH_ROLES, AUTH_ROUTES } from './constants/auth.constants';
export { getNavigationForRole } from './constants/navigation';
export type { AuthNavigationGroup, AuthNavigationItem } from './constants/navigation';
export { canAccessRoute, hasPermission, PERMISSIONS } from './utils/permissions';
export type { Permission } from './utils/permissions';
export { getSafeRedirectTarget } from './utils/redirect';
export type {
  AuthSession,
  AuthStatus,
  AuthUser,
  LoginCredentials,
  UserRole,
} from './types/auth.types';
