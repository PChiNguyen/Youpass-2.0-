'use client';

import { useRef } from 'react';
import AudioPlayerBar from '@/features/practice/components/listening/AudioPlayerBar';
import PracticeShell from '@/features/practice/components/shared/PracticeShell';
import QuestionItem from '@/features/practice/components/shared/QuestionItem';
import { useTestPractice } from '@/features/practice/hooks/useTestPractice';
import { QuestionGroup, TestQuestion } from '@/types/test';

interface ListeningPracticeViewProps {
  testId: string;
}

function getRangeSummary(questions: TestQuestion[]): string {
  if (questions.length === 0) return 'Listen and answer the questions below';
  const first = questions[0]?.number ?? 1;
  const last = questions[questions.length - 1]?.number ?? questions.length;
  return first === last
    ? `Listen and answer question ${first}`
    : `Listen and answer questions ${first}–${last}`;
}

export default function ListeningPracticeView({
  testId,
}: ListeningPracticeViewProps) {
  const workspaceRef = useRef<HTMLElement>(null);
  const practice = useTestPractice(testId, 'listening');

  const handleSelectSection = (index: number) => {
    practice.setActiveSectionIndex(index);
    workspaceRef.current?.scrollTo({ top: 0 });
  };

  const activeSection =
    practice.sections[practice.activeSectionIndex] ?? practice.sections[0];
  const groups: QuestionGroup[] = activeSection?.questionGroups ?? [];
  const allQuestions: TestQuestion[] = practice.test?.content?.questions ?? [];
  const questionMap = new Map<string, TestQuestion>();
  for (const q of allQuestions) {
    questionMap.set(q.id, q);
  }

  return (
    <PracticeShell
      skillType="listening"
      test={practice.test}
      sections={practice.sections}
      activeSectionIndex={practice.activeSectionIndex}
      onSelectSection={handleSelectSection}
      loading={practice.loading}
      error={practice.error}
      answers={practice.answers}
      elapsedSeconds={practice.elapsedSeconds}
      displaySeconds={practice.displaySeconds}
      hasCountdown={practice.hasCountdown}
      isTimeUp={practice.isTimeUp}
      fontSize={practice.fontSize}
      showFontToggle={false}
      headerCenter={
        <AudioPlayerBar
          key={practice.test?.content?.audio_url ?? 'no-audio'}
          audioUrl={practice.test?.content?.audio_url}
        />
      }
      onCycleFontSize={practice.cycleFontSize}
      showNotes={practice.showNotes}
      notesText={practice.notesText}
      onToggleNotes={practice.toggleNotes}
      onNotesTextChange={practice.setNotesText}
      isAuthenticated={practice.isAuthenticated}
      isConfirmModalOpen={practice.isConfirmModalOpen}
      onCloseConfirmModal={() => practice.setIsConfirmModalOpen(false)}
      submitting={practice.submitting}
      submitError={practice.submitError}
      submissionResult={practice.submissionResult}
      onOpenConfirmModal={practice.openConfirmModal}
      onConfirmSubmit={practice.handleConfirmSubmit}
      onRetake={practice.handleRetake}
      onJumpToQuestion={practice.jumpToQuestion}
    >
      <section
        ref={workspaceRef}
        className="flex-1 min-h-0 overflow-y-auto bg-gray-50 px-4 sm:px-8 py-6"
      >
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-gray-200/70 border border-gray-200 rounded-2xl px-5 py-4 space-y-0.5">
            <h1 className="text-base sm:text-lg font-black text-gray-900">
              {activeSection?.label ?? 'Part 1'}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-gray-700">
              {getRangeSummary(activeSection?.questions ?? [])}
            </p>
          </div>

          <div className="bg-white border border-gray-200/80 rounded-3xl px-6 sm:px-10 py-8 shadow-sm space-y-10">
            {activeSection?.title && (
              <div className="text-center border-b border-gray-100 pb-4">
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  {activeSection.title}
                </h2>
              </div>
            )}

            {groups.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-6">
                No questions were found for this listening part.
              </p>
            ) : (
              groups.map((group) => (
                <div key={group.id} className="space-y-4">
                  <div className="space-y-1.5 pb-2 border-b border-gray-200">
                    <h3 className="text-lg font-black text-gray-900">
                      {group.title}
                    </h3>
                    {group.instructions && (
                      <p className="text-sm text-gray-600 whitespace-pre-line leading-relaxed">
                        {group.instructions}
                      </p>
                    )}
                  </div>

                  <div>
                    {group.question_ids.map((qId) => {
                      const q = questionMap.get(qId);
                      if (!q) return null;

                      return (
                        <QuestionItem
                          key={q.id}
                          question={q}
                          value={practice.answers[q.id] ?? ''}
                          onChange={practice.handleAnswerChange}
                        />
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </PracticeShell>
  );
}