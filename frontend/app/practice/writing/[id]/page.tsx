import { Suspense } from 'react';
import WritingPracticeView from '@/features/practice/components/writing/WritingPracticeView';

async function WritingPracticeLoader({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submission?: string }>;
}) {
  const { id } = await params;
  const { submission } = await searchParams;
  return (
    <WritingPracticeView
      testId={id}
      initialSubmissionId={submission ?? null}
    />
  );
}

export default function WritingPracticePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submission?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-screen bg-gray-50 flex items-center justify-center text-sm font-semibold text-gray-500">
          Loading IELTS Writing workspace...
        </div>
      }
    >
      <WritingPracticeLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}