'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  ChevronDown,
  Headphones,
  Mic,
  PenTool,
  Sparkles,
} from 'lucide-react';
import { SKILL_CONFIGS, SKILL_ORDER } from '@/lib/skills/config';
import { SkillType } from '@/types/test';

function renderNavIcon(skillType: SkillType) {
  switch (skillType) {
    case 'listening':
      return <Headphones className="w-4 h-4 text-amber-500 shrink-0" />;
    case 'writing':
      return <PenTool className="w-4 h-4 text-rose-500 shrink-0" />;
    case 'speaking':
      return <Mic className="w-4 h-4 text-purple-500 shrink-0" />;
    default:
      return <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />;
  }
}

export default function SkillsSidebar() {
  const pathname = usePathname();
  const [openMap, setOpenMap] = useState<Partial<Record<SkillType, boolean>>>({
    reading: true,
    listening: true,
  });

  const enabledSkills = SKILL_ORDER.map((key) => SKILL_CONFIGS[key]).filter(
    (skill) => skill.enabled
  );
  const upcomingSkills = SKILL_ORDER.map((key) => SKILL_CONFIGS[key]).filter(
    (skill) => !skill.enabled
  );

  const toggleSkill = (skillType: SkillType) => {
    setOpenMap((prev) => ({ ...prev, [skillType]: !prev[skillType] }));
  };

  return (
    <aside className="lg:col-span-3 space-y-4">
      <Link
        href="/skills"
        className="block bg-white border border-gray-200 rounded-3xl p-5 shadow-sm hover:border-blue-200 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="bg-blue-50 text-blue-600 p-2.5 rounded-2xl">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-black text-gray-900 text-sm">Skills Hub</h4>
            <p className="text-xs text-gray-500 font-medium">
              IELTS Practice Library
            </p>
          </div>
        </div>
      </Link>

      {enabledSkills.map((skill) => {
        const isSkillActive = pathname.startsWith(skill.hubHref);
        const isExpanded = Boolean(openMap[skill.skillType] ?? isSkillActive);
        const accentBorder =
          skill.skillType === 'listening'
            ? 'bg-amber-50/30 border-2 border-amber-500 shadow-sm'
            : 'bg-blue-50/30 border-2 border-blue-500 shadow-sm';
        const activeLinkStyle =
          skill.skillType === 'listening'
            ? 'bg-amber-100 text-amber-900'
            : 'bg-blue-100 text-blue-800';
        const lineColor =
          skill.skillType === 'listening'
            ? 'border-amber-200'
            : 'border-blue-200';

        return (
          <div
            key={skill.skillType}
            className={`rounded-3xl p-5 transition-all ${
              isSkillActive
                ? accentBorder
                : 'bg-white border border-gray-100 hover:border-blue-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <Link
                href={skill.hubHref}
                className="flex items-center gap-2.5 font-black text-gray-900 text-sm hover:text-blue-600 transition-colors flex-1"
              >
                {renderNavIcon(skill.skillType)}
                <span>{skill.label}</span>
              </Link>
              <button
                type="button"
                onClick={() => toggleSkill(skill.skillType)}
                aria-expanded={isExpanded}
                aria-label={`Toggle ${skill.label} categories`}
                className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {isExpanded && (
              <div className="space-y-1 text-xs font-semibold pt-3">
                <Link
                  href={skill.hubHref}
                  className={`block px-3 py-2 rounded-xl transition-colors font-bold ${
                    pathname === skill.hubHref
                      ? activeLinkStyle
                      : 'text-gray-900 hover:bg-gray-50 hover:text-blue-600'
                  }`}
                >
                  All {skill.label} Tests
                </Link>

                <div
                  className={`pl-4 space-y-1 border-l-2 ${lineColor} ml-3 my-1`}
                >
                  {skill.categories.map((cat) => {
                    const catHref = `${skill.hubHref}/${cat.slug}`;
                    return (
                      <Link
                        key={cat.slug}
                        href={catHref}
                        className={`block px-3 py-1.5 rounded-xl transition-colors ${
                          pathname === catHref
                            ? `${activeLinkStyle} font-bold`
                            : 'text-gray-600 hover:bg-gray-50 hover:text-blue-600'
                        }`}
                      >
                        {cat.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {upcomingSkills.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-3 opacity-75">
          {upcomingSkills.map((skill) => (
            <div
              key={skill.skillType}
              className="flex items-center justify-between text-sm font-black text-gray-700"
            >
              <span className="flex items-center gap-2">
                {renderNavIcon(skill.skillType)} {skill.label}
              </span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                Soon
              </span>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}