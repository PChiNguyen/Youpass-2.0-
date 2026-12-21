import { apiFetch } from '@/lib/api/client';
import { UserProfile } from '@/types/user';

export interface AuthResponse {
  message: string;
  access_token: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name?: string;
}

export function getSafeRedirectPath(rawNext: string | null): string {
  if (
    rawNext &&
    rawNext.startsWith('/') &&
    !rawNext.startsWith('//') &&
    !rawNext.startsWith('/\\')
  ) {
    return rawNext;
  }
  return '/';
}

export function registerWithEmail(
  payload: RegisterPayload
): Promise<UserProfile> {
  return apiFetch<UserProfile>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginWithEmail(
  email: string,
  password: string
): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function loginWithGoogle(token: string): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/api/auth/google-login', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}