'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  formatQuestionTypeLabel,
  formatSubmittedDate,
} from '@/features/dashboard/utils/dashboard';
import { ErrorTypeSummary, QuestionErrorItem } from '@/types/submission';

interface ErrorTrackerCardProps {
  errorSummary: ErrorTypeSummary[];
  errors: QuestionErrorItem[];
}

export default function ErrorTrackerCard({
  errorSummary,
  errors,
}: ErrorTrackerCardProps) {
  const [skillFilter, setSkillFilter] = useState<'all' | 'reading' | 'listening'>(
    'all'
  );
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const handleSkillChange = (nextSkill: 'all' | 'reading' | 'listening') => {
    setSkillFilter(nextSkill);
    setTypeFilter('all');
  };

  const readingCount = errors.filter((e) => e.skill_type === 'reading').length;
  const listeningCount = errors.filter(
    (e) => e.skill_type === 'listening'
  ).length;

  const filteredSummary =
    skillFilter === 'all'
      ? errorSummary
      : errorSummary.filter((item) => item.skill_type === skillFilter);

  const filteredErrors = errors.filter((item) => {
    const matchesSkill =
      skillFilter === 'all' || item.skill_type === skillFilter;
    const matchesType =
      typeFilter === 'all' || item.question_type === typeFilter;
    return matchesSkill && matchesType;
  });

  return (
    <section className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-black text-gray-900">
              Reading &amp; Listening Error Tracker
            </h2>
            <p className="text-xs text-gray-500">
              Active mistakes from your latest attempt on each test
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-gray-50 p-1 rounded-2xl border border-gray-200/70">
          {(
            [
              { key: 'all', label: `All (${errors.length})` },
              { key: 'reading', label: `Reading (${readingCount})` },
              { key: 'listening', label: `Listening (${listeningCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleSkillChange(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                skillFilter === tab.key
                  ? 'bg-white text-red-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredSummary.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Weakest Question Types (Click to Filter)
            </h3>
            {typeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Clear type filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSummary.map((item) => {
              const isSelected = typeFilter === item.question_type;
              const errorPct =
                item.total_attempted > 0
                  ? Math.round((item.error_count / item.total_attempted) * 100)
                  : 0;

              return (
                <button
                  key={`${item.skill_type}-${item.question_type}`}
                  type="button"
                  onClick={() =>
                    setTypeFilter(isSelected ? 'all' : item.question_type)
                  }
                  className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-red-50/70 border-red-300 shadow-sm'
                      : 'bg-gray-50/70 border-gray-200/70 hover:border-red-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-gray-900 truncate">
                      {formatQuestionTypeLabel(item.question_type)}
                    </span>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-600 shrink-0">
                      {item.skill_type}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-500 rounded-full"
                      style={{ width: `${errorPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-semibold text-gray-600">
                    {item.error_count} wrong / {item.total_attempted} questions (
                    {errorPct}%)
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filteredErrors.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="text-sm font-bold text-gray-900">
            {errors.length === 0
              ? 'No active mistakes tracked yet!'
              : 'No mistakes match this filter.'}
          </p>
          <p className="text-xs text-gray-500">
            {errors.length === 0
              ? 'Complete a Reading test to automatically analyze missed questions here.'
              : 'Try selecting All to view mistakes from other skills or question types.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {filteredErrors.map((err) => (
            <div
              key={`${err.submission_id}-${err.question_id}`}
              className="py-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${
                      err.skill_type === 'reading'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {err.skill_type}
                  </span>
                  <span className="text-xs font-black text-gray-900">
                    {err.test_title}
                  </span>
                  <span className="text-[11px] font-bold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md">
                    {err.question_number ? `Q${err.question_number}` : err.question_id}
                  </span>
                  <span className="text-[11px] font-semibold text-gray-500">
                    {formatQuestionTypeLabel(err.question_type)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-gray-400">
                    {formatSubmittedDate(err.submitted_at)}
                  </span>
                  {err.skill_type === 'reading' && (
                    <Link
                      href={`/practice/reading/${err.test_id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
                    >
                      Retry <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>

              {err.prompt && (
                <p className="text-sm font-medium text-gray-800">{err.prompt}</p>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="text-gray-500">
                  Your answer:{' '}
                  <strong className="text-red-600">
                    {err.user_answer || '(No answer)'}
                  </strong>
                </span>
                <span className="text-gray-500">
                  Correct answer:{' '}
                  <strong className="text-emerald-700">
                    {err.correct_answer}
                  </strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}