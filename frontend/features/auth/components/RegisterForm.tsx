'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { loginWithEmail, registerWithEmail } from '@/features/auth/api';
import { useAuthStore } from '@/store/useAuthStore';

interface RegisterFormProps {
  nextPath: string;
}

export default function RegisterForm({ nextPath }: RegisterFormProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const setToken = useAuthStore((state) => state.setToken);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    try {
      await registerWithEmail({
        email: trimmedEmail,
        password,
        ...(trimmedName ? { full_name: trimmedName } : {}),
      });
      const auth = await loginWithEmail(trimmedEmail, password);
      setToken(auth.access_token);
      router.push(nextPath);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create your account. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3.5 bg-red-950/50 border border-red-500/40 text-red-300 rounded-xl text-xs font-semibold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span className="flex-1 leading-relaxed">{error}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="register-full-name"
          className="block text-xs font-semibold uppercase tracking-wider text-gray-400"
        >
          Full Name
        </label>
        <input
          id="register-full-name"
          type="text"
          maxLength={255}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Alex Nguyen"
          className="w-full bg-[#1b1928] border border-gray-700/80 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-email"
          className="block text-xs font-semibold uppercase tracking-wider text-gray-400"
        >
          Email Address
        </label>
        <input
          id="register-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="student@example.com"
          className="w-full bg-[#1b1928] border border-gray-700/80 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-password"
          className="block text-xs font-semibold uppercase tracking-wider text-gray-400"
        >
          Password (min 8 characters)
        </label>
        <div className="relative flex items-center">
          <input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            className="w-full bg-[#1b1928] border border-gray-700/80 rounded-xl px-4 py-3 pr-12 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
          />
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3.5 p-1 text-gray-400 hover:text-white rounded-lg transition-colors cursor-pointer z-10"
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4 text-purple-400" />
            ) : (
              <Eye className="w-4 h-4 text-gray-400" />
            )}
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-confirm-password"
          className="block text-xs font-semibold uppercase tracking-wider text-gray-400"
        >
          Confirm Password
        </label>
        <input
          id="register-confirm-password"
          type={showPassword ? 'text' : 'password'}
          required
          minLength={8}
          maxLength={128}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter your password"
          className="w-full bg-[#1b1928] border border-gray-700/80 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-purple-950/50 hover:shadow-purple-900/80 transition-all disabled:opacity-60 disabled:cursor-not-allowed mt-2 cursor-pointer"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Creating account...
          </>
        ) : (
          'Create account'
        )}
      </button>
    </form>
  );
}