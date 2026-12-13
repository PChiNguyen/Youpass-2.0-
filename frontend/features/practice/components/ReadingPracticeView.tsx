'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { Loader2, AlertCircle } from 'lucide-react';
import { TestQuestion } from '@/types/test';
import { useReadingPractice } from '@/features/practice/hooks/useReadingPractice';
import PracticeHeader from '@/features/practice/components/PracticeHeader';
import PracticeToolsSidebar from '@/features/practice/components/PracticeToolsSidebar';
import ReadingSplitWorkspace from '@/features/practice/components/ReadingSplitWorkspace';
import PracticeFooter from '@/features/practice/components/PracticeFooter';
import SubmitConfirmModal from '@/features/practice/components/SubmitConfirmModal';
import SubmissionResultView from '@/features/practice/components/SubmissionResultView';

interface ReadingPracticeViewProps {
  testId: string;
}

export default function ReadingPracticeView({ testId }: ReadingPracticeViewProps) {
  const leftPaneRef = useRef<HTMLElement>(null);
  const rightPaneRef = useRef<HTMLElement>(null);

  const {
    isAuthenticated,
    test,
    passages,
    activePassageIndex,
    setActivePassageIndex,
    loading,
    error,
    answers,
    elapsedSeconds,
    displaySeconds,
    hasCountdown,
    isTimeUp,
    fontSize,
    showNotes,
    notesText,
    setNotesText,
    isConfirmModalOpen,
    setIsConfirmModalOpen,
    submitting,
    submitError,
    submissionResult,
    isGuestResult,
    handleAnswerChange,
    jumpToQuestion,
    cycleFontSize,
    toggleNotes,
    openConfirmModal,
    handleConfirmSubmit,
    handleGuestCheck,
    handleRetake,
  } = useReadingPractice(testId);

  const handleSelectPassage = (index: number) => {
    setActivePassageIndex(index);
    leftPaneRef.current?.scrollTo({ top: 0 });
    rightPaneRef.current?.scrollTo({ top: 0 });
  };

  if (loading) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-9 h-9 text-emerald-600 animate-spin" />
        <p className="text-sm font-semibold text-gray-500">
          Loading IELTS Reading test...
        </p>
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-red-100 rounded-3xl p-8 text-center space-y-4 shadow-sm">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <h2 className="text-lg font-black text-gray-900">
            Unable to Open Test
          </h2>
          <p className="text-xs text-gray-500">
            {error ?? 'Test data is unavailable.'}
          </p>
          <Link
            href="/skills/reading"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl transition-colors"
          >
            Back to Reading Hub
          </Link>
        </div>
      </div>
    );
  }

  if (submissionResult) {
    return (
      <SubmissionResultView
        test={test}
        submission={submissionResult}
        elapsedSeconds={elapsedSeconds}
        isGuestResult={isGuestResult}
        onRetake={handleRetake}
      />
    );
  }

  const questions: TestQuestion[] = test.content?.questions ?? [];
  const activePassage = passages[activePassageIndex] ?? passages[0];
  const answeredCount = questions.filter(
    (q) => (answers[q.id] ?? '').trim().length > 0
  ).length;

  return (
    <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">
      <PracticeHeader
        title={test.title}
        displaySeconds={displaySeconds}
        isCountdown={hasCountdown}
        isTimeUp={isTimeUp}
        fontSize={fontSize}
        onCycleFontSize={cycleFontSize}
        showNotes={showNotes}
        onToggleNotes={toggleNotes}
      />

      {passages.length > 1 && (
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
          {passages.map((p, idx) => {
            const isActive = idx === activePassageIndex;
            const pAnswered = p.questions.filter(
              (q) => (answers[q.id] ?? '').trim().length > 0
            ).length;

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPassage(idx)}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <span>{p.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-gray-500'
                  }`}
                >
                  {pAnswered}/{p.questions.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1 flex overflow-hidden relative">
        <PracticeToolsSidebar
          showNotes={showNotes}
          notesText={notesText}
          onToggleNotes={toggleNotes}
          onNotesTextChange={setNotesText}
        />

        <ReadingSplitWorkspace
          testTitle={test.title}
          testCategory={test.category}
          passageCount={passages.length}
          activePassage={activePassage}
          allQuestions={questions}
          answers={answers}
          fontSize={fontSize}
          leftPaneRef={leftPaneRef}
          rightPaneRef={rightPaneRef}
          onAnswerChange={handleAnswerChange}
        />
      </div>

      <PracticeFooter
        passages={passages}
        activePassageIndex={activePassageIndex}
        onSelectPassage={handleSelectPassage}
        allQuestions={questions}
        answers={answers}
        onJumpToQuestion={jumpToQuestion}
        onFinishClick={openConfirmModal}
      />

      <SubmitConfirmModal
        isOpen={isConfirmModalOpen}
        answeredCount={answeredCount}
        totalQuestions={questions.length}
        isAuthenticated={isAuthenticated}
        submitting={submitting}
        submitError={submitError}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirmSubmit={handleConfirmSubmit}
        onGuestCheck={handleGuestCheck}
      />
    </div>
  );
}