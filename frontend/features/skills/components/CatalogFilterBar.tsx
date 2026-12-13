'use client';

import { Search } from 'lucide-react';

interface CatalogFilterBarProps {
  statusTab: 'all' | 'uncompleted' | 'completed';
  onStatusTabChange: (tab: 'all' | 'uncompleted' | 'completed') => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
}

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'uncompleted', label: 'Uncompleted' },
  { key: 'completed', label: 'Completed' },
] as const;

export default function CatalogFilterBar({
  statusTab,
  onStatusTabChange,
  searchQuery,
  onSearchQueryChange,
}: CatalogFilterBarProps) {
  return (
    <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-2xl border border-gray-200/60 w-full sm:w-auto">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => onStatusTabChange(tab.key)}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              statusTab === tab.key
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="relative w-full sm:w-80">
        <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="Search tests by title..."
          className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors"
        />
      </div>
    </div>
  );
}