'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  History,
  Loader2,
} from 'lucide-react';
import { formatSubmittedDate } from '@/features/dashboard/utils/dashboard';
import { getPracticeHref, getSkillConfig } from '@/lib/skills/config';
import { SubmissionHistoryItem } from '@/types/submission';
import { SkillType } from '@/types/test';

interface PracticeHistoryCardProps {
  history: SubmissionHistoryItem[];
}

const SKILL_TABS: readonly { key: 'all' | SkillType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'reading', label: 'Reading' },
  { key: 'listening', label: 'Listening' },
  { key: 'writing', label: 'Writing' },
  { key: 'speaking', label: 'Speaking' },
];

export default function PracticeHistoryCard({
  history,
}: PracticeHistoryCardProps) {
  const [activeSkill, setActiveSkill] = useState<'all' | SkillType>('all');

  const filteredHistory =
    activeSkill === 'all'
      ? history
      : history.filter((item) => item.skill_type === activeSkill);

  return (
    <section className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-black text-gray-900">
              Practice History
            </h2>
            <p className="text-xs text-gray-500">
              {history.length}{' '}
              {history.length === 1 ? 'submission' : 'submissions'} recorded
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-gray-50 p-1 rounded-2xl border border-gray-200/70 overflow-x-auto">
          {SKILL_TABS.map((tab) => {
            const count =
              tab.key === 'all'
                ? history.length
                : history.filter((item) => item.skill_type === tab.key).length;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveSkill(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeSkill === tab.key
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filteredHistory.length === 0 ? (
        <div className="py-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <p className="text-sm font-bold text-gray-900">
              You haven&apos;t completed any{' '}
              {activeSkill === 'all' ? '' : `${activeSkill} `}tests yet!
            </p>
            <p className="text-xs text-gray-500">
              {activeSkill === 'speaking'
                ? 'Speaking practice rooms are coming soon. Try Reading, Listening, or Writing now!'
                : 'Choose a Reading, Listening, or Writing task and start practicing.'}
            </p>
          </div>
          <Link
            href="/skills/reading"
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-sm transition-colors"
          >
            Start Practicing <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {filteredHistory.map((item) => {
            const skillConfig = getSkillConfig(item.skill_type);
            const accuracy =
              item.raw_score !== null && item.total_questions > 0
                ? Math.round((item.raw_score / item.total_questions) * 100)
                : null;
            const isPending =
              item.status === 'pending' || item.status === 'processing';
            const isFailed = item.status === 'failed';
            const isWritingFeedback =
              item.skill_type === 'writing' &&
              !isPending &&
              !isFailed &&
              item.achieved_band !== null;
            const actionHref = isWritingFeedback
              ? `/practice/writing/${item.test_id}?submission=${item.id}`
              : getPracticeHref(item.skill_type, item.test_id);

            return (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${skillConfig.badgeClass}`}
                    >
                      {item.skill_type}
                    </span>
                    {item.category && (
                      <span className="text-[11px] font-bold text-gray-600 bg-gray-100 px-2.5 py-0.5 rounded-full">
                        {item.category}
                      </span>
                    )}
                    <span className="text-xs text-gray-400 font-medium">
                      {formatSubmittedDate(item.submitted_at)}
                    </span>
                  </div>
                  <p className="text-sm font-black text-gray-900 truncate">
                    {item.test_title}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {item.raw_score !== null && item.total_questions > 0 && (
                    <div className="text-right">
                      <p className="text-sm font-black text-gray-900">
                        {item.raw_score} / {item.total_questions}
                      </p>
                      {accuracy !== null && (
                        <p className="text-[11px] font-semibold text-gray-500">
                          {accuracy}% accuracy
                        </p>
                      )}
                    </div>
                  )}

                  {isPending && (
                    <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-xl text-xs font-bold">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> AI
                      Grading...
                    </span>
                  )}

                  {isFailed && (
                    <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-xl text-xs font-bold">
                      <AlertCircle className="w-3.5 h-3.5" /> Grading Failed
                    </span>
                  )}

                  {item.achieved_band !== null && (
                    <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-xl text-xs font-extrabold">
                      <Award className="w-3.5 h-3.5" /> Band{' '}
                      {item.achieved_band.toFixed(1)}
                    </span>
                  )}

                  {skillConfig.enabled ? (
                    <Link
                      href={actionHref}
                      className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-xl transition-colors"
                    >
                      {isWritingFeedback ? 'View Feedback' : 'Retake'}{' '}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <span className="text-[11px] font-semibold text-gray-400 px-2">
                      Review Soon
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}