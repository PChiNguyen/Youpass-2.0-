'use client';

import {
  MultiSelectInput,
  SingleChoiceInput,
} from '@/features/practice/components/shared/QuestionChoiceInputs';
import {
  InlineGapInput,
  MatchingSelectInput,
} from '@/features/practice/components/shared/QuestionTextInputs';
import { TestQuestion } from '@/types/test';

interface QuestionItemProps {
  question: TestQuestion;
  value: string;
  onChange: (questionId: string, answer: string) => void;
}

export default function QuestionItem({
  question,
  value,
  onChange,
}: QuestionItemProps) {
  const isAnswered = value.trim().length > 0;

  const renderControl = () => {
    switch (question.type) {
      case 'true_false_not_given':
      case 'yes_no_not_given':
      case 'multiple_choice':
        return (
          <SingleChoiceInput
            question={question}
            value={value}
            onChange={onChange}
          />
        );

      case 'multiple_choice_many':
        return (
          <MultiSelectInput
            question={question}
            value={value}
            onChange={onChange}
          />
        );

      case 'gap_filling':
      case 'sentence_completion':
      case 'summary_completion':
        return (
          <InlineGapInput
            question={question}
            value={value}
            onChange={onChange}
          />
        );

      case 'matching_information':
      case 'matching_headings':
      case 'matching_features':
        return (
          <MatchingSelectInput
            question={question}
            value={value}
            onChange={onChange}
          />
        );

      default:
        return Array.isArray(question.options) &&
          question.options.length > 0 ? (
          <SingleChoiceInput
            question={question}
            value={value}
            onChange={onChange}
          />
        ) : (
          <InlineGapInput
            question={question}
            value={value}
            onChange={onChange}
          />
        );
    }
  };

  return (
    <div
      id={`question-${question.id}`}
      className="py-4 border-b border-gray-100 last:border-b-0 scroll-mt-6"
    >
      <div className="flex items-start gap-3">
        <span
          className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
            isAnswered
              ? 'bg-emerald-500 text-white'
              : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {question.number}
        </span>

        <div className="flex-1 min-w-0">{renderControl()}</div>
      </div>
    </div>
  );
}