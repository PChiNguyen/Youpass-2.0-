'use client';

import {
  extractOptionKey,
  QuestionInputProps,
} from '@/features/practice/components/shared/QuestionChoiceInputs';

export function InlineGapInput({
  question,
  value,
  onChange,
}: QuestionInputProps) {
  const hasBlankPlaceholder = question.prompt.includes('_____');

  if (!hasBlankPlaceholder) {
    return (
      <div className="space-y-2.5">
        <p className="text-sm font-medium text-gray-800 leading-relaxed">
          {question.prompt}
        </p>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(question.id, e.target.value)}
          placeholder="Type your answer..."
          className="w-full max-w-xs bg-white border border-gray-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-2 text-sm font-semibold text-gray-900 placeholder-gray-400 focus:outline-none transition-all"
        />
      </div>
    );
  }

  const parts = question.prompt.split('_____');

  return (
    <p className="text-sm font-medium text-gray-800 leading-loose">
      {parts.map((segment, index) => (
        <span key={index}>
          {segment}
          {index < parts.length - 1 && (
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(question.id, e.target.value)}
              placeholder={`(${question.number})`}
              aria-label={`Answer for question ${question.number}`}
              className="inline-block mx-1.5 w-32 sm:w-36 px-2.5 py-0.5 text-center bg-emerald-50/40 border-b-2 border-emerald-500 focus:border-emerald-700 focus:bg-white rounded-t-md text-sm font-bold text-gray-900 placeholder-gray-400 focus:outline-none transition-colors"
            />
          )}
        </span>
      ))}
    </p>
  );
}

export function MatchingSelectInput({
  question,
  value,
  onChange,
}: QuestionInputProps) {
  const options = question.options ?? [];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <p className="text-sm font-medium text-gray-800 leading-relaxed flex-1">
        {question.prompt}
      </p>

      <select
        value={value}
        onChange={(e) => onChange(question.id, e.target.value)}
        className="w-full sm:w-44 bg-white border border-gray-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3 py-2 text-sm font-bold text-gray-900 focus:outline-none cursor-pointer shrink-0"
      >
        <option value="">Select...</option>
        {options.map((option) => {
          const optionKey = extractOptionKey(option);
          return (
            <option key={option} value={optionKey}>
              {option}
            </option>
          );
        })}
      </select>
    </div>
  );
}