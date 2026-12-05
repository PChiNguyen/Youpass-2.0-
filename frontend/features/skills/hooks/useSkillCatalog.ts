'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { SkillType, TestSummaryItem } from '@/types/test';
import { getMySubmissions, getTestsBySkill } from '@/features/skills/api';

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

  // Debounce search input so typing doesn't trigger a request on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch user's submission history once per session token
  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;
    getMySubmissions(token)
      .then((submissions) => {
        if (cancelled) return;
        const summaryMap: Record<string, TestCompletionSummary> = {};
        for (const sub of submissions) {
          const prev = summaryMap[sub.test_id] ?? {
            bestBand: null,
            bestRawScore: null,
          };
          summaryMap[sub.test_id] = {
            bestBand:
              sub.achieved_band !== null
                ? Math.max(
                    prev.bestBand ?? sub.achieved_band,
                    sub.achieved_band
                  )
                : prev.bestBand,
            bestRawScore:
              sub.raw_score !== null
                ? Math.max(prev.bestRawScore ?? sub.raw_score, sub.raw_score)
                : prev.bestRawScore,
          };
        }
        setCompletedMap(summaryMap);
      })
      .catch(() => {
        // Ignore expired tokens when displaying the public catalog
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const activeCategory = fixedCategory ?? categoryFilter;
  const effectiveLimit = statusTab === 'all' ? CATALOG_PAGE_SIZE : 100;
  const effectiveSkip = statusTab === 'all' ? (page - 1) * CATALOG_PAGE_SIZE : 0;

  // Fetch paginated catalog summaries from FastAPI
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
          skip: effectiveSkip,
          limit: effectiveLimit,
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
  }, [
    skillType,
    activeCategory,
    debouncedQuery,
    effectiveSkip,
    effectiveLimit,
    reloadTick,
  ]);

  const handleCategoryChange = (category: string) => {
    setCategoryFilter(category);
    setPage(1);
  };

  const handleStatusTabChange = (tab: 'all' | 'uncompleted' | 'completed') => {
    setStatusTab(tab);
    setPage(1);
  };

  const filteredTests = tests.filter((test) => {
    const isCompleted = test.id in completedMap;
    if (statusTab === 'completed' && !isCompleted) return false;
    if (statusTab === 'uncompleted' && isCompleted) return false;
    return true;
  });

  const totalPages =
    statusTab === 'all'
      ? Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE))
      : 1;

  return {
    filteredTests,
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