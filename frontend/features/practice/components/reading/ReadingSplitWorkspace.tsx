'use client';

import { RefObject } from 'react';
import { GripVertical } from 'lucide-react';
import QuestionItem from '@/features/practice/components/shared/QuestionItem';
import { NormalizedSection } from '@/features/practice/utils/practice';
import { QuestionGroup, TestQuestion } from '@/types/test';

interface ReadingSplitWorkspaceProps {
  testTitle: string;
  testCategory: string | null;
  sectionCount: number;
  activeSection: NormalizedSection | undefined;
  allQuestions: TestQuestion[];
  answers: Record<string, string>;
  fontSize: 'sm' | 'base' | 'lg';
  leftPaneRef: RefObject<HTMLElement | null>;
  rightPaneRef: RefObject<HTMLElement | null>;
  onAnswerChange: (questionId: string, answer: string) => void;
}

function getPassageTextSizeClass(fontSize: 'sm' | 'base' | 'lg'): string {
  if (fontSize === 'sm') return 'text-sm leading-relaxed';
  if (fontSize === 'lg') return 'text-lg leading-loose';
  return 'text-[15px] leading-relaxed';
}

export default function ReadingSplitWorkspace({
  testTitle,
  testCategory,
  sectionCount,
  activeSection,
  allQuestions,
  answers,
  fontSize,
  leftPaneRef,
  rightPaneRef,
  onAnswerChange,
}: ReadingSplitWorkspaceProps) {
  const groups: QuestionGroup[] = activeSection?.questionGroups ?? [];
  const questionMap = new Map<string, TestQuestion>();
  for (const q of allQuestions) {
    questionMap.set(q.id, q);
  }

  const passageTextSizeClass = getPassageTextSizeClass(fontSize);

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 overflow-y-auto lg:overflow-hidden relative">
      <section
        ref={leftPaneRef}
        className="bg-white lg:h-full lg:overflow-y-auto px-6 sm:px-10 py-8 border-b lg:border-b-0 lg:border-r border-gray-200"
      >
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center space-y-2 pb-2">
            {(activeSection?.label || testCategory) && (
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider text-orange-600 bg-orange-50 px-3 py-1 rounded-full">
                {sectionCount > 1
                  ? activeSection?.label
                  : testCategory || activeSection?.label}
              </span>
            )}
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
              {activeSection?.title ?? testTitle}
            </h1>
          </div>

          <div className={`space-y-4 text-gray-800 ${passageTextSizeClass}`}>
            {activeSection?.paragraphs &&
            activeSection.paragraphs.length > 0 ? (
              activeSection.paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))
            ) : (
              <p className="text-gray-400 italic">
                No reading passage text was provided for this test.
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="hidden lg:flex pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-5 h-10 rounded-full bg-white border border-gray-300 shadow-sm items-center justify-center text-gray-400">
        <GripVertical className="w-3.5 h-3.5" />
      </div>

      <section
        ref={rightPaneRef}
        className="bg-white lg:h-full lg:overflow-y-auto px-6 sm:px-10 py-8"
      >
        <div className="max-w-2xl mx-auto space-y-10">
          {groups.map((group) => (
            <div key={group.id} className="space-y-4">
              <div className="space-y-2 pb-2 border-b border-gray-200">
                <h2 className="text-xl font-black text-gray-900">
                  {group.title}
                </h2>
                <p className="text-sm text-gray-600 whitespace-pre-line leading-relaxed">
                  {group.instructions}
                </p>
              </div>

              <div>
                {group.question_ids.map((qId) => {
                  const q = questionMap.get(qId);
                  if (!q) return null;

                  return (
                    <QuestionItem
                      key={q.id}
                      question={q}
                      value={answers[q.id] ?? ''}
                      onChange={onAnswerChange}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}