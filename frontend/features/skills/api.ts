import { apiFetch } from '@/lib/api/client';
import { PaginatedTestSummaryResponse, SkillType } from '@/types/test';

export interface BestScoreEntry {
  best_band: number | null;
  best_raw_score: number | null;
}

export type BestScoreMap = Record<string, BestScoreEntry>;

export interface GetTestsParams {
  skillType: SkillType;
  category?: string;
  q?: string;
  completionStatus?: 'completed' | 'uncompleted';
  token?: string | null;
  skip?: number;
  limit?: number;
}

export function getTestsBySkill({
  skillType,
  category,
  q,
  completionStatus,
  token,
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
  if (completionStatus) {
    params.set('completion_status', completionStatus);
  }

  return apiFetch<PaginatedTestSummaryResponse>(
    `/api/tests/?${params.toString()}`,
    { token }
  );
}

export function getMyBestScores(token: string): Promise<BestScoreMap> {
  return apiFetch<BestScoreMap>('/api/submissions/me/best-scores', { token });
}