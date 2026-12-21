import { SkillType } from '@/types/test';

export interface SubmissionItem {
  id: string;
  test_id: string;
  user_id: string;
  raw_score: number | null;
  achieved_band: number | null;
  submitted_at: string;
  user_answers: Record<string, string>;
}

export interface SubmissionReviewItem {
  question_id: string;
  question_number: number | null;
  question_type: string | null;
  prompt: string;
  user_answer: string;
  correct_answer: string;
  is_correct: boolean;
}

export interface SubmissionDetailItem extends SubmissionItem {
  review_items: SubmissionReviewItem[];
}

export interface SubmissionCreatePayload {
  test_id: string;
  user_answers: Record<string, string>;
}

export interface SubmissionHistoryItem {
  id: string;
  test_id: string;
  test_title: string;
  skill_type: SkillType;
  category: string | null;
  raw_score: number | null;
  total_questions: number;
  achieved_band: number | null;
  submitted_at: string;
}

export interface ErrorTypeSummary {
  skill_type: SkillType;
  question_type: string;
  error_count: number;
  total_attempted: number;
}

export interface QuestionErrorItem {
  submission_id: string;
  test_id: string;
  test_title: string;
  skill_type: SkillType;
  category: string | null;
  question_id: string;
  question_number: number | null;
  question_type: string;
  prompt: string;
  user_answer: string;
  correct_answer: string;
  submitted_at: string;
}

export interface DashboardSubmissionsResponse {
  history: SubmissionHistoryItem[];
  error_summary: ErrorTypeSummary[];
  errors: QuestionErrorItem[];
}