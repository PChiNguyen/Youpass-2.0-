'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { SkillType, TestItem } from '@/types/test';
import { getMySubmissions, getTestsBySkill } from '@/features/skills/api';

export interface TestCompletionSummary {
  bestBand: number | null;
  bestRawScore: number | null;
}

interface UseSkillCatalogOptions {
  skillType: SkillType;
  fixedCategory?: string;
}

export function useSkillCatalog({
  skillType,
  fixedCategory,
}: UseSkillCatalogOptions) {
  const token = useAuthStore((state) => state.token);

  const [tests, setTests] = useState<TestItem[]>([]);
  const [completedMap, setCompletedMap] = useState<
    Record<string, TestCompletionSummary>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusTab, setStatusTab] = useState<'all' | 'uncompleted' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>(fixedCategory ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchTests = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const testsData = await getTestsBySkill(skillType);
      setTests(testsData);

      if (token) {
        try {
          const submissions = await getMySubmissions(token);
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
        } catch {
          // If token is expired, still show the public test catalog
        }
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not connect to the backend API. Is FastAPI running?';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [skillType, token]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) {
        await fetchTests();
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchTests]);

  const activeCategory = fixedCategory ?? categoryFilter;

  const filteredTests = tests.filter((test) => {
    if (activeCategory !== 'all' && test.category !== activeCategory) {
      return false;
    }

    const isCompleted = test.id in completedMap;
    if (statusTab === 'completed' && !isCompleted) return false;
    if (statusTab === 'uncompleted' && isCompleted) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!test.title.toLowerCase().includes(q)) return false;
    }

    return true;
  });

  return {
    filteredTests,
    completedMap,
    loading,
    error,
    statusTab,
    setStatusTab,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    reload: fetchTests,
  };
}