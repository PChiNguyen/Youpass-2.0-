import { apiFetch } from '@/lib/api/client';
import { SubmissionItem } from '@/types/submission';
import { PaginatedTestSummaryResponse, SkillType } from '@/types/test';

export interface GetTestsParams {
  skillType: SkillType;
  category?: string;
  q?: string;
  skip?: number;
  limit?: number;
}

export function getTestsBySkill({
  skillType,
  category,
  q,
  skip = 0,
  limit = 12,
}: GetTestsParams): Promise<PaginatedTestSummaryResponse> {
  const params = new URLSearchParams({
    skill_type: skillType,
    skip: String(skip),
    limit: String(limit),
  });

  if (category && category !== 'all') {
    params.set('category', category);
  }
  if (q && q.trim()) {
    params.set('q', q.trim());
  }

  return apiFetch<PaginatedTestSummaryResponse>(
    `/api/tests/?${params.toString()}`
  );
}

export function getMySubmissions(token: string): Promise<SubmissionItem[]> {
  return apiFetch<SubmissionItem[]>('/api/submissions/me?skip=0&limit=100', {
    token,
  });
}