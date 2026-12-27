'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { NormalizedSection } from '@/features/practice/utils/practice';
import { SubmissionReviewItem } from '@/types/submission';

interface AnswerReviewListProps {
  reviewItems: SubmissionReviewItem[];
  sections: NormalizedSection[];
  totalQuestions: number;
  rawScore: number;
}

function formatDisplayText(value: string | string[] | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean)
      .join(', ');
  }
  return String(value).trim();
}

export default function AnswerReviewList({
  reviewItems,
  sections,
  totalQuestions,
  rawScore,
}: AnswerReviewListProps) {
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');

  const reviewByQuestionId = useMemo(() => {
    const map = new Map<string, SubmissionReviewItem>();
    for (const item of reviewItems) {
      map.set(item.question_id, item);
    }
    return map;
  }, [reviewItems]);

  const isMultiSection = sections.length > 1;
  const displayedItems = useMemo(() => {
    if (!isMultiSection || selectedSectionId === 'all') {
      return reviewItems;
    }
    const targetSection = sections.find((s) => s.id === selectedSectionId);
    if (!targetSection) return reviewItems;

    return targetSection.questions
      .map((q) => reviewByQuestionId.get(q.id))
      .filter((item): item is SubmissionReviewItem => Boolean(item));
  }, [
    isMultiSection,
    sections,
    reviewByQuestionId,
    reviewItems,
    selectedSectionId,
  ]);

  return (
    <div className="bg-white border border-gray-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <h2 className="text-lg font-black text-gray-900">
          Answer Key &amp; Review
        </h2>

        {isMultiSection && (
          <div className="flex items-center gap-1.5 bg-gray-50 p-1 rounded-2xl border border-gray-200/70 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedSectionId('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedSectionId === 'all'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              All ({rawScore}/{totalQuestions})
            </button>

            {sections.map((s) => {
              const sCorrect = s.questions.filter(
                (q) => reviewByQuestionId.get(q.id)?.is_correct
              ).length;

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSectionId(s.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedSectionId === s.id
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {s.label} ({sCorrect}/{s.questions.length})
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="divide-y divide-gray-100">
        {displayedItems.map((item, idx) => {
          const userAns = formatDisplayText(item.user_answer);
          const correctAns = formatDisplayText(item.correct_answer);
          const questionLabel = item.question_number ?? idx + 1;

          return (
            <div
              key={item.question_id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 flex-1">
                <span
                  className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                    item.is_correct
                      ? 'bg-emerald-600 text-white'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {questionLabel}
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-800">
                    {item.prompt}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="text-gray-500">
                      Your answer:{' '}
                      <strong
                        className={
                          item.is_correct ? 'text-emerald-700' : 'text-red-600'
                        }
                      >
                        {userAns || '(No answer)'}
                      </strong>
                    </span>
                    {!item.is_correct && correctAns && (
                      <span className="text-gray-500">
                        Correct answer:{' '}
                        <strong className="text-emerald-700">
                          {correctAns}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="shrink-0 pl-10 sm:pl-0">
                {item.is_correct ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 bg-red-50 px-3 py-1 rounded-full">
                    <XCircle className="w-3.5 h-3.5" /> Incorrect
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}