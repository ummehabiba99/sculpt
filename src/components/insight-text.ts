import type { Insight } from '@/domain/insights';
import type { ExerciseText, Muscle } from '@/domain/types';
import type { Translate } from '@/i18n';

import type { IconName } from './ui';

export function insightIcon(insight: Insight): IconName {
  switch (insight.kind) {
    case 'pr':
      return 'trending-up';
    case 'neglected':
    case 'neglected_lower':
      return 'alert-circle';
    case 'overloaded':
      return 'bed';
    case 'phase_soon':
      return 'flag';
    case 'program_done':
      return 'trophy';
    case 'protein_low':
      return 'restaurant';
    case 'streak':
      return 'flame';
    case 'comeback':
      return 'refresh';
    case 'calories':
      return 'nutrition';
    default:
      return 'checkmark-circle';
  }
}

/** Turns a trainer suggestion into a sentence in the current language. */
export function insightText(insight: Insight, t: Translate, ex: (id: string) => ExerciseText): string {
  const muscles = (list: Muscle[]) => list.map((m) => t(`m_${m}`)).join(', ');
  switch (insight.kind) {
    case 'welcome':
      return t('in_welcome');
    case 'pr':
      return t(`in_pr_${insight.unit}`, { exercise: ex(insight.exerciseId).name, n: insight.gain });
    case 'neglected':
      return t('in_neglected', { muscles: muscles(insight.muscles) });
    case 'neglected_lower':
      return t('in_neglected_lower');
    case 'overloaded':
      return t('in_overloaded', { muscles: muscles(insight.muscles) });
    case 'week_progress':
      return t('in_week_progress', { done: insight.done, planned: insight.planned });
    case 'phase_soon':
      return t('in_phase_soon', { left: insight.left, phase: insight.phase });
    case 'program_done':
      return t('in_program_done');
    case 'protein_low':
      return t('in_protein_low', { eaten: insight.eaten, target: insight.target });
    case 'streak':
      return t('in_streak', { n: insight.weeks });
    case 'comeback':
      return t('in_comeback', { n: insight.days });
    case 'calories':
      return t(`in_cal_${insight.reason}`);
  }
}
