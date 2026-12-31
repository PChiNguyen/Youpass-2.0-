'use client';

import { ClipboardEvent, KeyboardEvent, useRef } from 'react';
import Image from 'next/image';
import { BarChart3, ImagePlus, PenTool, Trash2 } from 'lucide-react';
import { ReadingFontSize } from '@/features/practice/hooks/usePracticeTools';
import { WritingTaskType } from '@/types/submission';

interface WritingEditorPaneProps {
  taskType: WritingTaskType;
  promptText: string;
  essayText: string;
  imageDataUrl: string | null;
  imageName: string | null;
  imageError: string | null;
  fontSize: ReadingFontSize;
  onTaskTypeChange: (taskType: WritingTaskType) => void;
  onPromptChange: (value: string) => void;
  onEssayChange: (value: string) => void;
  onImageFile: (file: File) => void;
  onPasteImage: (e: ClipboardEvent<HTMLElement>) => void;
  onClearImage: () => void;
  onShortcutSubmit: () => void;
}

function getEditorTextClass(fontSize: ReadingFontSize): string {
  if (fontSize === 'sm') return 'text-sm leading-relaxed';
  if (fontSize === 'lg') return 'text-lg leading-loose';
  return 'text-[15px] leading-relaxed';
}

export default function WritingEditorPane({
  taskType,
  promptText,
  essayText,
  imageDataUrl,
  imageName,
  imageError,
  fontSize,
  onTaskTypeChange,
  onPromptChange,
  onEssayChange,
  onImageFile,
  onPasteImage,
  onClearImage,
  onShortcutSubmit,
}: WritingEditorPaneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleEssayKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onShortcutSubmit();
    }
  };

  return (
    <div className="space-y-5" onPaste={onPasteImage}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onTaskTypeChange('task1')}
          className={`text-left p-4 rounded-2xl border-2 transition-all flex items-center gap-3 cursor-pointer ${
            taskType === 'task1'
              ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-black text-gray-900">Task 1 Academic</p>
            <p className="text-xs font-medium text-gray-500">
              Min 150 words · 20 mins
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onTaskTypeChange('task2')}
          className={`text-left p-4 rounded-2xl border-2 transition-all flex items-center gap-3 cursor-pointer ${
            taskType === 'task2'
              ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <PenTool className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-black text-gray-900">Task 2 Essay</p>
            <p className="text-xs font-medium text-gray-500">
              Min 250 words · 40 mins
            </p>
          </div>
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-gray-900">Prompt</h2>
            <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">
              {taskType === 'task1' ? 'Task 1 Academic' : 'Task 2 Essay'}
            </p>
          </div>
        </div>

        <textarea
          aria-label="Writing prompt"
          rows={3}
          maxLength={3000}
          value={promptText}
          onChange={(e) => onPromptChange(e.target.value)}
          placeholder={
            taskType === 'task1'
              ? 'Paste or type your Task 1 question here...'
              : 'Paste or type your Task 2 essay question here...'
          }
          className="w-full bg-gray-50 border border-gray-200 focus:border-emerald-500 focus:bg-white rounded-2xl p-3.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none resize-y"
        />

        {taskType === 'task1' && (
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-gray-700">
                Chart / Diagram Image (Optional — paste with Ctrl+V or upload)
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".webp,.jpg,.jpeg,.png,image/webp,image/jpeg,image/png"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImageFile(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" /> Upload Image
              </button>
            </div>

            {imageError && (
              <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {imageError}
              </p>
            )}

            {imageDataUrl ? (
              <div className="relative bg-gray-50 border border-gray-200 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-gray-600">
                  <span className="font-semibold truncate">
                    {imageName ?? 'Attached chart'}
                  </span>
                  <button
                    type="button"
                    onClick={onClearImage}
                    className="inline-flex items-center gap-1 text-red-600 hover:underline font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
                <Image
                  src={imageDataUrl}
                  alt="Task 1 chart reference"
                  width={800}
                  height={480}
                  unoptimized
                  className="max-h-60 w-auto mx-auto rounded-xl object-contain"
                />
              </div>
            ) : (
              <div className="border border-dashed border-gray-300 rounded-2xl p-4 text-center text-xs text-gray-500 bg-gray-50/50">
                Press <strong>Ctrl+V</strong> anywhere here to paste a chart
                screenshot, or click <strong>Upload Image</strong> (.webp, .jpg,
                .png up to 4 MB).
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
              {taskType === 'task1' ? 'Task 1' : 'Task 2'}
            </span>
            <h2 className="text-base font-black text-gray-900">Your Essay</h2>
          </div>
          <span className="text-[11px] font-semibold text-gray-400">
            Shortcut: Ctrl + Enter to grade
          </span>
        </div>

        <textarea
          aria-label="Your essay response"
          rows={14}
          maxLength={12000}
          value={essayText}
          onChange={(e) => onEssayChange(e.target.value)}
          onKeyDown={handleEssayKeyDown}
          placeholder="Write or paste your IELTS essay here..."
          className={`w-full bg-gray-50 border border-gray-200 focus:border-emerald-500 focus:bg-white rounded-2xl p-4 text-gray-900 placeholder-gray-400 focus:outline-none resize-y ${getEditorTextClass(
            fontSize
          )}`}
        />
      </div>
    </div>
  );
}