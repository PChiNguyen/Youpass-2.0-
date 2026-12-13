'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Loader2,
  LogIn,
  RefreshCw,
} from 'lucide-react';
import { useDashboard } from '@/features/dashboard/hooks/useDashboard';
import ErrorTrackerCard from '@/features/dashboard/components/ErrorTrackerCard';
import ExamScheduleCard from '@/features/dashboard/components/ExamScheduleCard';
import PracticeHistoryCard from '@/features/dashboard/components/PracticeHistoryCard';
import TargetGoalsCard from '@/features/dashboard/components/TargetGoalsCard';

export default function DashboardView() {
  const {
    isAuthenticated,
    loading,
    profile,
    dashboard,
    error,
    saveError,
    savingGoals,
    savingSchedule,
    saveGoals,
    saveExamDate,
    reload,
  } = useDashboard();

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-sm font-semibold text-gray-500">
          Loading your IELTS Dashboard...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20">
        <div className="bg-white border border-gray-100 rounded-3xl p-8 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-gray-900">
            Sign In to View Your Dashboard
          </h1>
          <p className="text-xs text-gray-500 leading-relaxed">
            Track your target band scores, exam countdown, practice history, and
            Reading &amp; Listening mistakes in one place.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-sm transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In
            </Link>
            <Link
              href="/skills/reading"
              className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold px-5 py-2.5 rounded-xl transition-colors"
            >
              Browse Reading Tests
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20">
        <div className="bg-white border border-red-100 rounded-3xl p-8 text-center shadow-sm space-y-4">
          <AlertCircle className="w-9 h-9 text-red-500 mx-auto" />
          <h2 className="text-lg font-black text-gray-900">
            Could Not Load Dashboard
          </h2>
          <p className="text-xs text-gray-500">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Try Again
          </button>
        </div>
      </div>
    );
  }

  const displayName = profile?.full_name || profile?.email || 'Student';

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">
            YouPass Companion — {displayName}
          </h1>
          <p className="text-xs text-gray-500 font-medium">
            Manage your IELTS target band, exam countdown, and error log
          </p>
        </div>

        <Link
          href="/skills/reading"
          className="self-start sm:self-auto inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-sm transition-colors"
        >
          <BookOpen className="w-4 h-4" /> Practice Reading{' '}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <TargetGoalsCard
            profile={profile}
            saving={savingGoals}
            saveError={saveError}
            onSave={saveGoals}
          />
        </div>
        <div className="lg:col-span-5">
          <ExamScheduleCard
            profile={profile}
            saving={savingSchedule}
            saveError={saveError}
            onSave={saveExamDate}
          />
        </div>
      </div>

      <ErrorTrackerCard
        errorSummary={dashboard.error_summary}
        errors={dashboard.errors}
      />

      <PracticeHistoryCard history={dashboard.history} />
    </div>
  );
}