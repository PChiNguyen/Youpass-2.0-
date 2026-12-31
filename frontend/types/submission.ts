import { SkillType } from '@/types/test';

export type SubmissionStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed';

export type WritingTaskType = 'task1' | 'task2';

export type WritingCriterionKey =
  | 'task_response'
  | 'coherence_cohesion'
  | 'lexical_resource'
  | 'grammatical_range_accuracy';

export interface WritingCriterionScore {
  criterion: WritingCriterionKey;
  label: string;
  band: number;
  feedback: string;
}

export interface WritingCorrectionItem {
  original: string;
  suggestion: string;
  reason: string;
}

export interface WritingFeedback {
  overall_band?: number;
  task_type?: WritingTaskType;
  summary?: string;
  criteria?: WritingCriterionScore[];
  strengths?: string[];
  improvements?: string[];
  corrections?: WritingCorrectionItem[];
  chart_overview?: string | null;
  error?: string;
}

export interface WritingSubmissionCreatePayload {
  test_id: string;
  task_type: WritingTaskType;
  prompt: string;
  essay: string;
  target_band?: number | null;
  image_base64?: string | null;
}

export interface WritingSubmissionAccepted {
  submission_id: string;
  status: SubmissionStatus;
}

export interface SubmissionItem {
  id: string;
  test_id: string;
  user_id: string;
  raw_score: number | null;
  achieved_band: number | null;
  status?: SubmissionStatus;
  ai_feedback?: WritingFeedback | null;
  submitted_at: string;
  user_answers: Record<string, string | number | boolean | null>;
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
  status?: SubmissionStatus;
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