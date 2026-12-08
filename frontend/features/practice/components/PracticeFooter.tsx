'use client';

import { CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { NormalizedPassage } from '@/features/practice/hooks/useReadingPractice';
import { TestQuestion } from '@/types/test';

interface PracticeFooterProps {
  passages: NormalizedPassage[];
  activePassageIndex: number;
  onSelectPassage: (index: number) => void;
  allQuestions: TestQuestion[];
  answers: Record<string, string>;
  onJumpToQuestion: (questionId: string) => void;
  onFinishClick: () => void;
}

export default function PracticeFooter({
  passages,
  activePassageIndex,
  onSelectPassage,
  allQuestions,
  answers,
  onJumpToQuestion,
  onFinishClick,
}: PracticeFooterProps) {
  const isMultiPassage = passages.length > 1;
  const totalAnswered = allQuestions.filter(
    (q) => (answers[q.id] ?? '').trim().length > 0
  ).length;

  return (
    <footer className="h-16 bg-white border-t border-gray-200 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 z-20">
      <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1">
        {passages.map((passage, index) => {
          const isActive = index === activePassageIndex;
          const passageAnswered = passage.questions.filter(
            (q) => (answers[q.id] ?? '').trim().length > 0
          ).length;

          if (!isActive && isMultiPassage) {
            return (
              <button
                key={passage.id}
                type="button"
                onClick={() => onSelectPassage(index)}
                className="px-3.5 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 hover:border-gray-300 text-xs font-bold text-gray-700 whitespace-nowrap transition-colors shrink-0 cursor-pointer"
              >
                {passage.label}{' '}
                <span className="text-gray-400 font-semibold ml-1">
                  ({passageAnswered}/{passage.questions.length})
                </span>
              </button>
            );
          }

          return (
            <div
              key={passage.id}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500 bg-white shrink-0"
            >
              {isMultiPassage && (
                <span className="text-[11px] font-extrabold text-emerald-700 pr-1 whitespace-nowrap">
                  {passage.label}:
                </span>
              )}

              {passage.questions.map((q) => {
                const isAnswered = (answers[q.id] ?? '').trim().length > 0;

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onJumpToQuestion(q.id)}
                    title={`Jump to Question ${q.number}`}
                    className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                      isAnswered
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    {q.number}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {isMultiPassage && (
          <div className="hidden md:flex items-center gap-1">
            <button
              type="button"
              disabled={activePassageIndex === 0}
              onClick={() => onSelectPassage(activePassageIndex - 1)}
              aria-label="Previous passage"
              className="w-8 h-8 rounded-full border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={activePassageIndex >= passages.length - 1}
              onClick={() => onSelectPassage(activePassageIndex + 1)}
              aria-label="Next passage"
              className="w-8 h-8 rounded-full border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <span className="hidden sm:inline-block text-xs font-bold text-gray-500">
          {totalAnswered} / {allQuestions.length} answered
        </span>

        <button
          type="button"
          onClick={onFinishClick}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-extrabold transition-all cursor-pointer ${
            totalAnswered > 0
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
              : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          Finish
        </button>
      </div>
    </footer>
  );
}