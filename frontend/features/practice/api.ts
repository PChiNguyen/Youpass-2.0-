import { apiFetch } from '@/lib/api/client';
import {
  SubmissionCreatePayload,
  SubmissionDetailItem,
  WritingSubmissionAccepted,
  WritingSubmissionCreatePayload,
} from '@/types/submission';
import { TestItem } from '@/types/test';

export function getTestById(testId: string): Promise<TestItem> {
  return apiFetch<TestItem>(`/api/tests/${testId}`);
}

export function submitTestAnswers(
  payload: SubmissionCreatePayload,
  token: string
): Promise<SubmissionDetailItem> {
  return apiFetch<SubmissionDetailItem>('/api/submissions/', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function submitWritingEssay(
  payload: WritingSubmissionCreatePayload,
  token: string
): Promise<WritingSubmissionAccepted> {
  return apiFetch<WritingSubmissionAccepted>('/api/submissions/writing', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function getSubmissionById(
  submissionId: string,
  token: string
): Promise<SubmissionDetailItem> {
  return apiFetch<SubmissionDetailItem>(`/api/submissions/${submissionId}`, {
    token,
  });
}