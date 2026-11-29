import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Space, useColors } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/data/exercises';
import type { Exercise } from '@/domain/types';
import { useI18n, type StringKey } from '@/i18n';

import { Chip, styles, Tag, Txt } from './ui';

export function breathingKey(ex: Exercise): StringKey {
  if (ex.pattern === 'cardio') return 'br_cardio';
  if (ex.unit === 'seconds' || ex.pattern === 'core_stability') return 'br_hold';
  switch (ex.pattern) {
    case 'h_push':
    case 'v_push':
    case 'triceps':
      return 'br_push';
    case 'h_pull':
    case 'v_pull':
    case 'curl':
    case 'raise':
    case 'forearm':
      return 'br_pull';
    case 'core_flexion':
    case 'core_rotation':
    case 'back_ext':
      return 'br_core';
    default:
      return 'br_legs';
  }
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Space.xs }}>
      <Txt variant="tiny" color="primary">
        {title.toUpperCase()}
      </Txt>
      {children}
    </View>
  );
}

/** Muscles, difficulty and equipment as chips. */
export function ExerciseFacts({ exerciseId }: { exerciseId: string }) {
  const { t } = useI18n();
  const ex = EXERCISE_BY_ID[exerciseId];
  if (!ex) return null;
  return (
    <View style={{ gap: Space.md }}>
      <Block title={t('target_muscles')}>
        <View style={styles.wrap}>
          {ex.primary.map((m) => (
            <Chip key={m} label={t(`m_${m}`)} selected />
          ))}
          {ex.secondary.map((m) => (
            <Chip key={m} label={t(`m_${m}`)} />
          ))}
        </View>
      </Block>
      <View style={styles.wrap}>
        <Tag label={`${t('difficulty')}: ${t(`diff_${ex.difficulty}`)}`} color={ex.difficulty === 1 ? 'success' : ex.difficulty === 2 ? 'warn' : 'danger'} />
        {ex.equipment.map((e) => (
          <Tag key={e} label={t(`eq_${e}`)} />
        ))}
      </View>
    </View>
  );
}

/** Full written form guide: start position, steps, form cue, breathing and mistakes. */
export function ExerciseGuide({ exerciseId }: { exerciseId: string }) {
  const c = useColors();
  const { t, ex: text } = useI18n();
  const ex = EXERCISE_BY_ID[exerciseId];
  if (!ex) return null;
  const guide = text(exerciseId);
  return (
    <View style={{ gap: Space.lg }}>
      <Block title={t('starting_position')}>
        <Txt>{guide.start}</Txt>
      </Block>
      <Block title={t('how_steps')}>
        {guide.steps.map((step, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: Space.md }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: c.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Txt variant="small" color="onPrimary" bold>
                {i + 1}
              </Txt>
            </View>
            <Txt style={{ flex: 1 }}>{step}</Txt>
          </View>
        ))}
      </Block>
      <Block title={t('form_title')}>
        <View style={{ flexDirection: 'row', gap: Space.sm }}>
          <Ionicons name="checkmark-circle" size={20} color={c.success} />
          <Txt style={{ flex: 1 }}>{guide.form}</Txt>
        </View>
      </Block>
      <Block title={t('breathing')}>
        <View style={{ flexDirection: 'row', gap: Space.sm }}>
          <Ionicons name="leaf" size={20} color={c.water} />
          <Txt style={{ flex: 1 }}>{t(breathingKey(ex))}</Txt>
        </View>
      </Block>
      <Block title={t('mistakes_title')}>
        {guide.mistakes.map((mistake, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: Space.sm }}>
            <Ionicons name="close-circle" size={20} color={c.danger} />
            <Txt style={{ flex: 1 }}>{mistake}</Txt>
          </View>
        ))}
      </Block>
    </View>
  );
}
