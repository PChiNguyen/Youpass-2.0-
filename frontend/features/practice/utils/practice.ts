import { getSkillConfig } from '@/lib/skills/config';
import {
  QuestionGroup,
  SkillType,
  TestItem,
  TestQuestion,
} from '@/types/test';

export interface NormalizedSection {
  id: string;
  label: string;
  title: string;
  paragraphs: string[];
  questionGroups: QuestionGroup[];
  questions: TestQuestion[];
}

export interface PracticeDraft {
  answers: Record<string, string>;
  notesText: string;
  elapsedSeconds: number;
  activeSectionIndex: number;
}

function getDraftStorageKey(skillType: SkillType, testId: string): string {
  return `youpass-${skillType}-draft-${testId}`;
}

export function clearPracticeDraft(
  skillType: SkillType,
  testId: string | undefined
): void {
  if (!testId || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getDraftStorageKey(skillType, testId));
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function loadPracticeDraft(
  skillType: SkillType,
  testId: string,
  sectionCount: number
): Partial<PracticeDraft> | null {
  if (typeof window === 'undefined') return null;

  try {
    const rawDraft = window.localStorage.getItem(
      getDraftStorageKey(skillType, testId)
    );
    if (!rawDraft) return null;

    const parsed = JSON.parse(rawDraft) as Partial<PracticeDraft> & {
      activePassageIndex?: number;
    };
    const draft: Partial<PracticeDraft> = {};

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

    const storedIndex =
      typeof parsed.activeSectionIndex === 'number'
        ? parsed.activeSectionIndex
        : parsed.activePassageIndex;
    if (
      typeof storedIndex === 'number' &&
      storedIndex >= 0 &&
      storedIndex < sectionCount
    ) {
      draft.activeSectionIndex = storedIndex;
    }

    return draft;
  } catch {
    return null;
  }
}

export function savePracticeDraft(
  skillType: SkillType,
  testId: string,
  draft: PracticeDraft
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getDraftStorageKey(skillType, testId),
      JSON.stringify(draft)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizeTestSections(
  test: TestItem | null
): NormalizedSection[] {
  if (!test) return [];

  const unitLabel = getSkillConfig(test.skill_type).unitLabel;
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
            instructions: 'Answer the questions below.',
            question_ids: questions.map((q) => q.id),
          },
        ];

  const multiSections = test.content?.passages;
  if (Array.isArray(multiSections) && multiSections.length > 0) {
    return multiSections.map((section, index) => {
      const sectionId = section.id ?? `p${index + 1}`;
      const groupsForSection = effectiveGroups.filter(
        (group) => group.passage_id === sectionId
      );

      const questionsForSection: TestQuestion[] = [];
      for (const group of groupsForSection) {
        for (const qId of group.question_ids) {
          const q = questionMap.get(qId);
          if (q) questionsForSection.push(q);
        }
      }

      return {
        id: sectionId,
        label: section.label ?? `${unitLabel} ${index + 1}`,
        title: section.title,
        paragraphs: section.paragraphs,
        questionGroups: groupsForSection,
        questions: questionsForSection,
      };
    });
  }

  const single = test.content?.passage;
  return [
    {
      id: single?.id ?? 'p1',
      label: single?.label ?? (test.category || `${unitLabel} 1`),
      title: single?.title ?? test.title,
      paragraphs: single?.paragraphs ?? [],
      questionGroups: effectiveGroups,
      questions,
    },
  ];
}