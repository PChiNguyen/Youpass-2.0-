'use client';

import { useState, useEffect } from 'react';
import { ApiError } from '@/lib/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import { SkillType, TestSummaryItem } from '@/types/test';
import { getMyBestScores, getTestsBySkill } from '@/features/skills/api';

export interface TestCompletionSummary {
  bestBand: number | null;
  bestRawScore: number | null;
}

interface UseSkillCatalogOptions {
  skillType: SkillType;
  fixedCategory?: string;
}

export const CATALOG_PAGE_SIZE = 12;

export function useSkillCatalog({
  skillType,
  fixedCategory,
}: UseSkillCatalogOptions) {
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  const [tests, setTests] = useState<TestSummaryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [completedMap, setCompletedMap] = useState<
    Record<string, TestCompletionSummary>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusTab, setStatusTab] = useState<'all' | 'uncompleted' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>(fixedCategory ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;
    getMyBestScores(token)
      .then((scores) => {
        if (cancelled) return;
        const summaryMap: Record<string, TestCompletionSummary> = {};
        for (const [testId, entry] of Object.entries(scores)) {
          summaryMap[testId] = {
            bestBand: entry.best_band,
            bestRawScore: entry.best_raw_score,
          };
        }
        setCompletedMap(summaryMap);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          logout();
          setCompletedMap({});
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const activeCategory = fixedCategory ?? categoryFilter;
  const skip = (page - 1) * CATALOG_PAGE_SIZE;

  useEffect(() => {
    let cancelled = false;

    async function loadCatalog() {
      setLoading(true);
      setError(null);

      try {
        const res = await getTestsBySkill({
          skillType,
          category: activeCategory,
          q: debouncedQuery,
          completionStatus: statusTab === 'all' ? undefined : statusTab,
          token,
          skip,
          limit: CATALOG_PAGE_SIZE,
        });
        if (!cancelled) {
          setTests(res.items);
          setTotal(res.total);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not connect to the backend API. Is FastAPI running?'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [skillType, activeCategory, debouncedQuery, statusTab, token, skip, reloadTick]);

  const handleCategoryChange = (category: string) => {
    setCategoryFilter(category);
    setPage(1);
  };

  const handleStatusTabChange = (tab: 'all' | 'uncompleted' | 'completed') => {
    setStatusTab(tab);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE));

  return {
    isAuthenticated: Boolean(token),
    filteredTests: tests,
    completedMap: token ? completedMap : {},
    total,
    page,
    totalPages,
    setPage,
    loading,
    error,
    statusTab,
    setStatusTab: handleStatusTabChange,
    categoryFilter,
    setCategoryFilter: handleCategoryChange,
    searchQuery,
    setSearchQuery,
    reload: () => setReloadTick((prev) => prev + 1),
  };
}