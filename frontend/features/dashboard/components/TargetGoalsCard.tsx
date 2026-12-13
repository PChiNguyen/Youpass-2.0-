'use client';

import { useState } from 'react';
import { Check, Loader2, Pencil, Target, X } from 'lucide-react';
import {
  formatBandScore,
  IELTS_BAND_OPTIONS,
} from '@/features/dashboard/utils/dashboard';
import { UserGoalsUpdate, UserProfile } from '@/types/user';

interface TargetGoalsCardProps {
  profile: UserProfile | null;
  saving: boolean;
  saveError: string | null;
  onSave: (goals: UserGoalsUpdate) => Promise<boolean>;
}

const SKILL_FIELDS = [
  { key: 'target_reading', label: 'Reading' },
  { key: 'target_listening', label: 'Listening' },
  { key: 'target_writing', label: 'Writing' },
  { key: 'target_speaking', label: 'Speaking' },
] as const;

function buildInitialGoals(profile: UserProfile | null): UserGoalsUpdate {
  return {
    target_overall: profile?.target_overall ?? 7.0,
    target_reading: profile?.target_reading ?? 7.0,
    target_listening: profile?.target_listening ?? 7.0,
    target_writing: profile?.target_writing ?? 6.5,
    target_speaking: profile?.target_speaking ?? 6.5,
  };
}

export default function TargetGoalsCard({
  profile,
  saving,
  saveError,
  onSave,
}: TargetGoalsCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftGoals, setDraftGoals] = useState<UserGoalsUpdate>(() =>
    buildInitialGoals(profile)
  );

  const handleOpenEdit = () => {
    setDraftGoals(buildInitialGoals(profile));
    setIsEditing(true);
  };

  const handleFieldChange = (field: keyof UserGoalsUpdate, value: string) => {
    setDraftGoals((prev) => ({
      ...prev,
      [field]: Number(value),
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const ok = await onSave(draftGoals);
    if (ok) {
      setIsEditing(false);
    }
  };

  return (
    <section className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <Target className="w-4 h-4" />
          </div>
          <h2 className="text-base font-black text-gray-900">
            Your Target Scores
          </h2>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={handleOpenEdit}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-orange-600 bg-gray-50 hover:bg-orange-50 px-3 py-1.5 rounded-xl border border-gray-200/70 transition-colors cursor-pointer"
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

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <label className="bg-orange-50/70 border border-orange-200 rounded-2xl p-3 space-y-1.5 block">
              <span className="block text-[11px] font-bold text-orange-700">
                Overall
              </span>
              <select
                aria-label="Target Overall Band"
                value={draftGoals.target_overall}
                onChange={(e) =>
                  handleFieldChange('target_overall', e.target.value)
                }
                className="w-full bg-white border border-orange-200 rounded-xl px-2.5 py-1.5 text-sm font-extrabold text-gray-900 focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                {IELTS_BAND_OPTIONS.map((band) => (
                  <option key={band} value={band}>
                    {band.toFixed(1)}
                  </option>
                ))}
              </select>
            </label>

            {SKILL_FIELDS.map(({ key, label }) => (
              <label
                key={key}
                className="bg-gray-50 border border-gray-200/80 rounded-2xl p-3 space-y-1.5 block"
              >
                <span className="block text-[11px] font-bold text-gray-600">
                  {label}
                </span>
                <select
                  aria-label={`Target ${label} Band`}
                  value={draftGoals[key]}
                  onChange={(e) => handleFieldChange(key, e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-sm font-extrabold text-gray-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {IELTS_BAND_OPTIONS.map((band) => (
                    <option key={band} value={band}>
                      {band.toFixed(1)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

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
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" /> Save Goals
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="col-span-2 sm:col-span-1 bg-orange-50/80 border border-orange-200/80 rounded-2xl p-4 flex flex-col justify-between gap-2">
            <span className="text-xs font-bold text-orange-600">
              Overall score
            </span>
            <div className="flex items-end justify-between gap-2">
              <span className="text-3xl font-black text-orange-600 leading-none">
                {formatBandScore(profile?.target_overall)}
              </span>
              <button
                type="button"
                onClick={handleOpenEdit}
                aria-label="Edit target scores"
                className="text-orange-500 hover:text-orange-700 p-1 rounded-lg hover:bg-orange-100/70 transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </div>

          {SKILL_FIELDS.map(({ key, label }) => (
            <div
              key={key}
              className="bg-gray-50/70 border border-gray-200/70 rounded-2xl p-4 flex flex-col justify-between gap-2"
            >
              <span className="text-xs font-semibold text-gray-500">
                {label}
              </span>
              <span className="text-2xl font-black text-gray-900 leading-none">
                {formatBandScore(profile?.[key])}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}