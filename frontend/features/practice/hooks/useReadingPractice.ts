'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { ApiError } from '@/lib/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import { SubmissionItem } from '@/types/submission';
import { QuestionGroup, TestItem, TestQuestion } from '@/types/test';
import { getTestById, submitTestAnswers } from '@/features/practice/api';

export interface NormalizedPassage {
  id: string;
  label: string;
  title: string;
  paragraphs: string[];
  questionGroups: QuestionGroup[];
  questions: TestQuestion[];
}

interface ReadingDraft {
  answers: Record<string, string>;
  notesText: string;
  elapsedSeconds: number;
  activePassageIndex: number;
}

function getDraftStorageKey(testId: string): string {
  return `youpass-reading-draft-${testId}`;
}

function clearDraft(testId: string | undefined): void {
  if (!testId || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getDraftStorageKey(testId));
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function normalizeTestPassages(test: TestItem | null): NormalizedPassage[] {
  if (!test) return [];

  const questions: TestQuestion[] = test.content?.questions ?? [];
  const rawGroups: QuestionGroup[] = test.content?.question_groups ?? [];
  const questionMap = new Map<string, TestQuestion>();
  for (const q of questions) {
    questionMap.set(q.id, q);
  }

  const effectiveGroups: QuestionGroup[] =
    rawGroups.length > 0
      ? rawGroups
      : [
          {
            id: 'default-group',
            title: `Questions 1 - ${questions.length}`,
            type: 'mixed',
            instructions: 'Answer the questions below based on the reading passage.',
            question_ids: questions.map((q) => q.id),
          },
        ];

  const multiPassages = test.content?.passages;
  if (Array.isArray(multiPassages) && multiPassages.length > 0) {
    return multiPassages.map((passage, index) => {
      const passageId = passage.id ?? `p${index + 1}`;
      const groupsForPassage = effectiveGroups.filter(
        (group) => group.passage_id === passageId
      );

      const questionsForPassage: TestQuestion[] = [];
      for (const group of groupsForPassage) {
        for (const qId of group.question_ids) {
          const q = questionMap.get(qId);
          if (q) questionsForPassage.push(q);
        }
      }

      return {
        id: passageId,
        label: passage.label ?? `Passage ${index + 1}`,
        title: passage.title,
        paragraphs: passage.paragraphs,
        questionGroups: groupsForPassage,
        questions: questionsForPassage,
      };
    });
  }

  const single = test.content?.passage;
  return [
    {
      id: single?.id ?? 'p1',
      label: single?.label ?? (test.category || 'Passage 1'),
      title: single?.title ?? test.title,
      paragraphs: single?.paragraphs ?? [],
      questionGroups: effectiveGroups,
      questions,
    },
  ];
}

export function normalizeAnswer(
  value: string | string[] | undefined | null,
  questionType?: string
): string {
  if (value === undefined || value === null) return '';

  if (Array.isArray(value)) {
    return value
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
      .sort()
      .join(',');
  }

  const text = value.trim().toLowerCase();
  if (!text) return '';

  if (questionType === 'multiple_choice_many') {
    return text
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .sort()
      .join(',');
  }

  return text;
}

export function isAnswerCorrect(
  userAnswer: string | undefined | null,
  correctAnswer: string | string[] | undefined | null,
  questionType?: string
): boolean {
  const normalizedUser = normalizeAnswer(userAnswer, questionType);
  const normalizedCorrect = normalizeAnswer(correctAnswer, questionType);
  return Boolean(
    normalizedUser && normalizedCorrect && normalizedUser === normalizedCorrect
  );
}

export function useReadingPractice(testId: string | undefined) {
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  const [test, setTest] = useState<TestItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activePassageIndex, setActivePassageIndex] = useState(0);
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [showNotes, setShowNotes] = useState(false);
  const [notesText, setNotesText] = useState('');

  const pendingQuestionRef = useRef<string | null>(null);

  // Submission states
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<SubmissionItem | null>(null);
  const [isGuestResult, setIsGuestResult] = useState(false);

  const passages = useMemo(() => normalizeTestPassages(test), [test]);

  const durationMinutes = test?.content?.meta?.duration_minutes;
  const durationSeconds =
    typeof durationMinutes === 'number' && durationMinutes > 0
      ? durationMinutes * 60
      : null;

  const hasCountdown = durationSeconds !== null;
  const remainingSeconds =
    durationSeconds !== null
      ? Math.max(0, durationSeconds - elapsedSeconds)
      : elapsedSeconds;
  const displaySeconds = hasCountdown ? remainingSeconds : elapsedSeconds;
  const isTimeUp = hasCountdown && remainingSeconds === 0;

  // 1. Fetch test JSON from FastAPI by ID and restore any saved local draft
  useEffect(() => {
    if (!testId) return;
    let isCancelled = false;

    async function loadTest() {
      try {
        const data = await getTestById(testId!);
        if (isCancelled) return;

        setTest(data);
        const normalized = normalizeTestPassages(data);

        try {
          const rawDraft = window.localStorage.getItem(
            getDraftStorageKey(testId!)
          );
          if (rawDraft) {
            const parsed = JSON.parse(rawDraft) as Partial<ReadingDraft>;
            if (
              parsed.answers &&
              typeof parsed.answers === 'object' &&
              !Array.isArray(parsed.answers)
            ) {
              setAnswers(parsed.answers);
            }
            if (typeof parsed.notesText === 'string') {
              setNotesText(parsed.notesText);
            }
            if (
              typeof parsed.elapsedSeconds === 'number' &&
              Number.isFinite(parsed.elapsedSeconds) &&
              parsed.elapsedSeconds >= 0
            ) {
              setElapsedSeconds(Math.floor(parsed.elapsedSeconds));
            }
            if (
              typeof parsed.activePassageIndex === 'number' &&
              parsed.activePassageIndex >= 0 &&
              parsed.activePassageIndex < normalized.length
            ) {
              setActivePassageIndex(parsed.activePassageIndex);
            }
          }
        } catch {
          // Ignore malformed draft payloads
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to connect to server.'
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadTest();
    return () => {
      isCancelled = true;
    };
  }, [testId]);

  // 2. Live timer (counts elapsed seconds; caps at durationSeconds when countdown is active)
  useEffect(() => {
    if (loading || error || !test || submissionResult) return;

    const interval = setInterval(() => {
      setElapsedSeconds((prev) => {
        if (durationSeconds !== null && prev >= durationSeconds) {
          return prev;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, error, test, submissionResult, durationSeconds]);

  // 3. Persist in-progress draft to localStorage while practicing
  useEffect(() => {
    if (!testId || loading || error || !test || submissionResult) return;

    const draft: ReadingDraft = {
      answers,
      notesText,
      elapsedSeconds,
      activePassageIndex,
    };

    try {
      window.localStorage.setItem(
        getDraftStorageKey(testId),
        JSON.stringify(draft)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    testId,
    loading,
    error,
    test,
    submissionResult,
    answers,
    notesText,
    elapsedSeconds,
    activePassageIndex,
  ]);

  // 4. Scroll to deferred question after cross-passage tab switch renders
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

  // 5. Keyboard shortcut: press 'N' outside inputs to toggle Notes
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (!isTyping && e.key.toLowerCase() === 'n') {
        setShowNotes((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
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

  const cycleFontSize = () => {
    setFontSize((prev) =>
      prev === 'sm' ? 'base' : prev === 'base' ? 'lg' : 'sm'
    );
  };

  const toggleNotes = () => {
    setShowNotes((prev) => !prev);
  };

  const openConfirmModal = () => {
    setSubmitError(null);
    setIsConfirmModalOpen(true);
  };

  // Submit to FastAPI backend (requires logged-in JWT token)
  const handleConfirmSubmit = async () => {
    if (!test || !token) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const result = await submitTestAnswers(
        {
          test_id: test.id,
          user_answers: answers,
        },
        token
      );
      clearDraft(testId);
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

  // Local grading fallback if user is not signed in
  const handleGuestCheck = () => {
    if (!test) return;
    const questions = test.content?.questions ?? [];
    let correctCount = 0;

    for (const q of questions) {
      if (isAnswerCorrect(answers[q.id], q.correct_answer, q.type)) {
        correctCount += 1;
      }
    }

    clearDraft(testId);
    setIsGuestResult(true);
    setSubmissionResult({
      id: 'guest-preview',
      test_id: test.id,
      user_id: 'guest',
      raw_score: correctCount,
      achieved_band: null,
      submitted_at: new Date().toISOString(),
      user_answers: answers,
    });
    setIsConfirmModalOpen(false);
  };

  const handleRetake = () => {
    clearDraft(testId);
    setAnswers({});
    setNotesText('');
    setElapsedSeconds(0);
    setActivePassageIndex(0);
    setSubmissionResult(null);
    setIsGuestResult(false);
    setSubmitError(null);
    setIsConfirmModalOpen(false);
  };

  return {
    isAuthenticated: Boolean(token),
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
    fontSize,
    showNotes,
    notesText,
    setNotesText,
    isConfirmModalOpen,
    setIsConfirmModalOpen,
    submitting,
    submitError,
    submissionResult,
    isGuestResult,
    handleAnswerChange,
    jumpToQuestion,
    cycleFontSize,
    toggleNotes,
    openConfirmModal,
    handleConfirmSubmit,
    handleGuestCheck,
    handleRetake,
  };
}