import { SkillType } from '@/types/test';

export interface SkillCategoryLink {
  value: string;
  label: string;
  slug: string;
}

export interface SkillConfig {
  skillType: SkillType;
  label: string;
  unitLabel: string;
  singleDrillLabel: string;
  enabled: boolean;
  hubHref: string;
  catalogTitle: string;
  catalogSubtitle: string;
  categories: readonly SkillCategoryLink[];
  badgeClass: string;
}

export const SKILL_ORDER: readonly SkillType[] = [
  'reading',
  'listening',
  'writing',
  'speaking',
];

export const SKILL_CONFIGS: Record<SkillType, SkillConfig> = {
  reading: {
    skillType: 'reading',
    label: 'Reading',
    unitLabel: 'Passage',
    singleDrillLabel: 'Single-passage drill',
    enabled: true,
    hubHref: '/skills/reading',
    catalogTitle: 'IELTS Reading Practice Hub',
    catalogSubtitle:
      'Select any passage below to launch the interactive exam interface',
    categories: [
      { value: 'Full Test', label: 'Full Tests', slug: 'full-test' },
      { value: 'Passage 1', label: 'Passage 1', slug: 'passage1' },
      { value: 'Passage 2', label: 'Passage 2', slug: 'passage2' },
      { value: 'Passage 3', label: 'Passage 3', slug: 'passage3' },
    ],
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  listening: {
    skillType: 'listening',
    label: 'Listening',
    unitLabel: 'Part',
    singleDrillLabel: 'Single-part drill',
    enabled: true,
    hubHref: '/skills/listening',
    catalogTitle: 'IELTS Listening Practice Hub',
    catalogSubtitle:
      'Practice Parts 1–4 or full 40-question simulations with instant grading',
    categories: [
      { value: 'Full Test', label: 'Full Tests', slug: 'full-test' },
      { value: 'Part 1', label: 'Part 1', slug: 'part1' },
      { value: 'Part 2', label: 'Part 2', slug: 'part2' },
      { value: 'Part 3', label: 'Part 3', slug: 'part3' },
      { value: 'Part 4', label: 'Part 4', slug: 'part4' },
    ],
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  writing: {
    skillType: 'writing',
    label: 'Writing',
    unitLabel: 'Task',
    singleDrillLabel: 'Single-task practice',
    enabled: true,
    hubHref: '/skills/writing',
    catalogTitle: 'IELTS Writing Practice Hub',
    catalogSubtitle:
      'Practice Academic Task 1 & Task 2 essays with AI band scoring and rubric feedback',
    categories: [
      { value: 'Task 1', label: 'Task 1', slug: 'task1' },
      { value: 'Task 2', label: 'Task 2', slug: 'task2' },
    ],
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  speaking: {
    skillType: 'speaking',
    label: 'Speaking',
    unitLabel: 'Part',
    singleDrillLabel: 'Single-part practice',
    enabled: false,
    hubHref: '/skills/speaking',
    catalogTitle: 'IELTS Speaking Practice Hub',
    catalogSubtitle: 'Parts 1–3 speaking cue cards (coming soon)',
    categories: [
      { value: 'Part 1', label: 'Part 1', slug: 'part1' },
      { value: 'Part 2', label: 'Part 2', slug: 'part2' },
      { value: 'Part 3', label: 'Part 3', slug: 'part3' },
    ],
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
};

export function getSkillConfig(skillType: SkillType): SkillConfig {
  return SKILL_CONFIGS[skillType];
}

export function getSkillCatalogCategories(skillType: SkillType): string[] {
  return ['all', ...SKILL_CONFIGS[skillType].categories.map((c) => c.value)];
}

export function getPracticeHref(skillType: SkillType, testId: string): string {
  return `/practice/${skillType}/${testId}`;
}

export function getCategoryBadgeStyle(category: string | null): string {
  switch (category) {
    case 'Passage 1':
    case 'Part 1':
    case 'Section 1':
      return 'bg-orange-500 text-white';
    case 'Passage 2':
    case 'Part 2':
    case 'Section 2':
    case 'Task 2':
      return 'bg-blue-600 text-white';
    case 'Passage 3':
    case 'Part 3':
    case 'Section 3':
      return 'bg-purple-600 text-white';
    case 'Part 4':
    case 'Section 4':
      return 'bg-cyan-700 text-white';
    case 'Task 1':
      return 'bg-rose-600 text-white';
    default:
      return 'bg-emerald-600 text-white';
  }
}