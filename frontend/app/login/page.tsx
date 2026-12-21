import { Suspense } from 'react';
import LoginView from '@/features/auth/components/LoginView';

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#1e1c2b] flex items-center justify-center text-sm font-semibold text-gray-300">
          Loading sign in...
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}