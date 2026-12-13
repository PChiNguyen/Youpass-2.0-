import { SubmissionItem } from '@/types/submission';
import { QuestionGroup, TestItem, TestQuestion } from '@/types/test';

export interface NormalizedPassage {
  id: string;
  label: string;
  title: string;
  paragraphs: string[];
  questionGroups: QuestionGroup[];
  questions: TestQuestion[];
}

export interface ReadingDraft {
  answers: Record<string, string>;
  notesText: string;
  elapsedSeconds: number;
  activePassageIndex: number;
}

function getDraftStorageKey(testId: string): string {
  return `youpass-reading-draft-${testId}`;
}

export function clearReadingDraft(testId: string | undefined): void {
  if (!testId || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getDraftStorageKey(testId));
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function loadReadingDraft(
  testId: string,
  passageCount: number
): Partial<ReadingDraft> | null {
  if (typeof window === 'undefined') return null;

  try {
    const rawDraft = window.localStorage.getItem(getDraftStorageKey(testId));
    if (!rawDraft) return null;

    const parsed = JSON.parse(rawDraft) as Partial<ReadingDraft>;
    const draft: Partial<ReadingDraft> = {};

    if (
      parsed.answers &&
      typeof parsed.answers === 'object' &&
      !Array.isArray(parsed.answers)
    ) {
      draft.answers = parsed.answers;
    }
    if (typeof parsed.notesText === 'string') {
      draft.notesText = parsed.notesText;
    }
    if (
      typeof parsed.elapsedSeconds === 'number' &&
      Number.isFinite(parsed.elapsedSeconds) &&
      parsed.elapsedSeconds >= 0
    ) {
      draft.elapsedSeconds = Math.floor(parsed.elapsedSeconds);
    }
    if (
      typeof parsed.activePassageIndex === 'number' &&
      parsed.activePassageIndex >= 0 &&
      parsed.activePassageIndex < passageCount
    ) {
      draft.activePassageIndex = parsed.activePassageIndex;
    }

    return draft;
  } catch {
    return null;
  }
}

export function saveReadingDraft(testId: string, draft: ReadingDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getDraftStorageKey(testId),
      JSON.stringify(draft)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizeTestPassages(
  test: TestItem | null
): NormalizedPassage[] {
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
            instructions:
              'Answer the questions below based on the reading passage.',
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

export function buildGuestSubmission(
  test: TestItem,
  answers: Record<string, string>
): SubmissionItem {
  const questions = test.content?.questions ?? [];
  let correctCount = 0;

  for (const q of questions) {
    if (isAnswerCorrect(answers[q.id], q.correct_answer, q.type)) {
      correctCount += 1;
    }
  }

  return {
    id: 'guest-preview',
    test_id: test.id,
    user_id: 'guest',
    raw_score: correctCount,
    achieved_band: null,
    submitted_at: new Date().toISOString(),
    user_answers: answers,
  };
}