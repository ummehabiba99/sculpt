import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Platform, View } from 'react-native';

import { Bars } from '@/components/charts';
import { Card, Ring, Screen, Section, Stepper, styles, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { dailySince, listSessions, setSteps } from '@/db/repo';
import { addDays, isoDate, shortDate } from '@/domain/dates';
import { stepCalories, stepDistanceKm } from '@/domain/nutrition';
import { useI18n } from '@/i18n';
import { useApp, useData } from '@/state/app';

export default function ActivityScreen() {
  const c = useColors();
  const db = useSQLiteContext();
  const { t } = useI18n();
  const { user, profile, updateProfile, touch } = useApp();
  const today = isoDate();

  const data = useData(async (database, userId) => {
    const [days, sessions] = await Promise.all([dailySince(database, userId, addDays(today, -6)), listSessions(database, userId, 20)]);
    return { days, sessions };
  }, today);

  if (!user || !data) return <Screen onBack={() => router.back()} title={t('steps_title')}>{null}</Screen>;

  const steps = data.days.find((d) => d.date === today)?.steps ?? 0;
  const workoutMinutes = Math.round(
    data.sessions.filter((s) => s.date === today).reduce((sum, s) => sum + s.duration_sec, 0) / 60
  );
  // Walking pace is roughly 100 steps a minute.
  const activeMinutes = workoutMinutes + Math.round(steps / 100);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { value: data.days.find((d) => d.date === date)?.steps ?? 0, label: shortDate(date).split(' ')[0] };
  });

  return (
    <Screen onBack={() => router.back()} title={t('steps_title')}>
      <Card>
        <View style={{ alignItems: 'center' }}>
          <Ring value={steps / profile.stepGoal} size={170} color="steps">
            <Ionicons name="footsteps" size={24} color={c.steps} />
            <Txt variant="title">{steps.toLocaleString()}</Txt>
            <Txt variant="small" color="dim">
              / {profile.stepGoal.toLocaleString()}
            </Txt>
          </Ring>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {[
            { label: t('distance'), value: `${stepDistanceKm(steps, profile.heightCm).toFixed(1)} ${t('km')}` },
            { label: t('active_min'), value: String(activeMinutes) },
            { label: t('kcal_est'), value: String(stepCalories(steps, profile.weightKg)) },
          ].map((stat) => (
            <View key={stat.label} style={{ flex: 1, alignItems: 'center' }}>
              <Txt variant="h2">{stat.value}</Txt>
              <Txt variant="tiny" color="dim" center>
                {stat.label}
              </Txt>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <Stepper
          big
          label={t('enter_steps')}
          value={steps}
          step={500}
          max={100000}
          onChange={async (value) => {
            await setSteps(db, user.id, today, value);
            touch();
          }}
        />
        <View style={styles.row}>
          <Ionicons name="information-circle" size={16} color={c.dim} />
          <Txt variant="small" color="dim" style={{ flex: 1 }}>
            {t(Platform.OS === 'web' ? 'steps_manual' : 'steps_live')} {Platform.OS !== 'web' && t('steps_manual')}
          </Txt>
        </View>
      </Card>

      <Section title={t('last_7_days')} />
      <Card>
        <Bars points={week} color="steps" goal={profile.stepGoal} />
      </Card>

      <Section title={t('daily_goals')} />
      <Card>
        <Stepper
          label={t('step_goal')}
          value={profile.stepGoal}
          step={500}
          min={1000}
          max={50000}
          onChange={(stepGoal) => updateProfile({ stepGoal })}
        />
        <Stepper
          label={t('water_goal')}
          value={profile.waterGoalMl}
          step={250}
          min={500}
          max={8000}
          unit={t('ml')}
          onChange={(waterGoalMl) => updateProfile({ waterGoalMl })}
        />
      </Card>
    </Screen>
  );
}
