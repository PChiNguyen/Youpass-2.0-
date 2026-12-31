'use client';

import { useEffect, useRef, useState } from 'react';
import { getSubmissionById, submitWritingEssay } from '@/features/practice/api';
import { clearWritingDraft } from '@/features/practice/utils/writing';
import { ApiError } from '@/lib/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import {
  SubmissionDetailItem,
  WritingSubmissionCreatePayload,
} from '@/types/submission';

const POLL_INTERVAL_MS = 2_500;
const MAX_POLL_ATTEMPTS = 36;

export function useWritingSubmission(testId: string | undefined) {
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  const [submitting, setSubmitting] = useState(false);
  const [polling, setPolling] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] =
    useState<SubmissionDetailItem | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const cancelledRef = useRef(false);
  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
    };
  }, []);

  const pollUntilDone = async (submissionId: string, activeToken: string) => {
    setPolling(true);
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      if (cancelledRef.current) return;

      try {
        const detail = await getSubmissionById(submissionId, activeToken);
        if (cancelledRef.current) return;

        if (detail.status === 'completed') {
          clearWritingDraft(testId);
          setSubmissionResult(detail);
          setPolling(false);
          return;
        }
        if (detail.status === 'failed') {
          setSubmitError(
            detail.ai_feedback?.error ||
              'AI grading failed. Please try submitting again.'
          );
          setPolling(false);
          return;
        }
      } catch (err: unknown) {
        if (cancelledRef.current) return;
        if (err instanceof ApiError && err.status === 401) {
          logout();
          setSubmitError('Your session has expired. Please sign in again.');
          setPolling(false);
          return;
        }
      }
    }

    if (!cancelledRef.current) {
      setSubmitError(
        'AI grading is taking longer than expected. Check Dashboard History in a moment or retry.'
      );
      setPolling(false);
    }
  };

  const handleGradeSubmit = async (payload: WritingSubmissionCreatePayload) => {
    if (submitting || polling) return;

    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const accepted = await submitWritingEssay(payload, token);
      if (cancelledRef.current) return;
      setSubmitting(false);
      await pollUntilDone(accepted.submission_id, token);
    } catch (err: unknown) {
      if (cancelledRef.current) return;
      setSubmitting(false);
      if (err instanceof ApiError && err.status === 401) {
        logout();
        setIsAuthModalOpen(true);
        setSubmitError(
          'Your session expired. Sign in again to grade your essay.'
        );
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : 'Failed to submit essay for AI grading.'
        );
      }
    }
  };

  const resetSubmission = () => {
    setSubmissionResult(null);
    setSubmitError(null);
    setSubmitting(false);
    setPolling(false);
    setIsAuthModalOpen(false);
  };

  return {
    isAuthenticated: Boolean(token),
    submitting,
    polling,
    isGrading: submitting || polling,
    submitError,
    submissionResult,
    isAuthModalOpen,
    setIsAuthModalOpen,
    handleGradeSubmit,
    resetSubmission,
  };
}