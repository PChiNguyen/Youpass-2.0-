'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { formatDuration } from '@/lib/utils/format';
import { SubmissionDetailItem } from '@/types/submission';
import { TestItem } from '@/types/test';

interface WritingFeedbackViewProps {
  test: TestItem;
  submission: SubmissionDetailItem;
  elapsedSeconds: number;
  onRetake: () => void;
}

export default function WritingFeedbackView({
  test,
  submission,
  elapsedSeconds,
  onRetake,
}: WritingFeedbackViewProps) {
  const feedback = submission.ai_feedback;
  const overallBand =
    submission.achieved_band ?? feedback?.overall_band ?? null;
  const taskLabel =
    feedback?.task_type === 'task1' ||
    submission.user_answers?.task_type === 'task1'
      ? 'Task 1 Academic'
      : 'Task 2 Essay';
  const wordCount =
    typeof submission.user_answers?.word_count === 'number'
      ? submission.user_answers.word_count
      : null;
  const submittedPrompt =
    typeof submission.user_answers?.prompt === 'string'
      ? submission.user_answers.prompt
      : '';
  const submittedEssay =
    typeof submission.user_answers?.essay === 'string'
      ? submission.user_answers.essay
      : '';

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/skills/writing"
            className="inline-flex items-center gap-2 text-sm font-bold text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Writing Hub
          </Link>

          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Write New Response
          </button>
        </div>

        <div className="bg-white border border-gray-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  AI Examiner Report
                </span>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-gray-100 text-gray-700">
                  {taskLabel}
                </span>
              </div>
              <h1 className="text-2xl font-black text-gray-900">
                {test.title}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {elapsedSeconds > 0 && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 bg-gray-50 px-3.5 py-2 rounded-xl border border-gray-200/70">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                  {formatDuration(elapsedSeconds)}
                </span>
              )}
              <div className="bg-blue-50 border border-blue-200 rounded-2xl px-5 py-3 text-center">
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                  Overall Band
                </span>
                <span className="text-3xl font-black text-blue-800 inline-flex items-center gap-1">
                  <Award className="w-5 h-5" />
                  {overallBand !== null ? overallBand.toFixed(1) : '--'}
                </span>
              </div>
            </div>
          </div>

          {feedback?.summary && (
            <p className="text-sm text-gray-700 leading-relaxed">
              {feedback.summary}
            </p>
          )}

          {feedback?.chart_overview && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
              <Eye className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-xs font-extrabold text-amber-900">
                  Chart Visual Analysis
                </p>
                <p className="text-xs text-amber-800 leading-relaxed">
                  {feedback.chart_overview}
                </p>
              </div>
            </div>
          )}
        </div>

        {(feedback?.criteria?.length ?? 0) > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {feedback?.criteria?.map((item) => (
              <div
                key={item.criterion}
                className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-gray-900">
                    {item.label}
                  </h2>
                  <span className="text-sm font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
                    Band {item.band.toFixed(1)}
                  </span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {item.feedback}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Strengths
            </h3>
            <ul className="space-y-2 text-xs text-gray-700">
              {(feedback?.strengths ?? []).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-amber-800 flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-600" /> Key Improvements
            </h3>
            <ul className="space-y-2 text-xs text-gray-700">
              {(feedback?.improvements ?? []).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {(feedback?.corrections?.length ?? 0) > 0 && (
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" /> Sentence Upgrades
            </h3>
            <div className="divide-y divide-gray-100">
              {feedback?.corrections?.map((c, idx) => (
                <div key={idx} className="py-3 space-y-1 text-xs">
                  <p className="text-red-600 line-through">{c.original}</p>
                  <p className="text-emerald-700 font-bold">{c.suggestion}</p>
                  <p className="text-gray-500">{c.reason}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {submittedEssay && (
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-gray-900">
                Your Submitted Essay
              </h3>
              {wordCount !== null && (
                <span className="text-xs font-bold text-gray-500">
                  {wordCount} words
                </span>
              )}
            </div>
            {submittedPrompt && (
              <p className="text-xs font-semibold text-gray-600 bg-gray-50 rounded-xl p-3">
                Prompt: {submittedPrompt}
              </p>
            )}
            <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed">
              {submittedEssay}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}