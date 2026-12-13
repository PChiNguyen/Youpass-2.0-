'use client';

import { BookA, Highlighter, StickyNote, X } from 'lucide-react';

interface PracticeToolsSidebarProps {
  showNotes: boolean;
  notesText: string;
  onToggleNotes: () => void;
  onNotesTextChange: (value: string) => void;
}

export default function PracticeToolsSidebar({
  showNotes,
  notesText,
  onToggleNotes,
  onNotesTextChange,
}: PracticeToolsSidebarProps) {
  return (
    <>
      <aside className="hidden sm:flex w-20 bg-white border-r border-gray-200 flex-col items-center py-5 px-2 gap-4 shrink-0">
        <span className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider">
          Tools
        </span>

        <button
          type="button"
          disabled
          title="Text highlighting is coming soon"
          className="w-full py-2.5 px-1 rounded-xl border border-gray-200 bg-gray-50 flex flex-col items-center gap-1 text-center opacity-55 cursor-not-allowed"
        >
          <Highlighter className="w-4 h-4 text-gray-400" />
          <span className="text-[10px] font-bold text-gray-500 leading-tight">
            Highlight
            <br />
            Soon
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleNotes}
          className={`w-full py-2.5 px-1 rounded-xl border flex flex-col items-center gap-1 text-center transition-colors cursor-pointer ${
            showNotes
              ? 'border-emerald-600 bg-emerald-50'
              : 'border-emerald-500/70 bg-white hover:bg-emerald-50'
          }`}
        >
          <StickyNote className="w-4 h-4 text-emerald-600" />
          <span className="text-[10px] font-bold text-gray-700 leading-tight">
            Notes
            <br />
            Key (N)
          </span>
        </button>

        <button
          type="button"
          disabled
          title="Vocabulary lookup is coming soon"
          className="w-full py-2.5 px-1 rounded-xl border border-gray-200 bg-gray-50 flex flex-col items-center gap-1 text-center opacity-55 cursor-not-allowed"
        >
          <BookA className="w-4 h-4 text-gray-400" />
          <span className="text-[10px] font-bold text-gray-500 leading-tight">
            Dictionary
            <br />
            Soon
          </span>
        </button>
      </aside>

      {showNotes && (
        <div className="absolute left-4 sm:left-24 bottom-4 z-30 w-80 bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-emerald-600 text-white px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider">
              Scratchpad Notes
            </span>
            <button
              type="button"
              onClick={onToggleNotes}
              className="text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            value={notesText}
            onChange={(e) => onNotesTextChange(e.target.value)}
            placeholder="Jot down keywords, paragraph summaries, or clues..."
            rows={6}
            className="w-full p-3.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none resize-none"
          />
        </div>
      )}
    </>
  );
}