import SkillCatalog from '@/features/skills/components/SkillCatalog';
import WritingRubricsDrawer from '@/features/skills/components/WritingRubricsDrawer';

export default function WritingHubPage() {
  return (
    <div className="space-y-4">
      <WritingRubricsDrawer />
      <SkillCatalog
        skillType="writing"
        title="IELTS Writing Practice Hub"
        subtitle="Practice Academic Task 1 & Task 2 essays with AI band scoring and rubric feedback"
      />
    </div>
  );
}