import { Suspense } from 'react';
import DashboardView from '@/features/dashboard/components/DashboardView';

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center text-sm font-semibold text-gray-500">
          Loading your IELTS Dashboard...
        </div>
      }
    >
      <DashboardView />
    </Suspense>
  );
}