'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Award, Clock, RotateCcw, ArrowLeft } from 'lucide-react';
import AnswerReviewList from '@/features/practice/components/AnswerReviewList';
import { normalizeTestPassages } from '@/features/practice/utils/reading';
import { formatDuration } from '@/lib/utils/format';
import { SubmissionItem } from '@/types/submission';
import { TestItem } from '@/types/test';

interface SubmissionResultViewProps {
  test: TestItem;
  submission: SubmissionItem;
  elapsedSeconds: number;
  isGuestResult: boolean;
  onRetake: () => void;
}

export default function SubmissionResultView({
  test,
  submission,
  elapsedSeconds,
  isGuestResult,
  onRetake,
}: SubmissionResultViewProps) {
  const questions = test.content?.questions ?? [];
  const passages = useMemo(() => normalizeTestPassages(test), [test]);

  const totalQuestions = questions.length;
  const rawScore = submission.raw_score ?? 0;
  const showBandCard =
    totalQuestions >= 40 && submission.achieved_band !== null;

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/skills/reading"
            className="inline-flex items-center gap-2 text-sm font-bold text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Reading Hub
          </Link>

          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Retake Test
          </button>
        </div>

        <div className="bg-white border border-gray-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
            <div className="space-y-1">
              <span
                className={`inline-block text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full ${
                  isGuestResult
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {isGuestResult
                  ? 'Guest Preview (Not Saved)'
                  : 'Saved to Account'}
              </span>
              <h1 className="text-2xl font-black text-gray-900">
                {test.title}
              </h1>
            </div>

            <div className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 bg-gray-50 px-4 py-2 rounded-2xl border border-gray-200/70">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>Time: {formatDuration(elapsedSeconds)}</span>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              showBandCard ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
            }`}
          >
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 text-center space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Raw Score
              </span>
              <p className="text-3xl font-black text-emerald-800">
                {rawScore} / {totalQuestions}
              </p>
            </div>

            {showBandCard && submission.achieved_band !== null && (
              <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 text-center space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center justify-center gap-1">
                  <Award className="w-3.5 h-3.5" /> Estimated Band
                </span>
                <p className="text-3xl font-black text-blue-800">
                  {submission.achieved_band.toFixed(1)}
                </p>
              </div>
            )}

            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 text-center space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Accuracy
              </span>
              <p className="text-3xl font-black text-gray-900">
                {totalQuestions > 0
                  ? `${Math.round((rawScore / totalQuestions) * 100)}%`
                  : '0%'}
              </p>
            </div>
          </div>

          {totalQuestions < 40 ? (
            <p className="text-xs text-gray-500">
              Single-passage drill (&lt; 40 questions): scored by raw score and
              accuracy. Full IELTS band conversion applies to complete
              40-question tests.
            </p>
          ) : (
            isGuestResult && (
              <p className="text-xs text-amber-700">
                Sign in and submit your test to calculate and save your official
                IELTS Band score.
              </p>
            )
          )}
        </div>

        <AnswerReviewList
          questions={questions}
          passages={passages}
          userAnswers={submission.user_answers}
          rawScore={rawScore}
        />
      </div>
    </div>
  );
}