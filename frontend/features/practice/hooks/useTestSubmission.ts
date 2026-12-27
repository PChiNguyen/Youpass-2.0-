'use client';

import { useState } from 'react';
import { ApiError } from '@/lib/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import { SubmissionDetailItem } from '@/types/submission';
import { TestItem } from '@/types/test';
import { submitTestAnswers } from '@/features/practice/api';
import { clearPracticeDraft } from '@/features/practice/utils/practice';

interface UseTestSubmissionOptions {
  test: TestItem | null;
  testId: string | undefined;
  answers: Record<string, string>;
}

export function useTestSubmission({
  test,
  testId,
  answers,
}: UseTestSubmissionOptions) {
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] =
    useState<SubmissionDetailItem | null>(null);

  const openConfirmModal = () => {
    setSubmitError(null);
    setIsConfirmModalOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (!test || !token) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const result = await submitTestAnswers(
        { test_id: test.id, user_answers: answers },
        token
      );
      clearPracticeDraft(test.skill_type, testId);
      setSubmissionResult(result);
      setIsConfirmModalOpen(false);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        setSubmitError(
          'Your session has expired. Please sign in again to submit and grade your answers.'
        );
      } else {
        setSubmitError(
          err instanceof Error ? err.message : 'Failed to submit answers.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetSubmission = () => {
    setSubmissionResult(null);
    setSubmitError(null);
    setIsConfirmModalOpen(false);
  };

  return {
    isAuthenticated: Boolean(token),
    isConfirmModalOpen,
    setIsConfirmModalOpen,
    submitting,
    submitError,
    submissionResult,
    openConfirmModal,
    handleConfirmSubmit,
    resetSubmission,
  };
}