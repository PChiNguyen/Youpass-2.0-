'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import {
  isAnswerCorrect,
  NormalizedPassage,
} from '@/features/practice/utils/reading';
import { TestQuestion } from '@/types/test';

interface AnswerReviewListProps {
  questions: TestQuestion[];
  passages: NormalizedPassage[];
  userAnswers: Record<string, string>;
  rawScore: number;
}

export default function AnswerReviewList({
  questions,
  passages,
  userAnswers,
  rawScore,
}: AnswerReviewListProps) {
  const [selectedPassageId, setSelectedPassageId] = useState<string>('all');

  const isMultiPassage = passages.length > 1;
  const totalQuestions = questions.length;
  const displayedQuestions =
    !isMultiPassage || selectedPassageId === 'all'
      ? questions
      : (passages.find((p) => p.id === selectedPassageId)?.questions ??
        questions);

  return (
    <div className="bg-white border border-gray-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <h2 className="text-lg font-black text-gray-900">
          Answer Key &amp; Review
        </h2>

        {isMultiPassage && (
          <div className="flex items-center gap-1.5 bg-gray-50 p-1 rounded-2xl border border-gray-200/70 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedPassageId('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedPassageId === 'all'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              All ({rawScore}/{totalQuestions})
            </button>

            {passages.map((p) => {
              const pCorrect = p.questions.filter((q) =>
                isAnswerCorrect(userAnswers[q.id], q.correct_answer, q.type)
              ).length;

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPassageId(p.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedPassageId === p.id
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {p.label} ({pCorrect}/{p.questions.length})
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="divide-y divide-gray-100">
        {displayedQuestions.map((q) => {
          const userAns = (userAnswers[q.id] ?? '').trim();
          const correctAns = (q.correct_answer ?? '').trim();
          const isCorrect = isAnswerCorrect(userAns, q.correct_answer, q.type);

          return (
            <div
              key={q.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 flex-1">
                <span
                  className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                    isCorrect
                      ? 'bg-emerald-600 text-white'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {q.number}
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-800">
                    {q.prompt}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="text-gray-500">
                      Your answer:{' '}
                      <strong
                        className={
                          isCorrect ? 'text-emerald-700' : 'text-red-600'
                        }
                      >
                        {userAns || '(No answer)'}
                      </strong>
                    </span>
                    {!isCorrect && correctAns && (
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
                {isCorrect ? (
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