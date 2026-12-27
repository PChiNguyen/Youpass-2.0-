'use client';

import { useRef } from 'react';
import ReadingSplitWorkspace from '@/features/practice/components/reading/ReadingSplitWorkspace';
import PracticeShell from '@/features/practice/components/shared/PracticeShell';
import { useTestPractice } from '@/features/practice/hooks/useTestPractice';

interface ReadingPracticeViewProps {
  testId: string;
}

export default function ReadingPracticeView({
  testId,
}: ReadingPracticeViewProps) {
  const leftPaneRef = useRef<HTMLElement>(null);
  const rightPaneRef = useRef<HTMLElement>(null);
  const practice = useTestPractice(testId, 'reading');

  const handleSelectSection = (index: number) => {
    practice.setActiveSectionIndex(index);
    leftPaneRef.current?.scrollTo({ top: 0 });
    rightPaneRef.current?.scrollTo({ top: 0 });
  };

  const activeSection =
    practice.sections[practice.activeSectionIndex] ?? practice.sections[0];

  return (
    <PracticeShell
      skillType="reading"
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
      <ReadingSplitWorkspace
        testTitle={practice.test?.title ?? ''}
        testCategory={practice.test?.category ?? null}
        sectionCount={practice.sections.length}
        activeSection={activeSection}
        allQuestions={practice.test?.content?.questions ?? []}
        answers={practice.answers}
        fontSize={practice.fontSize}
        leftPaneRef={leftPaneRef}
        rightPaneRef={rightPaneRef}
        onAnswerChange={practice.handleAnswerChange}
      />
    </PracticeShell>
  );
}