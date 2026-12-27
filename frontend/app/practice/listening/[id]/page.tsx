import { Suspense } from 'react';
import ListeningPracticeView from '@/features/practice/components/listening/ListeningPracticeView';

async function ListeningPracticeLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ListeningPracticeView testId={id} />;
}

export default function ListeningPracticePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-screen bg-gray-50 flex items-center justify-center text-sm font-semibold text-gray-500">
          Loading IELTS Listening test...
        </div>
      }
    >
      <ListeningPracticeLoader params={params} />
    </Suspense>
  );
}