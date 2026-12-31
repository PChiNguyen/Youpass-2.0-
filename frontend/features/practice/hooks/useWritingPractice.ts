'use client';

import { ClipboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { getMyProfile } from '@/features/dashboard/api';
import { getSubmissionById, getTestById } from '@/features/practice/api';
import { usePracticeTools } from '@/features/practice/hooks/usePracticeTools';
import {
  clearWritingDraft,
  countWritingParagraphs,
  countWritingWords,
  loadWritingDraft,
  readValidatedWritingImage,
  saveWritingDraft,
  WritingDraft,
} from '@/features/practice/utils/writing';
import { useAuthStore } from '@/store/useAuthStore';
import { SubmissionDetailItem, WritingTaskType } from '@/types/submission';
import { TestItem } from '@/types/test';

const TIMER_SAVE_INTERVAL_MS = 10_000;

export function useWritingPractice(
  testId: string | undefined,
  initialSubmissionId?: string | null
) {
  const token = useAuthStore((state) => state.token);
  const tools = usePracticeTools();
  const { notesText, setNotesText, resetTools } = tools;

  const [test, setTest] = useState<TestItem | null>(null);
  const [loadedSubmission, setLoadedSubmission] =
    useState<SubmissionDetailItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [taskType, setTaskType] = useState<WritingTaskType>('task2');
  const [promptText, setPromptText] = useState('');
  const [essayText, setEssayText] = useState('');
  const [targetBand, setTargetBand] = useState(6.5);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const latestDraftRef = useRef<WritingDraft>({
    taskType: 'task2',
    promptText: '',
    essayText: '',
    targetBand: 6.5,
    notesText: '',
    elapsedSeconds: 0,
  });

  useEffect(() => {
    if (!testId) return;
    let cancelled = false;

    async function loadData() {
      try {
        const [testData, subData, profileData] = await Promise.all([
          getTestById(testId!),
          initialSubmissionId && token
            ? getSubmissionById(initialSubmissionId, token).catch(() => null)
            : Promise.resolve(null),
          token ? getMyProfile(token).catch(() => null) : Promise.resolve(null),
        ]);
        if (cancelled) return;

        setTest(testData);
        if (subData && subData.status === 'completed') {
          setLoadedSubmission(subData);
        }

        const defaultTask: WritingTaskType =
          testData.category === 'Task 1' ? 'task1' : 'task2';
        const isCustom = Boolean(testData.slug?.startsWith('custom-writing'));
        const seededPrompt = isCustom
          ? ''
          : (testData.content?.passage?.paragraphs ?? []).join('\n\n');
        const draft = loadDraftOrNull(testId!);

        setTaskType(draft?.taskType ?? defaultTask);
        setPromptText(draft?.promptText ?? seededPrompt);
        setEssayText(draft?.essayText ?? '');
        setTargetBand(
          draft?.targetBand ?? profileData?.target_writing ?? 6.5
        );
        if (draft?.notesText !== undefined) setNotesText(draft.notesText);
        if (
          typeof draft?.elapsedSeconds === 'number' &&
          draft.elapsedSeconds >= 0
        ) {
          setElapsedSeconds(Math.floor(draft.elapsedSeconds));
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to load Writing task.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    function loadDraftOrNull(id: string) {
      return loadWritingDraft(id);
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [testId, initialSubmissionId, token, setNotesText]);

  useEffect(() => {
    latestDraftRef.current = {
      taskType,
      promptText,
      essayText,
      targetBand,
      notesText,
      elapsedSeconds,
    };
  }, [taskType, promptText, essayText, targetBand, notesText, elapsedSeconds]);

  const durationSeconds = (taskType === 'task1' ? 20 : 40) * 60;
  const displaySeconds = Math.max(0, durationSeconds - elapsedSeconds);
  const isTimeUp = displaySeconds === 0;

  useEffect(() => {
    if (loading || error || !test || loadedSubmission) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) =>
        prev >= durationSeconds ? prev : prev + 1
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [loading, error, test, loadedSubmission, durationSeconds]);

  useEffect(() => {
    if (!testId || loading || error || !test || loadedSubmission) return;
    saveWritingDraft(testId, {
      taskType,
      promptText,
      essayText,
      targetBand,
      notesText,
      elapsedSeconds: latestDraftRef.current.elapsedSeconds,
    });
  }, [
    testId,
    loading,
    error,
    test,
    loadedSubmission,
    taskType,
    promptText,
    essayText,
    targetBand,
    notesText,
  ]);

  useEffect(() => {
    if (!testId || loading || error || !test || loadedSubmission) return;
    const persist = () => saveWritingDraft(testId, latestDraftRef.current);
    const timer = setInterval(persist, TIMER_SAVE_INTERVAL_MS);
    window.addEventListener('beforeunload', persist);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', persist);
    };
  }, [testId, loading, error, test, loadedSubmission]);

  const wordCount = useMemo(() => countWritingWords(essayText), [essayText]);
  const paragraphCount = useMemo(
    () => countWritingParagraphs(essayText),
    [essayText]
  );
  const minWords = taskType === 'task1' ? 150 : 250;

  const handleTaskTypeChange = (nextTask: WritingTaskType) => {
    setTaskType(nextTask);
    if (nextTask === 'task2') {
      setImageDataUrl(null);
      setImageName(null);
      setImageError(null);
    }
  };

  const handleImageFile = (file: File) => {
    setImageError(null);
    readValidatedWritingImage(
      file,
      (dataUrl, name) => {
        setImageDataUrl(dataUrl);
        setImageName(name);
      },
      (msg) => setImageError(msg)
    );
  };

  const handlePasteImage = (e: ClipboardEvent<HTMLElement>) => {
    if (taskType !== 'task1') return;
    const items = Array.from(e.clipboardData?.items ?? []);
    const imgItem = items.find((item) => item.type.startsWith('image/'));
    if (!imgItem) return;
    const file = imgItem.getAsFile();
    if (file) {
      e.preventDefault();
      handleImageFile(file);
    }
  };

  const clearImage = () => {
    setImageDataUrl(null);
    setImageName(null);
    setImageError(null);
  };

  const resetPractice = () => {
    clearWritingDraft(testId);
    setLoadedSubmission(null);
    setEssayText('');
    clearImage();
    resetTools();
    setElapsedSeconds(0);
  };

  return {
    test,
    loadedSubmission,
    loading,
    error,
    taskType,
    promptText,
    setPromptText,
    essayText,
    setEssayText,
    targetBand,
    setTargetBand,
    imageDataUrl,
    imageName,
    imageError,
    wordCount,
    paragraphCount,
    minWords,
    elapsedSeconds,
    displaySeconds,
    isTimeUp,
    handleTaskTypeChange,
    handleImageFile,
    handlePasteImage,
    clearImage,
    resetPractice,
    ...tools,
  };
}