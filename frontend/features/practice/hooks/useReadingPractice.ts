'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { TestItem } from '@/types/test';
import { getTestById } from '@/features/practice/api';
import { usePracticeTools } from '@/features/practice/hooks/usePracticeTools';
import { useTestSubmission } from '@/features/practice/hooks/useTestSubmission';
import {
  clearReadingDraft,
  loadReadingDraft,
  normalizeTestPassages,
  ReadingDraft,
  saveReadingDraft,
} from '@/features/practice/utils/reading';

export type { NormalizedPassage } from '@/features/practice/utils/reading';

const TIMER_DRAFT_SAVE_INTERVAL_MS = 10_000;

export function useReadingPractice(testId: string | undefined) {
  const [test, setTest] = useState<TestItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activePassageIndex, setActivePassageIndex] = useState(0);
  const pendingQuestionRef = useRef<string | null>(null);
  const latestDraftRef = useRef<ReadingDraft>({
    answers: {},
    notesText: '',
    elapsedSeconds: 0,
    activePassageIndex: 0,
  });

  const tools = usePracticeTools();
  const { notesText, setNotesText, resetTools } = tools;

  const submission = useTestSubmission({ test, testId, answers });
  const { submissionResult, resetSubmission } = submission;

  const passages = useMemo(() => normalizeTestPassages(test), [test]);
  const durationMinutes = test?.content?.meta?.duration_minutes;
  const durationSeconds =
    typeof durationMinutes === 'number' && durationMinutes > 0
      ? durationMinutes * 60
      : null;
  const hasCountdown = durationSeconds !== null;
  const displaySeconds =
    durationSeconds !== null
      ? Math.max(0, durationSeconds - elapsedSeconds)
      : elapsedSeconds;
  const isTimeUp = hasCountdown && displaySeconds === 0;

  useEffect(() => {
    if (!testId) return;
    let isCancelled = false;

    async function loadTest() {
      try {
        const data = await getTestById(testId!);
        if (isCancelled) return;

        setTest(data);
        const normalized = normalizeTestPassages(data);
        const draft = loadReadingDraft(testId!, normalized.length);
        if (draft?.answers) setAnswers(draft.answers);
        if (draft?.notesText !== undefined) setNotesText(draft.notesText);
        if (draft?.elapsedSeconds !== undefined) {
          setElapsedSeconds(draft.elapsedSeconds);
        }
        if (draft?.activePassageIndex !== undefined) {
          setActivePassageIndex(draft.activePassageIndex);
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to connect to server.'
          );
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    loadTest();
    return () => {
      isCancelled = true;
    };
  }, [testId, setNotesText]);

  useEffect(() => {
    latestDraftRef.current = {
      answers,
      notesText,
      elapsedSeconds,
      activePassageIndex,
    };
  }, [answers, notesText, elapsedSeconds, activePassageIndex]);

  useEffect(() => {
    if (loading || error || !test || submissionResult) return;

    const interval = setInterval(() => {
      setElapsedSeconds((prev) =>
        durationSeconds !== null && prev >= durationSeconds ? prev : prev + 1
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, error, test, submissionResult, durationSeconds]);

  // Save immediately when answers, notes, or active passage change
  useEffect(() => {
    if (!testId || loading || error || !test || submissionResult) return;

    saveReadingDraft(testId, {
      answers,
      notesText,
      elapsedSeconds: latestDraftRef.current.elapsedSeconds,
      activePassageIndex,
    });
  }, [
    testId,
    loading,
    error,
    test,
    submissionResult,
    answers,
    notesText,
    activePassageIndex,
  ]);

  // Persist timer checkpoints every 10s and on page unload without thrashing every second
  useEffect(() => {
    if (!testId || loading || error || !test || submissionResult) return;

    const persistLatest = () => {
      saveReadingDraft(testId, latestDraftRef.current);
    };

    const checkpoint = setInterval(persistLatest, TIMER_DRAFT_SAVE_INTERVAL_MS);
    window.addEventListener('beforeunload', persistLatest);

    return () => {
      clearInterval(checkpoint);
      window.removeEventListener('beforeunload', persistLatest);
    };
  }, [testId, loading, error, test, submissionResult]);

  useEffect(() => {
    const targetQuestionId = pendingQuestionRef.current;
    if (!targetQuestionId) return;
    pendingQuestionRef.current = null;

    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(`question-${targetQuestionId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activePassageIndex]);

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const jumpToQuestion = (questionId: string) => {
    const targetPassageIndex = passages.findIndex((p) =>
      p.questions.some((q) => q.id === questionId)
    );

    if (
      targetPassageIndex !== -1 &&
      targetPassageIndex !== activePassageIndex
    ) {
      pendingQuestionRef.current = questionId;
      setActivePassageIndex(targetPassageIndex);
      return;
    }

    document
      .getElementById(`question-${questionId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleRetake = () => {
    clearReadingDraft(testId);
    setAnswers({});
    resetTools();
    resetSubmission();
    setElapsedSeconds(0);
    setActivePassageIndex(0);
  };

  return {
    test,
    passages,
    activePassageIndex,
    setActivePassageIndex,
    loading,
    error,
    answers,
    elapsedSeconds,
    displaySeconds,
    hasCountdown,
    isTimeUp,
    handleAnswerChange,
    jumpToQuestion,
    handleRetake,
    ...tools,
    ...submission,
  };
}