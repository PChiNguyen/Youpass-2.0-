'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { AlertCircle, Loader2 } from 'lucide-react';
import PracticeFooter from '@/features/practice/components/shared/PracticeFooter';
import PracticeHeader from '@/features/practice/components/shared/PracticeHeader';
import PracticeToolsSidebar from '@/features/practice/components/shared/PracticeToolsSidebar';
import SubmissionResultView from '@/features/practice/components/shared/SubmissionResultView';
import SubmitConfirmModal from '@/features/practice/components/shared/SubmitConfirmModal';
import { ReadingFontSize } from '@/features/practice/hooks/usePracticeTools';
import { NormalizedSection } from '@/features/practice/utils/practice';
import { getSkillConfig } from '@/lib/skills/config';
import { SubmissionDetailItem } from '@/types/submission';
import { SkillType, TestItem, TestQuestion } from '@/types/test';

interface PracticeShellProps {
  skillType: SkillType;
  test: TestItem | null;
  sections: NormalizedSection[];
  activeSectionIndex: number;
  onSelectSection: (index: number) => void;
  loading: boolean;
  error: string | null;
  answers: Record<string, string>;
  elapsedSeconds: number;
  displaySeconds: number;
  hasCountdown: boolean;
  isTimeUp: boolean;
  fontSize: ReadingFontSize;
  showFontToggle?: boolean;
  headerCenter?: ReactNode;
  onCycleFontSize: () => void;
  showNotes: boolean;
  notesText: string;
  onToggleNotes: () => void;
  onNotesTextChange: (value: string) => void;
  isAuthenticated: boolean;
  isConfirmModalOpen: boolean;
  onCloseConfirmModal: () => void;
  submitting: boolean;
  submitError: string | null;
  submissionResult: SubmissionDetailItem | null;
  onOpenConfirmModal: () => void;
  onConfirmSubmit: () => void;
  onRetake: () => void;
  onJumpToQuestion: (questionId: string) => void;
  children: ReactNode;
}

export default function PracticeShell({
  skillType,
  test,
  sections,
  activeSectionIndex,
  onSelectSection,
  loading,
  error,
  answers,
  elapsedSeconds,
  displaySeconds,
  hasCountdown,
  isTimeUp,
  fontSize,
  showFontToggle = true,
  headerCenter,
  onCycleFontSize,
  showNotes,
  notesText,
  onToggleNotes,
  onNotesTextChange,
  isAuthenticated,
  isConfirmModalOpen,
  onCloseConfirmModal,
  submitting,
  submitError,
  submissionResult,
  onOpenConfirmModal,
  onConfirmSubmit,
  onRetake,
  onJumpToQuestion,
  children,
}: PracticeShellProps) {
  const skillConfig = getSkillConfig(skillType);

  if (loading) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-9 h-9 text-emerald-600 animate-spin" />
        <p className="text-sm font-semibold text-gray-500">
          Loading IELTS {skillConfig.label} test...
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
            href={skillConfig.hubHref}
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl transition-colors"
          >
            Back to {skillConfig.label} Hub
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
        onRetake={onRetake}
      />
    );
  }

  const questions: TestQuestion[] = test.content?.questions ?? [];
  const answeredCount = questions.filter(
    (q) => (answers[q.id] ?? '').trim().length > 0
  ).length;

  return (
    <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">
      <PracticeHeader
        title={test.title}
        skillType={test.skill_type}
        displaySeconds={displaySeconds}
        isCountdown={hasCountdown}
        isTimeUp={isTimeUp}
        fontSize={fontSize}
        showFontToggle={showFontToggle}
        headerCenter={headerCenter}
        onCycleFontSize={onCycleFontSize}
        showNotes={showNotes}
        onToggleNotes={onToggleNotes}
      />

      {sections.length > 1 && (
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
          {sections.map((section, idx) => {
            const isActive = idx === activeSectionIndex;
            const sectionAnswered = section.questions.filter(
              (q) => (answers[q.id] ?? '').trim().length > 0
            ).length;

            return (
              <button
                key={section.id}
                type="button"
                onClick={() => onSelectSection(idx)}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <span>{section.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-gray-500'
                  }`}
                >
                  {sectionAnswered}/{section.questions.length}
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
          onToggleNotes={onToggleNotes}
          onNotesTextChange={onNotesTextChange}
        />
        {children}
      </div>

      <PracticeFooter
        sections={sections}
        activeSectionIndex={activeSectionIndex}
        unitLabel={skillConfig.unitLabel}
        onSelectSection={onSelectSection}
        allQuestions={questions}
        answers={answers}
        onJumpToQuestion={onJumpToQuestion}
        onFinishClick={onOpenConfirmModal}
      />

      <SubmitConfirmModal
        isOpen={isConfirmModalOpen}
        nextPath={`/practice/${test.skill_type}/${test.id}`}
        answeredCount={answeredCount}
        totalQuestions={questions.length}
        isAuthenticated={isAuthenticated}
        submitting={submitting}
        submitError={submitError}
        onClose={onCloseConfirmModal}
        onConfirmSubmit={onConfirmSubmit}
      />
    </div>
  );
}