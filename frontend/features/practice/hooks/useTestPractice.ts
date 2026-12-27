'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { SkillType, TestItem } from '@/types/test';
import { getTestById } from '@/features/practice/api';
import { usePracticeTools } from '@/features/practice/hooks/usePracticeTools';
import { useTestSubmission } from '@/features/practice/hooks/useTestSubmission';
import {
  clearPracticeDraft,
  loadPracticeDraft,
  normalizeTestSections,
  PracticeDraft,
  savePracticeDraft,
} from '@/features/practice/utils/practice';

const TIMER_DRAFT_SAVE_INTERVAL_MS = 10_000;

export function useTestPractice(
  testId: string | undefined,
  skillType: SkillType
) {
  const [test, setTest] = useState<TestItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const pendingQuestionRef = useRef<string | null>(null);
  const latestDraftRef = useRef<PracticeDraft>({
    answers: {},
    notesText: '',
    elapsedSeconds: 0,
    activeSectionIndex: 0,
  });

  const tools = usePracticeTools();
  const { notesText, setNotesText, resetTools } = tools;

  const submission = useTestSubmission({ test, testId, answers });
  const { submissionResult, resetSubmission } = submission;

  const effectiveSkill = test?.skill_type ?? skillType;
  const sections = useMemo(() => normalizeTestSections(test), [test]);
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
        const normalized = normalizeTestSections(data);
        const draft = loadPracticeDraft(
          data.skill_type,
          testId!,
          normalized.length
        );
        if (draft?.answers) setAnswers(draft.answers);
        if (draft?.notesText !== undefined) setNotesText(draft.notesText);
        if (draft?.elapsedSeconds !== undefined) {
          setElapsedSeconds(draft.elapsedSeconds);
        }
        if (draft?.activeSectionIndex !== undefined) {
          setActiveSectionIndex(draft.activeSectionIndex);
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
      activeSectionIndex,
    };
  }, [answers, notesText, elapsedSeconds, activeSectionIndex]);

  useEffect(() => {
    if (loading || error || !test || submissionResult) return;

    const interval = setInterval(() => {
      setElapsedSeconds((prev) =>
        durationSeconds !== null && prev >= durationSeconds ? prev : prev + 1
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, error, test, submissionResult, durationSeconds]);

  useEffect(() => {
    if (!testId || loading || error || !test || submissionResult) return;

    savePracticeDraft(effectiveSkill, testId, {
      answers,
      notesText,
      elapsedSeconds: latestDraftRef.current.elapsedSeconds,
      activeSectionIndex,
    });
  }, [
    testId,
    effectiveSkill,
    loading,
    error,
    test,
    submissionResult,
    answers,
    notesText,
    activeSectionIndex,
  ]);

  useEffect(() => {
    if (!testId || loading || error || !test || submissionResult) return;

    const persistLatest = () => {
      savePracticeDraft(effectiveSkill, testId, latestDraftRef.current);
    };

    const checkpoint = setInterval(persistLatest, TIMER_DRAFT_SAVE_INTERVAL_MS);
    window.addEventListener('beforeunload', persistLatest);

    return () => {
      clearInterval(checkpoint);
      window.removeEventListener('beforeunload', persistLatest);
    };
  }, [testId, effectiveSkill, loading, error, test, submissionResult]);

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
  }, [activeSectionIndex]);

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const jumpToQuestion = (questionId: string) => {
    const targetIndex = sections.findIndex((s) =>
      s.questions.some((q) => q.id === questionId)
    );

    if (targetIndex !== -1 && targetIndex !== activeSectionIndex) {
      pendingQuestionRef.current = questionId;
      setActiveSectionIndex(targetIndex);
      return;
    }

    document
      .getElementById(`question-${questionId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleRetake = () => {
    clearPracticeDraft(effectiveSkill, testId);
    setAnswers({});
    resetTools();
    resetSubmission();
    setElapsedSeconds(0);
    setActiveSectionIndex(0);
  };

  return {
    test,
    sections,
    activeSectionIndex,
    setActiveSectionIndex,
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