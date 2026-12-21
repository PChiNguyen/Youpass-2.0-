'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getSafeRedirectPath } from '@/features/auth/api';
import LoginBanner from '@/features/auth/components/LoginBanner';
import RegisterForm from '@/features/auth/components/RegisterForm';

export default function RegisterView() {
  const searchParams = useSearchParams();
  const nextPath = getSafeRedirectPath(searchParams.get('next'));
  const loginHref =
    nextPath !== '/'
      ? `/login?next=${encodeURIComponent(nextPath)}`
      : '/login';

  return (
    <div className="min-h-screen w-full bg-[#1e1c2b] flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans antialiased text-gray-200">
      <div className="w-full max-w-5xl bg-[#272538] border border-gray-700/50 rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
        <LoginBanner />

        <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center bg-[#242235]">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div className="space-y-2">
              <h1 className="text-3xl font-extrabold text-white tracking-tight">
                Create your account
              </h1>
              <p className="text-sm text-gray-400">
                Already have an account?{' '}
                <Link
                  href={loginHref}
                  className="text-purple-400 hover:text-purple-300 font-semibold underline underline-offset-4 transition-colors"
                >
                  Sign in
                </Link>
              </p>
            </div>

            <RegisterForm nextPath={nextPath} />
          </div>
        </div>
      </div>
    </div>
  );
}