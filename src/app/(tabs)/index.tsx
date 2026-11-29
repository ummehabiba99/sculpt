import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useEffectEvent } from 'react';
import { Pressable, View } from 'react-native';

import { UpgradeCard } from '@/components/coach';
import { ExerciseFigure } from '@/components/exercise-animation';
import { insightIcon, insightText } from '@/components/insight-text';
import { Bar, Button, Card, Chip, Ring, Screen, Section, styles, Txt, type IconName } from '@/components/ui';
import { useColors, type ColorName } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/data/exercises';
import { addWater, getDaily, listBodyLogs, listSessions, loggedSets, mealsOn } from '@/db/repo';
import { reviewCalories, strengthDipped, type CalorieReview } from '@/domain/adapt';
import { addDays, daysBetween, isoDate, weekStart } from '@/domain/dates';
import { buildInsights } from '@/domain/insights';
import { PROTEIN_FOCUS, todaysTargets } from '@/domain/nutrition';
import { applyDeload, nextWorkout, totalWorkouts } from '@/domain/plan';
import { muscleCoverage, personalRecords, weekStreak } from '@/domain/stats';
import { useI18n } from '@/i18n';
import { useApp, useData } from '@/state/app';

interface TileProps {
  icon: IconName;
  color: ColorName;
  label: string;
  value: string;
  progress: number;
  onPress: () => void;
}

function Tile({ icon, color, label, value, progress, onPress }: TileProps) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: 1, alignItems: 'center', gap: 6 }, pressed && styles.pressed]}>
      <Ring value={progress} color={color} size={62}>
        <Ionicons name={icon} size={22} color={c[color]} />
      </Ring>
      <Txt variant="small" bold>
        {value}
      </Txt>
      <Txt variant="tiny" color="dim">
        {label}
      </Txt>
    </Pressable>
  );
}

export default function TodayScreen() {
  const c = useColors();
  const db = useSQLiteContext();
  const { t, ex } = useI18n();
  const { user, profile, stored, completed, touch, updateProfile, replaceProgram } = useApp();
  const today = isoDate();

  const data = useData(async (database, userId) => {
    const [daily, meals, sessions, recentSets, allSets, body] = await Promise.all([
      getDaily(database, userId, today),
      mealsOn(database, userId, today),
      listSessions(database, userId),
      loggedSets(database, userId, addDays(today, -6)),
      loggedSets(database, userId),
      listBodyLogs(database, userId),
    ]);
    return { daily, meals, sessions, recentSets, allSets, body };
  }, today);

  // Two-week calorie review: runs when the screen has fresh body data and a review is due.
  const saveReview = useEffectEvent((review: CalorieReview) => {
    updateProfile(review);
  });
  const body = data?.body;
  useEffect(() => {
    if (!body) return;
    const review = reviewCalories(profile, body, today);
    if (review) saveReview(review);
  }, [body, profile, today]);

  if (!user || !data) return <Screen>{null}</Screen>;

  const program = stored?.program ?? null;
  const next = program ? nextWorkout(program, completed) : null;
  const nextDay = next && program ? program.weeks[next.week - 1].days[next.day] : null;
  const nextWeek = next && program ? program.weeks[next.week - 1] : null;
  const total = program ? totalWorkouts(program) : 0;

  const dates = data.sessions.map((s) => s.date);
  const doneToday = dates.includes(today);
  const weekDone = dates.filter((d) => d >= weekStart(today)).length;
  const streak = weekStreak(dates, profile.daysPerWeek, today);

  const weightNow = [...data.body].reverse().find((b) => b.weight !== null)?.weight ?? profile.weightKg;
  const { targets } = todaysTargets(profile, data.body, today, doneToday);
  const eaten = data.meals.reduce(
    (sum, m) => ({ calories: sum.calories + m.calories, protein: sum.protein + m.protein }),
    { calories: 0, protein: 0 }
  );

  const insights = buildInsights({
    program,
    completed,
    daysPerWeek: profile.daysPerWeek,
    weekDone,
    totalSessions: data.sessions.length,
    daysSinceLast: dates.length ? daysBetween(dates[0], today) : null,
    coverage: muscleCoverage(data.recentSets),
    records: personalRecords(data.allSets),
    recordsSince: addDays(today, -14),
    proteinEaten: eaten.protein,
    proteinTarget: targets.protein,
    proteinFocus: PROTEIN_FOCUS.includes(profile.goal),
    hour: new Date().getHours(),
    streakWeeks: streak,
    calorieChange:
      profile.calorieReason && profile.calorieReviewedOn && daysBetween(profile.calorieReviewedOn, today) <= 7
        ? profile.calorieReason
        : null,
  });

  // Early deload: offered when strength dips two sessions running during a build week.
  const lastSessionId = data.sessions[0]?.id ?? null;
  const deloadSessions = new Set(
    data.sessions.filter((s) => s.week !== null && program?.weeks[s.week - 1]?.kind === 'deload').map((s) => s.id)
  );
  const previousWeek = nextWeek && program ? program.weeks[nextWeek.week - 2] : undefined;
  const offerDeload =
    program !== null &&
    nextWeek !== null &&
    nextWeek.kind === 'build' &&
    previousWeek?.kind !== 'deload' &&
    lastSessionId !== profile.deloadDeclinedAt &&
    strengthDipped(program, data.allSets, deloadSessions);
  const startDeload = async () => {
    if (program && nextWeek) await replaceProgram(applyDeload(program, nextWeek.week));
  };

  const start = () => next && router.push({ pathname: '/workout', params: { week: next.week, day: next.day } });
  const quickWater = async () => {
    await addWater(db, user.id, today, 250);
    touch();
  };

  return (
    <Screen title={t('hello', { name: user.name.split(' ')[0] })} subtitle={t('app_tagline')}>
      <UpgradeCard />

      {offerDeload && (
        <Card style={{ borderColor: c.water }}>
          <View style={styles.row}>
            <Ionicons name="battery-half" size={22} color={c.water} />
            <Txt variant="h3" style={{ flex: 1 }}>
              {t('deload_offer_title')}
            </Txt>
          </View>
          <Txt variant="small">{t('deload_offer_body')}</Txt>
          <View style={styles.row}>
            <Button
              variant="secondary"
              label={t('deload_offer_no')}
              onPress={() => updateProfile({ deloadDeclinedAt: lastSessionId })}
              style={{ flex: 1 }}
            />
            <Button icon="bed" label={t('deload_offer_yes')} onPress={startDeload} style={{ flex: 2 }} />
          </View>
        </Card>
      )}

      {/* Today's workout */}
      {nextDay && nextWeek ? (
        <Card style={{ backgroundColor: c.primarySoft, borderColor: c.primary }}>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="tiny" color="primary">
                {t(doneToday ? 'up_next' : 'todays_workout').toUpperCase()} · {t('plan_week_n', { n: nextWeek.week })}
              </Txt>
              <Txt variant="h2">{t(`day_${nextDay.kind}`)}</Txt>
              <Txt variant="small" color="dim">
                {t('exercises_n', { n: nextDay.exercises.length })} · {t('est_minutes', { n: nextDay.estMinutes })}
              </Txt>
            </View>
            <ExerciseFigure anim={EXERCISE_BY_ID[nextDay.exercises[0].exerciseId]?.anim ?? 'squat'} width={76} />
          </View>
          <View style={styles.wrap}>
            {nextDay.muscles.map((m) => (
              <Chip key={m} label={t(`m_${m}`)} />
            ))}
          </View>
          <View style={{ gap: 4 }}>
            {nextDay.exercises.map((p) => (
              <View key={p.exerciseId} style={[styles.row, { justifyContent: 'space-between' }]}>
                <Txt variant="small" style={{ flex: 1 }}>
                  {ex(p.exerciseId).name}
                </Txt>
                <Txt variant="small" color="dim">
                  {p.sets} × {p.min}–{p.max} {EXERCISE_BY_ID[p.exerciseId]?.unit === 'seconds' ? t('sec') : ''}
                </Txt>
              </View>
            ))}
          </View>
          {doneToday && (
            <View style={styles.row}>
              <Ionicons name="checkmark-circle" size={18} color={c.success} />
              <Txt variant="small" style={{ flex: 1 }}>
                {t('workout_done_today')}
              </Txt>
            </View>
          )}
          <Button
            big={!doneToday}
            variant={doneToday ? 'secondary' : 'primary'}
            icon="play"
            label={t(doneToday ? 'train_again' : 'start_workout')}
            onPress={start}
          />
        </Card>
      ) : (
        <Card>
          <View style={styles.row}>
            <Ionicons name="trophy" size={30} color={c.warn} />
            <View style={{ flex: 1 }}>
              <Txt variant="h2">{t('program_complete')}</Txt>
              <Txt variant="small" color="dim">
                {t('program_complete_sub')}
              </Txt>
            </View>
          </View>
          <Button label={t('new_plan')} icon="sparkles" onPress={() => router.push('/plan-setup')} />
        </Card>
      )}

      {/* Today's progress */}
      <Section title={t('todays_progress')} />
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Tile
            icon="footsteps"
            color="steps"
            label={t('steps')}
            value={data.daily.steps.toLocaleString()}
            progress={data.daily.steps / profile.stepGoal}
            onPress={() => router.push('/activity')}
          />
          <Tile
            icon="water"
            color="water"
            label={t('water')}
            value={`${(data.daily.water_ml / 1000).toFixed(1)} L`}
            progress={data.daily.water_ml / profile.waterGoalMl}
            onPress={quickWater}
          />
          <Tile
            icon="egg"
            color="protein"
            label={t('protein')}
            value={`${Math.round(eaten.protein)} ${t('g')}`}
            progress={eaten.protein / targets.protein}
            onPress={() => router.push('/nutrition')}
          />
          <Tile
            icon="flame"
            color="warn"
            label={t('calories')}
            value={String(Math.round(eaten.calories))}
            progress={eaten.calories / targets.calories}
            onPress={() => router.push('/nutrition')}
          />
          <Tile
            icon="barbell"
            color="primary"
            label={t('workout')}
            value={doneToday ? '✓' : '—'}
            progress={doneToday ? 1 : 0}
            onPress={() => router.push('/plan')}
          />
        </View>
      </Card>

      {/* Trainer notes */}
      <Section title={t('trainer_says')} />
      <Card>
        {insights.map((insight, i) => (
          <View key={i} style={[styles.row, { alignItems: 'flex-start' }]}>
            <Ionicons name={insightIcon(insight)} size={20} color={c.primary} />
            <Txt style={{ flex: 1 }}>{insightText(insight, t, ex)}</Txt>
          </View>
        ))}
      </Card>

      {/* Overall progress */}
      <Section title={t('overall_progress')} action={t('see_all')} onAction={() => router.push('/progress')} />
      <Card onPress={() => router.push('/body')}>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1 }}>
            <Txt variant="tiny" color="dim">
              {t('current_weight').toUpperCase()}
            </Txt>
            <Txt variant="h2">
              {weightNow} {t('kg')}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="tiny" color="dim">
              {t('target_weight').toUpperCase()}
            </Txt>
            <Txt variant="h2">
              {profile.targetWeightKg} {t('kg')}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="tiny" color="dim">
              {t('streak').toUpperCase()}
            </Txt>
            <View style={[styles.row, { gap: 4 }]}>
              <Ionicons name="flame" size={20} color={streak > 0 ? c.primary : c.dim} />
              <Txt variant="h2">{t('streak_weeks', { n: streak })}</Txt>
            </View>
          </View>
        </View>
        {program && (
          <View style={{ gap: 6 }}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Txt variant="small" color="dim">
                {t('program_progress')}
                {nextWeek ? ` · ${t('phase_n', { n: nextWeek.phase })}` : ''}
              </Txt>
              <Txt variant="small" bold>
                {completed.size} / {total}
              </Txt>
            </View>
            <Bar value={total ? completed.size / total : 0} />
          </View>
        )}
      </Card>
    </Screen>
  );
}
