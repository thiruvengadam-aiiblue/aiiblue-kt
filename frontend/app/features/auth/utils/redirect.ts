import {
  AUTH_DEFAULT_REDIRECT,
  AUTH_REDIRECT_PARAM,
  AUTH_ROUTES,
} from '../constants/auth.constants';

/** Only accept same-origin absolute paths from the `next` query parameter. */
export function getSafeRedirectTarget(search: string): string {
  const requested = new URLSearchParams(search).get(AUTH_REDIRECT_PARAM);

  if (
    !requested ||
    !requested.startsWith('/') ||
    requested.startsWith('//') ||
    requested.includes('\\') ||
    /[\u0000-\u001F]/.test(requested) ||
    matchesRoute(requested, AUTH_ROUTES.LOGIN)
  ) {
    return AUTH_DEFAULT_REDIRECT;
  }

  return requested;
}

function matchesRoute(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}
