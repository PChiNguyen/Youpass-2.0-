'use client';

import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  Headphones,
  Loader2,
  LogIn,
  Mic,
  PenTool,
  RefreshCw,
} from 'lucide-react';
import {
  CATALOG_PAGE_SIZE,
  useSkillCatalog,
} from '@/features/skills/hooks/useSkillCatalog';
import CatalogFilterBar from '@/features/skills/components/CatalogFilterBar';
import CatalogPagination from '@/features/skills/components/CatalogPagination';
import TestCard from '@/features/skills/components/TestCard';
import { SkillType } from '@/types/test';

interface SkillCatalogProps {
  skillType: SkillType;
  title: string;
  subtitle: string;
  categories?: readonly string[];
  fixedCategory?: string;
}

const DEFAULT_CATEGORIES: Record<SkillType, readonly string[]> = {
  reading: ['all', 'Full Test', 'Passage 1', 'Passage 2', 'Passage 3'],
  listening: [
    'all',
    'Full Test',
    'Section 1',
    'Section 2',
    'Section 3',
    'Section 4',
  ],
  writing: ['all', 'Task 1', 'Task 2'],
  speaking: ['all', 'Part 1', 'Part 2', 'Part 3'],
};

function renderSkillIcon(skillType: SkillType) {
  switch (skillType) {
    case 'listening':
      return (
        <div className="bg-amber-50 text-amber-600 p-3 rounded-2xl">
          <Headphones className="w-6 h-6" />
        </div>
      );
    case 'writing':
      return (
        <div className="bg-rose-50 text-rose-600 p-3 rounded-2xl">
          <PenTool className="w-6 h-6" />
        </div>
      );
    case 'speaking':
      return (
        <div className="bg-purple-50 text-purple-600 p-3 rounded-2xl">
          <Mic className="w-6 h-6" />
        </div>
      );
    default:
      return (
        <div className="bg-blue-50 text-blue-600 p-3 rounded-2xl">
          <BookOpen className="w-6 h-6" />
        </div>
      );
  }
}

export default function SkillCatalog({
  skillType,
  title,
  subtitle,
  categories,
  fixedCategory,
}: SkillCatalogProps) {
  const effectiveCategories = categories ?? DEFAULT_CATEGORIES[skillType];

  const {
    isAuthenticated,
    filteredTests,
    completedMap,
    total,
    page,
    totalPages,
    setPage,
    loading,
    error,
    statusTab,
    setStatusTab,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    reload,
  } = useSkillCatalog({ skillType, fixedCategory });

  const encodedNext = encodeURIComponent(`/skills/${skillType}`);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {renderSkillIcon(skillType)}
          <div>
            <h2 className="text-xl font-black text-gray-900">{title}</h2>
            <p className="text-xs text-gray-500">{subtitle}</p>
          </div>
        </div>

        {!fixedCategory && (
          <div className="flex items-center gap-1.5 bg-gray-50 p-1.5 rounded-2xl border border-gray-200/65 overflow-x-auto w-full sm:w-auto">
            {effectiveCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white text-blue-600 shadow-sm border border-blue-100'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {cat === 'all' ? 'All Tests' : cat}
              </button>
            ))}
          </div>
        )}
      </div>

      <CatalogFilterBar
        statusTab={statusTab}
        onStatusTabChange={setStatusTab}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
      />

      {loading ? (
        <div className="bg-white border border-gray-100 rounded-3xl p-14 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs font-semibold text-gray-500">
            Fetching {skillType} tests from server...
          </p>
        </div>
      ) : error ? (
        <div className="bg-white border border-red-100 rounded-3xl p-10 text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-gray-900">
              Could not load tests
            </h3>
            <p className="text-xs text-gray-500">{error}</p>
          </div>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Try Again
          </button>
        </div>
      ) : filteredTests.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-200 rounded-3xl p-12 text-center space-y-3">
          <h3 className="text-sm font-bold text-gray-900">
            {statusTab === 'completed' && !isAuthenticated
              ? 'Sign in to view completed tests'
              : `No ${skillType} tests found`}
          </h3>
          <p className="text-xs text-gray-500">
            {statusTab === 'completed' && !isAuthenticated
              ? 'Your completed tests and estimated IELTS band scores appear here once signed in.'
              : searchQuery.trim() || statusTab !== 'all'
                ? 'Try clearing your search or status filter.'
                : 'Import test JSON files by running `python seed_tests.py` in backend/.'}
          </p>
          {statusTab === 'completed' && !isAuthenticated && (
            <Link
              href={`/login?next=${encodedNext}`}
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredTests.map((test) => (
              <TestCard
                key={test.id}
                test={test}
                completion={completedMap[test.id] ?? null}
              />
            ))}
          </div>

          <CatalogPagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={CATALOG_PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}