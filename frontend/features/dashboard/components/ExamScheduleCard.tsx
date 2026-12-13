'use client';

import { useState } from 'react';
import { Calendar, Check, Clock, Loader2, Pencil, X } from 'lucide-react';
import {
  formatExamDate,
  getDaysRemaining,
} from '@/features/dashboard/utils/dashboard';
import { UserProfile } from '@/types/user';

interface ExamScheduleCardProps {
  profile: UserProfile | null;
  saving: boolean;
  saveError: string | null;
  onSave: (examDate: string) => Promise<boolean>;
}

function renderCountdownText(daysRemaining: number | null): string {
  if (daysRemaining === null) return '--';
  if (daysRemaining === 0) return 'Today!';
  if (daysRemaining < 0) return 'Exam passed';
  return `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'}`;
}

export default function ExamScheduleCard({
  profile,
  saving,
  saveError,
  onSave,
}: ExamScheduleCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftDate, setDraftDate] = useState(profile?.exam_date ?? '');

  const daysRemaining = getDaysRemaining(profile?.exam_date ?? null);

  const handleOpenEdit = () => {
    setDraftDate(profile?.exam_date ?? '');
    setIsEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!draftDate) return;
    const ok = await onSave(draftDate);
    if (ok) {
      setIsEditing(false);
    }
  };

  return (
    <section className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Calendar className="w-4 h-4" />
          </div>
          <h2 className="text-base font-black text-gray-900">Exam Schedule</h2>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={handleOpenEdit}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-blue-600 bg-gray-50 hover:bg-blue-50 px-3 py-1.5 rounded-xl border border-gray-200/70 transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          {saveError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
              {saveError}
            </div>
          )}

          <label className="block bg-gray-50 border border-gray-200/80 rounded-2xl p-4 space-y-2">
            <span className="block text-xs font-bold text-gray-600">
              Target Exam Date
            </span>
            <input
              type="date"
              required
              aria-label="Target Exam Date"
              value={draftDate}
              onChange={(e) => setDraftDate(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2 text-sm font-bold text-gray-900 focus:outline-none focus:border-blue-500"
            />
          </label>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !draftDate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" /> Save Date
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-gray-50/70 border border-gray-200/70 rounded-2xl p-4 flex flex-col justify-between gap-2">
            <span className="text-xs font-semibold text-gray-500">
              Exam Date
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-black text-gray-900">
                {formatExamDate(profile?.exam_date ?? null)}
              </span>
              <button
                type="button"
                onClick={handleOpenEdit}
                aria-label="Edit exam date"
                className="text-gray-400 hover:text-blue-600 p-1 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="bg-gray-50/70 border border-gray-200/70 rounded-2xl p-4 flex flex-col justify-between gap-2">
            <span className="text-xs font-semibold text-gray-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-600" /> Days Remaining
            </span>
            <span
              className={`text-lg font-black ${
                daysRemaining !== null && daysRemaining <= 14 && daysRemaining >= 0
                  ? 'text-orange-600'
                  : 'text-gray-900'
              }`}
            >
              {renderCountdownText(daysRemaining)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}