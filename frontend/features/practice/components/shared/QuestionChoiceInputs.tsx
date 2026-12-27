'use client';

import { Check } from 'lucide-react';
import { TestQuestion } from '@/types/test';

export interface QuestionInputProps {
  question: TestQuestion;
  value: string;
  onChange: (questionId: string, answer: string) => void;
}

export function extractOptionKey(option: string): string {
  const match = option.match(/^([A-Za-z0-9]+)\.\s/);
  return match ? match[1] : option;
}

export function SingleChoiceInput({
  question,
  value,
  onChange,
}: QuestionInputProps) {
  const options = question.options ?? [];

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-gray-800 leading-relaxed">
        {question.prompt}
      </p>
      <div className="space-y-2">
        {options.map((option) => {
          const optionValue =
            question.type === 'multiple_choice'
              ? extractOptionKey(option)
              : option;
          const isSelected = value === optionValue;

          return (
            <label
              key={option}
              onClick={() => onChange(question.id, optionValue)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm cursor-pointer transition-all select-none ${
                isSelected
                  ? 'bg-emerald-50/70 border-emerald-500 text-emerald-950 font-semibold'
                  : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/60 text-gray-700'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  isSelected ? 'border-emerald-600' : 'border-gray-400'
                }`}
              >
                {isSelected && (
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                )}
              </span>
              <span>{option}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export function MultiSelectInput({
  question,
  value,
  onChange,
}: QuestionInputProps) {
  const options = question.options ?? [];
  const selectedSet = new Set(
    value
      ? value
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : []
  );

  const toggleOption = (optionKey: string) => {
    const next = new Set(selectedSet);
    if (next.has(optionKey)) {
      next.delete(optionKey);
    } else {
      next.add(optionKey);
    }
    const serialized = Array.from(next).sort().join(',');
    onChange(question.id, serialized);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-gray-800 leading-relaxed">
        {question.prompt}
      </p>
      <div className="space-y-2">
        {options.map((option) => {
          const optionKey = extractOptionKey(option);
          const isChecked = selectedSet.has(optionKey);

          return (
            <button
              key={option}
              type="button"
              onClick={() => toggleOption(optionKey)}
              className={`w-full text-left flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm cursor-pointer transition-all ${
                isChecked
                  ? 'bg-emerald-50/70 border-emerald-500 text-emerald-950 font-semibold'
                  : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/60 text-gray-700'
              }`}
            >
              <span
                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  isChecked
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-gray-400 bg-white'
                }`}
              >
                {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}