import Link from 'next/link';
import { BookOpen, ArrowRight, Sparkles } from 'lucide-react';

export default function SkillsHomePage() {
  return (
    <div className="bg-white border border-gray-100 rounded-3xl p-10 shadow-sm space-y-8 flex flex-col items-center text-center">
      <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-full border border-blue-200 text-xs font-extrabold">
        <Sparkles className="w-4 h-4 text-blue-600" /> YouPass 2.0 Practice Library
      </div>

      <div className="space-y-3 max-w-xl">
        <h1 className="text-3xl font-black text-gray-900 tracking-tight">
          Choose a Skill to Start Practicing
        </h1>
        <p className="text-sm text-gray-600 leading-relaxed">
          All Reading tests are synced directly from your PostgreSQL database with automated band score grading.
        </p>
      </div>

      <Link
        href="/skills/reading"
        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold px-8 py-3.5 rounded-2xl shadow-lg transition-all text-sm"
      >
        <BookOpen className="w-4 h-4" /> Browse Reading Passages{' '}
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}