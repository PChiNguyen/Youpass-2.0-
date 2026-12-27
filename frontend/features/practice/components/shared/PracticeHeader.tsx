'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { Clock, StickyNote, Type, X } from 'lucide-react';
import { getSkillConfig } from '@/lib/skills/config';
import { formatDuration } from '@/lib/utils/format';
import { SkillType } from '@/types/test';

interface PracticeHeaderProps {
  title: string;
  skillType?: SkillType;
  displaySeconds: number;
  isCountdown?: boolean;
  isTimeUp?: boolean;
  fontSize: 'sm' | 'base' | 'lg';
  showFontToggle?: boolean;
  headerCenter?: ReactNode;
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
  showFontToggle = true,
  headerCenter,
  onCycleFontSize,
  showNotes,
  onToggleNotes,
}: PracticeHeaderProps) {
  const skillConfig = getSkillConfig(skillType);
  const timerStyle = isTimeUp
    ? 'bg-red-700 animate-pulse'
    : isCountdown
      ? displaySeconds <= 300
        ? 'bg-red-600'
        : 'bg-red-500'
      : 'bg-emerald-600';

  return (
    <header className="h-14 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href={skillConfig.hubHref}
          title={`Exit back to ${skillConfig.label} Hub`}
          className="w-8 h-8 rounded-full border border-gray-200 hover:border-gray-400 hover:bg-gray-50 flex items-center justify-center text-gray-600 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </Link>
        <span className="hidden lg:inline-block text-xs font-bold text-gray-500 truncate max-w-xs">
          {title}
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {headerCenter}
        <div
          className={`inline-flex items-center gap-1.5 sm:gap-2 text-white px-3 sm:px-4 py-1.5 rounded-full font-mono text-xs sm:text-sm font-bold shadow-sm transition-colors shrink-0 ${timerStyle}`}
        >
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>{formatDuration(displaySeconds)}</span>
          {isTimeUp && (
            <span className="hidden sm:inline font-sans text-[11px] font-extrabold uppercase tracking-wide">
              Time&apos;s Up
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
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

        {showFontToggle && (
          <button
            type="button"
            onClick={onCycleFontSize}
            title={`Text size: ${fontSize.toUpperCase()}`}
            className="h-9 px-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer"
          >
            <Type className="w-4 h-4" />
            <span className="uppercase">{fontSize}</span>
          </button>
        )}
      </div>
    </header>
  );
}