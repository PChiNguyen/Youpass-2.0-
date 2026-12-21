import { Suspense } from 'react';
import RegisterView from '@/features/auth/components/RegisterView';

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#1e1c2b] flex items-center justify-center text-sm font-semibold text-gray-300">
          Loading registration...
        </div>
      }
    >
      <RegisterView />
    </Suspense>
  );
}