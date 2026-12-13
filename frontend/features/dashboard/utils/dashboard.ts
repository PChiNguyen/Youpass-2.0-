export const IELTS_BAND_OPTIONS: readonly number[] = [
  4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0,
];

const QUESTION_TYPE_LABELS: Record<string, string> = {
  true_false_not_given: 'True / False / Not Given',
  yes_no_not_given: 'Yes / No / Not Given',
  multiple_choice: 'Multiple Choice',
  multiple_choice_many: 'Multiple Choice (Multi)',
  gap_filling: 'Gap Filling',
  sentence_completion: 'Sentence Completion',
  summary_completion: 'Summary Completion',
  matching_information: 'Matching Information',
  matching_headings: 'Matching Headings',
  matching_features: 'Matching Features',
};

export function formatBandScore(score: number | null | undefined): string {
  if (score === null || score === undefined) return '--';
  return score.toFixed(1);
}

export function formatExamDate(examDate: string | null): string {
  if (!examDate) return 'Not scheduled';
  const match = examDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return examDate;
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

export function getDaysRemaining(examDate: string | null): number | null {
  if (!examDate) return null;
  const match = examDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetLocal = new Date(year, month - 1, day);
  return Math.round((targetLocal.getTime() - todayLocal.getTime()) / 86_400_000);
}

export function formatSubmittedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatQuestionTypeLabel(questionType: string): string {
  if (QUESTION_TYPE_LABELS[questionType]) {
    return QUESTION_TYPE_LABELS[questionType];
  }
  return questionType
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}