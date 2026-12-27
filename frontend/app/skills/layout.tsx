import { Suspense } from 'react';
import SkillsSidebar from '@/features/skills/components/SkillsSidebar';

export default function SkillsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50/50 pb-16">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <Suspense
            fallback={
              <aside className="lg:col-span-3">
                <div className="bg-white border border-gray-100 rounded-3xl p-5 h-64 animate-pulse" />
              </aside>
            }
          >
            <SkillsSidebar />
          </Suspense>

          <div className="lg:col-span-9">{children}</div>
        </div>
      </div>
    </div>
  );
}