import { apiFetch } from '@/lib/api/client';
import { DashboardSubmissionsResponse } from '@/types/submission';
import { UserProfile, UserProfileUpdate } from '@/types/user';

export function getMyProfile(token: string): Promise<UserProfile> {
  return apiFetch<UserProfile>('/api/auth/me', { token });
}

export function updateMyProfile(
  payload: UserProfileUpdate,
  token: string
): Promise<UserProfile> {
  return apiFetch<UserProfile>('/api/auth/me', {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export function getDashboardSubmissions(
  token: string
): Promise<DashboardSubmissionsResponse> {
  return apiFetch<DashboardSubmissionsResponse>(
    '/api/submissions/me/dashboard',
    { token }
  );
}