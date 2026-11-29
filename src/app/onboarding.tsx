import { PlanWizard } from '@/components/plan-wizard';
import { useApp } from '@/state/app';

export default function OnboardingScreen() {
  const { profile, createPlan, signOut } = useApp();
  return <PlanWizard initial={profile} firstRun onDone={createPlan} onCancel={signOut} />;
}
