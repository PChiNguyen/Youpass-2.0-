import Link from 'next/link';
import { BookOpen, FileQuestion, Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 py-16">
      <div className="max-w-md w-full bg-white border border-gray-100 rounded-3xl p-8 text-center shadow-sm space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <FileQuestion className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">
            404 — Page Not Found
          </p>
          <h1 className="text-2xl font-black text-gray-900">
            We couldn&apos;t find that page
          </h1>
          <p className="text-xs text-gray-500 leading-relaxed">
            The link may be outdated or the page has moved. Jump back to your
            Reading practice hub or home page.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/skills/reading"
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-sm"
          >
            <BookOpen className="w-3.5 h-3.5" /> Browse Reading Tests
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold px-5 py-2.5 rounded-xl"
          >
            <Home className="w-3.5 h-3.5" /> Home
          </Link>
        </div>
      </div>
    </div>
  );
}