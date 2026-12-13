'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { ApiError } from '@/lib/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import { DashboardSubmissionsResponse } from '@/types/submission';
import { UserGoalsUpdate, UserProfile } from '@/types/user';
import {
  getDashboardSubmissions,
  getMyProfile,
  updateMyProfile,
} from '@/features/dashboard/api';

const emptySubscribe = () => () => {};

const EMPTY_DASHBOARD: DashboardSubmissionsResponse = {
  history: [],
  error_summary: [],
  errors: [],
};

export function useDashboard() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dashboard, setDashboard] =
    useState<DashboardSubmissionsResponse>(EMPTY_DASHBOARD);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [savingGoals, setSavingGoals] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!mounted || !token) return;
    let cancelled = false;
    const activeToken = token;

    async function loadDashboard() {
      try {
        const [userProfile, dashboardData] = await Promise.all([
          getMyProfile(activeToken),
          getDashboardSubmissions(activeToken),
        ]);
        if (cancelled) return;
        setProfile(userProfile);
        setDashboard(dashboardData);
        setError(null);
      } catch (err: unknown) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          logout();
          setError('Your session has expired. Please sign in again.');
        } else {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load your dashboard.'
          );
        }
      } finally {
        if (!cancelled) {
          setFetching(false);
        }
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [mounted, token, reloadTick, logout]);

  const reload = () => {
    setFetching(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  const saveGoals = async (goals: UserGoalsUpdate): Promise<boolean> => {
    if (!token) return false;
    setSavingGoals(true);
    setSaveError(null);

    try {
      const updated = await updateMyProfile(goals, token);
      setProfile(updated);
      return true;
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
      }
      setSaveError(
        err instanceof Error ? err.message : 'Could not save target scores.'
      );
      return false;
    } finally {
      setSavingGoals(false);
    }
  };

  const saveExamDate = async (examDate: string): Promise<boolean> => {
    if (!token) return false;
    setSavingSchedule(true);
    setSaveError(null);

    try {
      const updated = await updateMyProfile({ exam_date: examDate }, token);
      setProfile(updated);
      return true;
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
      }
      setSaveError(
        err instanceof Error ? err.message : 'Could not save exam date.'
      );
      return false;
    } finally {
      setSavingSchedule(false);
    }
  };

  return {
    mounted,
    isAuthenticated: mounted && Boolean(token),
    loading: !mounted || (Boolean(token) && fetching),
    profile,
    dashboard,
    error,
    saveError,
    savingGoals,
    savingSchedule,
    saveGoals,
    saveExamDate,
    reload,
  };
}