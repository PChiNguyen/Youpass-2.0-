'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { IELTS_BAND_OPTIONS } from '@/features/dashboard/utils/dashboard';
import { WritingTaskType } from '@/types/submission';

interface WritingSidebarPanelProps {
  taskType: WritingTaskType;
  wordCount: number;
  paragraphCount: number;
  minWords: number;
  targetBand: number;
  promptReady: boolean;
  essayReady: boolean;
  hasImage: boolean;
  isGrading: boolean;
  gradingStatusLabel: string;
  submitError: string | null;
  onTargetBandChange: (band: number) => void;
  onSubmitClick: () => void;
}

const CRITERIA_ITEMS = [
  {
    code: 'TR',
    task1Title: 'Task Achievement',
    task2Title: 'Task Response',
    hint: 'Clear overview/position, all prompt parts addressed, well-supported ideas.',
  },
  {
    code: 'CC',
    task1Title: 'Coherence and Cohesion',
    task2Title: 'Coherence and Cohesion',
    hint: 'Logical paragraph progression, central topic per paragraph, natural linking.',
  },
  {
    code: 'LR',
    task1Title: 'Lexical Resource',
    task2Title: 'Lexical Resource',
    hint: 'Precise academic collocations, varied vocabulary, accurate spelling.',
  },
  {
    code: 'GRA',
    task1Title: 'Grammatical Range & Accuracy',
    task2Title: 'Grammatical Range & Accuracy',
    hint: 'Mix of simple and complex clauses with reliable punctuation and tense control.',
  },
] as const;

export default function WritingSidebarPanel({
  taskType,
  wordCount,
  paragraphCount,
  minWords,
  targetBand,
  promptReady,
  essayReady,
  hasImage,
  isGrading,
  gradingStatusLabel,
  submitError,
  onTargetBandChange,
  onSubmitClick,
}: WritingSidebarPanelProps) {
  const [openCode, setOpenCode] = useState<string | null>(null);
  const progressPct = Math.min(100, Math.round((wordCount / minWords) * 100));
  const remainingWords = Math.max(0, minWords - wordCount);
  const canSubmit = promptReady && essayReady && !isGrading;

  return (
    <aside className="space-y-4">
      <div className="bg-white border border-gray-200 rounded-3xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-gray-500">Word Count</span>
          <span
            className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
              remainingWords === 0
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {remainingWords === 0
              ? 'Target length reached'
              : `Need ${remainingWords} more`}
          </span>
        </div>

        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl font-black text-gray-900">{wordCount}</span>
          <span className="text-xs font-semibold text-gray-500">
            / {minWords} words
          </span>
        </div>

        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all rounded-full ${
              remainingWords === 0 ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
          <span className="font-semibold">
            {paragraphCount} {paragraphCount === 1 ? 'paragraph' : 'paragraphs'}
          </span>
          <label className="inline-flex items-center gap-1.5 font-bold text-gray-700">
            <span>Target:</span>
            <select
              aria-label="Target Writing Band"
              value={targetBand}
              onChange={(e) => onTargetBandChange(Number(e.target.value))}
              className="bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 text-xs font-extrabold text-gray-900 cursor-pointer"
            >
              {IELTS_BAND_OPTIONS.map((band) => (
                <option key={band} value={band}>
                  Band {band.toFixed(1)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-3xl p-5 shadow-sm space-y-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
          Ready to Grade
        </h3>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-semibold text-gray-700">
              {promptReady ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <Circle className="w-4 h-4 text-amber-500" />
              )}
              Writing Prompt
            </span>
            <span
              className={`font-bold ${
                promptReady ? 'text-emerald-700' : 'text-amber-600'
              }`}
            >
              {promptReady ? 'Ready' : 'Missing'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-semibold text-gray-700">
              {essayReady ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <Circle className="w-4 h-4 text-amber-500" />
              )}
              Essay (15+ words min)
            </span>
            <span
              className={`font-bold ${
                essayReady ? 'text-emerald-700' : 'text-amber-600'
              }`}
            >
              {wordCount} words
            </span>
          </div>

          {taskType === 'task1' && (
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold text-gray-700">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    hasImage ? 'text-emerald-600' : 'text-gray-300'
                  }`}
                />
                Chart Image
              </span>
              <span className="font-semibold text-gray-500">
                {hasImage ? 'Attached' : 'Optional'}
              </span>
            </div>
          )}
        </div>

        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
            {submitError}
          </div>
        )}

        <button
          type="button"
          disabled={!canSubmit}
          onClick={onSubmitClick}
          className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm py-3 px-4 rounded-2xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isGrading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {gradingStatusLabel}
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Grade Essay (Free AI)
            </>
          )}
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-3xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
            Grading Criteria
          </h3>
          <span className="text-[11px] font-bold bg-gray-100 text-gray-700 px-2.5 py-0.5 rounded-full">
            Band {targetBand.toFixed(1)}
          </span>
        </div>

        <div className="divide-y divide-gray-100">
          {CRITERIA_ITEMS.map((item) => {
            const isOpen = openCode === item.code;
            const title =
              taskType === 'task1' ? item.task1Title : item.task2Title;

            return (
              <div key={item.code} className="py-2 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenCode(isOpen ? null : item.code)}
                  className="w-full flex items-center justify-between gap-2 text-left py-1 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-7 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-black flex items-center justify-center shrink-0">
                      {item.code}
                    </span>
                    <span className="text-xs font-bold text-gray-800 truncate">
                      {title}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="text-xs text-gray-500 pl-10 pt-1 pb-1 leading-relaxed">
                    {item.hint}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}