'use client';

import Link from 'next/link';
import { CheckCircle2, Loader2, LogIn, UserPlus } from 'lucide-react';

interface SubmitConfirmModalProps {
  isOpen: boolean;
  nextPath: string;
  answeredCount: number;
  totalQuestions: number;
  isAuthenticated: boolean;
  submitting: boolean;
  submitError: string | null;
  onClose: () => void;
  onConfirmSubmit: () => void;
}

export default function SubmitConfirmModal({
  isOpen,
  nextPath,
  answeredCount,
  totalQuestions,
  isAuthenticated,
  submitting,
  submitError,
  onClose,
  onConfirmSubmit,
}: SubmitConfirmModalProps) {
  if (!isOpen) return null;

  const encodedNext = encodeURIComponent(nextPath);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-3xl p-6 space-y-5 shadow-2xl border border-gray-100">
        <div className="space-y-1">
          <h3 className="text-lg font-black text-gray-900">
            Submit Your Answers?
          </h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            You have answered{' '}
            <strong>
              {answeredCount} of {totalQuestions}
            </strong>{' '}
            questions.
          </p>
        </div>

        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
            {submitError}
          </div>
        )}

        {!isAuthenticated && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs space-y-1">
            <p className="font-bold">Sign in to grade &amp; view answer key</p>
            <p className="text-amber-800 leading-relaxed">
              Sign in or create a free account to calculate your score, unlock
              the answer key, and save progress. Your current answers stay
              saved on this device while you sign in.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Keep Practicing
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              disabled={submitting}
              onClick={onConfirmSubmit}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Grading...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Submit &amp; Grade
                </>
              )}
            </button>
          ) : (
            <>
              <Link
                href={`/register?next=${encodedNext}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-900 text-xs font-bold transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" /> Create Account
              </Link>
              <Link
                href={`/login?next=${encodedNext}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}