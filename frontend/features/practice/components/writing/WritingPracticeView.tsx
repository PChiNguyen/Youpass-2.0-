'use client';

import Link from 'next/link';
import { AlertCircle, Loader2, Sparkles } from 'lucide-react';
import PracticeHeader from '@/features/practice/components/shared/PracticeHeader';
import PracticeToolsSidebar from '@/features/practice/components/shared/PracticeToolsSidebar';
import SubmitConfirmModal from '@/features/practice/components/shared/SubmitConfirmModal';
import WritingEditorPane from '@/features/practice/components/writing/WritingEditorPane';
import WritingFeedbackView from '@/features/practice/components/writing/WritingFeedbackView';
import WritingSidebarPanel from '@/features/practice/components/writing/WritingSidebarPanel';
import { useWritingPractice } from '@/features/practice/hooks/useWritingPractice';
import { useWritingSubmission } from '@/features/practice/hooks/useWritingSubmission';

interface WritingPracticeViewProps {
  testId: string;
  initialSubmissionId?: string | null;
}

export default function WritingPracticeView({
  testId,
  initialSubmissionId,
}: WritingPracticeViewProps) {
  const practice = useWritingPractice(testId, initialSubmissionId);
  const submission = useWritingSubmission(testId);

  const activeResult =
    submission.submissionResult ?? practice.loadedSubmission;

  if (practice.loading) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-9 h-9 text-emerald-600 animate-spin" />
        <p className="text-sm font-semibold text-gray-500">
          Loading IELTS Writing workspace...
        </p>
      </div>
    );
  }

  if (practice.error || !practice.test) {
    return (
      <div className="h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-red-100 rounded-3xl p-8 text-center space-y-4 shadow-sm">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <h2 className="text-lg font-black text-gray-900">
            Unable to Open Writing Task
          </h2>
          <p className="text-xs text-gray-500">
            {practice.error ?? 'Writing task is unavailable.'}
          </p>
          <Link
            href="/skills/writing"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl"
          >
            Back to Writing Hub
          </Link>
        </div>
      </div>
    );
  }

  if (activeResult) {
    return (
      <WritingFeedbackView
        test={practice.test}
        submission={activeResult}
        elapsedSeconds={practice.elapsedSeconds}
        onRetake={() => {
          submission.resetSubmission();
          practice.resetPractice();
        }}
      />
    );
  }

  const promptReady = practice.promptText.trim().length >= 10;
  const essayReady = practice.wordCount >= 15;
  const activeTest = practice.test;

  const triggerSubmit = () => {
    if (!promptReady || !essayReady) return;
    void submission.handleGradeSubmit({
      test_id: activeTest.id,
      task_type: practice.taskType,
      prompt: practice.promptText.trim(),
      essay: practice.essayText.trim(),
      target_band: practice.targetBand,
      image_base64:
        practice.taskType === 'task1' ? practice.imageDataUrl : null,
    });
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">
      <PracticeHeader
        title={activeTest.title}
        skillType="writing"
        displaySeconds={practice.displaySeconds}
        isCountdown
        isTimeUp={practice.isTimeUp}
        fontSize={practice.fontSize}
        onCycleFontSize={practice.cycleFontSize}
        showNotes={practice.showNotes}
        onToggleNotes={practice.toggleNotes}
      />

      <div className="flex-1 flex overflow-hidden relative">
        <PracticeToolsSidebar
          showNotes={practice.showNotes}
          notesText={practice.notesText}
          onToggleNotes={practice.toggleNotes}
          onNotesTextChange={practice.setNotesText}
        />

        <main className="flex-1 min-h-0 overflow-y-auto bg-gray-50 px-4 sm:px-8 py-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              <WritingEditorPane
                taskType={practice.taskType}
                promptText={practice.promptText}
                essayText={practice.essayText}
                imageDataUrl={practice.imageDataUrl}
                imageName={practice.imageName}
                imageError={practice.imageError}
                fontSize={practice.fontSize}
                onTaskTypeChange={practice.handleTaskTypeChange}
                onPromptChange={practice.setPromptText}
                onEssayChange={practice.setEssayText}
                onImageFile={practice.handleImageFile}
                onPasteImage={practice.handlePasteImage}
                onClearImage={practice.clearImage}
                onShortcutSubmit={triggerSubmit}
              />
            </div>

            <div className="lg:col-span-4 lg:sticky lg:top-0">
              <WritingSidebarPanel
                taskType={practice.taskType}
                wordCount={practice.wordCount}
                paragraphCount={practice.paragraphCount}
                minWords={practice.minWords}
                targetBand={practice.targetBand}
                promptReady={promptReady}
                essayReady={essayReady}
                hasImage={Boolean(practice.imageDataUrl)}
                isGrading={submission.isGrading}
                gradingStatusLabel={
                  submission.submitting
                    ? 'Submitting essay...'
                    : 'AI is grading...'
                }
                submitError={submission.submitError}
                onTargetBandChange={practice.setTargetBand}
                onSubmitClick={triggerSubmit}
              />
            </div>
          </div>
        </main>
      </div>

      {submission.polling && (
        <div className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 max-w-sm w-full text-center shadow-2xl space-y-3 border border-gray-100">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <h3 className="text-base font-black text-gray-900">
              AI Examiner is Grading...
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Evaluating Task {practice.taskType === 'task1' ? '1' : '2'} across
              all 4 IELTS band criteria. This usually takes 5–15 seconds.
            </p>
            <Loader2 className="w-5 h-5 text-emerald-600 animate-spin mx-auto" />
          </div>
        </div>
      )}

      <SubmitConfirmModal
        isOpen={submission.isAuthModalOpen}
        nextPath={`/practice/writing/${activeTest.id}`}
        answeredCount={essayReady ? 1 : 0}
        totalQuestions={1}
        isAuthenticated={submission.isAuthenticated}
        submitting={submission.submitting}
        submitError={submission.submitError}
        onClose={() => submission.setIsAuthModalOpen(false)}
        onConfirmSubmit={triggerSubmit}
      />
    </div>
  );
}