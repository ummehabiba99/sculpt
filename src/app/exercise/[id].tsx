import { router, useLocalSearchParams } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import { TrendChart } from '@/components/charts';
import { ExerciseAnimation, ExerciseFigure } from '@/components/exercise-animation';
import { ExerciseFacts, ExerciseGuide } from '@/components/exercise-guide';
import { Card, Empty, Screen, Section, styles, Txt } from '@/components/ui';
import { Space } from '@/constants/theme';
import { alternativesFor, EXERCISE_BY_ID } from '@/data/exercises';
import { loggedSets } from '@/db/repo';
import { shortDate } from '@/domain/dates';
import { availableEquipment, prescribe } from '@/domain/plan';
import { useI18n } from '@/i18n';
import { useApp, useData } from '@/state/app';

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const { t, ex: text } = useI18n();
  const { profile } = useApp();
  const exercise = EXERCISE_BY_ID[id];

  const sets = useData(async (db, userId) => (await loggedSets(db, userId)).filter((s) => s.exerciseId === id), id);

  if (!exercise) {
    return (
      <Screen onBack={() => router.back()}>
        <Empty icon="help-circle" text={id} />
      </Screen>
    );
  }

  const plan = prescribe(exercise, profile.goal, profile.level);
  const isTimed = exercise.unit === 'seconds';
  const loaded = exercise.weighted && (sets ?? []).some((s) => s.weight > 0);

  // Best set of each day: heaviest load, or most reps when there is no load.
  const byDate = new Map<string, number>();
  for (const s of sets ?? []) {
    const value = loaded ? s.weight : s.reps;
    byDate.set(s.date, Math.max(byDate.get(s.date) ?? 0, value));
  }
  const points = [...byDate].slice(-10).map(([date, value]) => ({ value, label: shortDate(date) }));
  const alternatives = alternativesFor(id, availableEquipment(profile), profile.limitations).slice(0, 4);

  return (
    <Screen onBack={() => router.back()} title={text(id).name}>
      <View style={{ alignItems: 'center' }}>
        <ExerciseAnimation anim={exercise.anim} width={Math.min(width - Space.lg * 2, 340)} />
      </View>

      <Card>
        <ExerciseFacts exerciseId={id} />
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1 }}>
            <Txt variant="tiny" color="dim">
              {t('recommended').toUpperCase()}
            </Txt>
            <Txt variant="h3">
              {plan.sets} × {t(isTimed ? 'target_secs' : 'target_reps', { min: plan.min, max: plan.max })}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="tiny" color="dim">
              {t('rest').toUpperCase()}
            </Txt>
            <Txt variant="h3">
              {plan.restSec} {t('sec')}
            </Txt>
          </View>
        </View>
      </Card>

      <Card>
        <ExerciseGuide exerciseId={id} />
      </Card>

      <Section title={t('your_history')} />
      <Card>
        {points.length > 0 ? (
          <TrendChart points={points} color={loaded ? 'primary' : 'steps'} />
        ) : (
          <Empty icon="analytics" text={t('no_history')} />
        )}
      </Card>

      {alternatives.length > 0 && (
        <>
          <Section title={t('alt_title')} />
          {alternatives.map((alt) => (
            <Card
              key={alt.id}
              onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: alt.id } })}
              style={{ flexDirection: 'row', alignItems: 'center' }}>
              <ExerciseFigure anim={alt.anim} width={56} />
              <View style={{ flex: 1 }}>
                <Txt variant="h3">{text(alt.id).name}</Txt>
                <Txt variant="small" color="dim">
                  {alt.equipment.map((e) => t(`eq_${e}`)).join(' · ')}
                </Txt>
              </View>
            </Card>
          ))}
        </>
      )}
      <View style={styles.row} />
    </Screen>
  );
}
