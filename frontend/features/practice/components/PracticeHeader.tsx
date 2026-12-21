'use client';

import Link from 'next/link';
import { X, Clock, StickyNote, Type } from 'lucide-react';
import { formatDuration } from '@/lib/utils/format';
import { SkillType } from '@/types/test';

interface PracticeHeaderProps {
  title: string;
  skillType?: SkillType;
  displaySeconds: number;
  isCountdown?: boolean;
  isTimeUp?: boolean;
  fontSize: 'sm' | 'base' | 'lg';
  onCycleFontSize: () => void;
  showNotes: boolean;
  onToggleNotes: () => void;
}

export default function PracticeHeader({
  title,
  skillType = 'reading',
  displaySeconds,
  isCountdown = false,
  isTimeUp = false,
  fontSize,
  onCycleFontSize,
  showNotes,
  onToggleNotes,
}: PracticeHeaderProps) {
  const hubLabel = skillType.charAt(0).toUpperCase() + skillType.slice(1);
  const timerStyle = isTimeUp
    ? 'bg-red-700 animate-pulse'
    : isCountdown
      ? displaySeconds <= 300
        ? 'bg-red-600'
        : 'bg-red-500'
      : 'bg-emerald-600';

  return (
    <header className="h-14 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between shrink-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href={`/skills/${skillType}`}
          title={`Exit back to ${hubLabel} Hub`}
          className="w-8 h-8 rounded-full border border-gray-200 hover:border-gray-400 hover:bg-gray-50 flex items-center justify-center text-gray-600 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </Link>
        <span className="hidden md:inline-block text-xs font-bold text-gray-500 truncate max-w-xs">
          {title}
        </span>
      </div>

      <div
        className={`inline-flex items-center gap-2 text-white px-4 py-1.5 rounded-full font-mono text-sm font-bold shadow-sm transition-colors ${timerStyle}`}
      >
        <Clock className="w-4 h-4" />
        <span>{formatDuration(displaySeconds)}</span>
        {isTimeUp && (
          <span className="font-sans text-[11px] font-extrabold uppercase tracking-wide">
            Time&apos;s Up
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleNotes}
          title="Toggle Scratchpad Notes"
          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
            showNotes
              ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <StickyNote className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onCycleFontSize}
          title={`Reading text size: ${fontSize.toUpperCase()}`}
          className="h-9 px-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer"
        >
          <Type className="w-4 h-4" />
          <span className="uppercase">{fontSize}</span>
        </button>
      </div>
    </header>
  );
}