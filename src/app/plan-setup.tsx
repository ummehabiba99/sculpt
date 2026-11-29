import { router } from 'expo-router';

import { PlanWizard } from '@/components/plan-wizard';
import { useApp } from '@/state/app';

export default function PlanSetupScreen() {
  const { profile, createPlan } = useApp();
  return (
    <PlanWizard
      initial={profile}
      firstRun={false}
      onCancel={() => router.back()}
      onDone={async (next) => {
        await createPlan(next);
        router.back();
      }}
    />
  );
}
