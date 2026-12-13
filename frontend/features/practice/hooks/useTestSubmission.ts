'use client';

import { useState } from 'react';
import { ApiError } from '@/lib/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import { SubmissionItem } from '@/types/submission';
import { TestItem } from '@/types/test';
import { submitTestAnswers } from '@/features/practice/api';
import {
  buildGuestSubmission,
  clearReadingDraft,
} from '@/features/practice/utils/reading';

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
    useState<SubmissionItem | null>(null);
  const [isGuestResult, setIsGuestResult] = useState(false);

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
      clearReadingDraft(testId);
      setIsGuestResult(false);
      setSubmissionResult(result);
      setIsConfirmModalOpen(false);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        setSubmitError(
          'Your session has expired. Please sign in again to save your submission.'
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

  const handleGuestCheck = () => {
    if (!test) return;
    clearReadingDraft(testId);
    setIsGuestResult(true);
    setSubmissionResult(buildGuestSubmission(test, answers));
    setIsConfirmModalOpen(false);
  };

  const resetSubmission = () => {
    setSubmissionResult(null);
    setIsGuestResult(false);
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
    isGuestResult,
    openConfirmModal,
    handleConfirmSubmit,
    handleGuestCheck,
    resetSubmission,
  };
}