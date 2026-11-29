import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Bar, Button, Card, Chip, Empty, Field, IconButton, Screen, Section, Sheet, Stepper, styles, Txt, type IconName } from '@/components/ui';
import { Space, useColors } from '@/constants/theme';
import { EXERCISES } from '@/data/exercises';
import { addGoal, deleteGoal, getDaily, listBodyLogs, listGoals, listSessions, loggedSets, setGoalDone, type GoalKind, type GoalRow } from '@/db/repo';
import { isoDate, weekStart } from '@/domain/dates';
import { totalWorkouts } from '@/domain/plan';
import { personalRecords, weekStreak } from '@/domain/stats';
import { useI18n, type StringKey } from '@/i18n';
import { useApp, useData } from '@/state/app';

const KINDS: { id: GoalKind; icon: IconName }[] = [
  { id: 'weight', icon: 'scale' },
  { id: 'strength', icon: 'barbell' },
  { id: 'program', icon: 'calendar' },
  { id: 'steps', icon: 'footsteps' },
  { id: 'frequency', icon: 'repeat' },
  { id: 'custom', icon: 'create' },
];

const LIFTS = EXERCISES.filter((e) => e.weighted && e.compound);

export default function GoalsScreen() {
  const c = useColors();
  const db = useSQLiteContext();
  const { t, ex: text } = useI18n();
  const { user, profile, stored, completed, touch } = useApp();
  const today = isoDate();
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<GoalKind>('weight');
  const [target, setTarget] = useState(profile.targetWeightKg);
  const [lift, setLift] = useState(LIFTS[0].id);
  const [title, setTitle] = useState('');

  const data = useData(async (database, userId) => {
    const [goals, sessions, sets, body, daily] = await Promise.all([
      listGoals(database, userId),
      listSessions(database, userId),
      loggedSets(database, userId),
      listBodyLogs(database, userId),
      getDaily(database, userId, today),
    ]);
    return { goals, sessions, sets, body, daily };
  }, today);

  if (!user || !data) return <Screen onBack={() => router.back()} title={t('goals')}>{null}</Screen>;

  const dates = data.sessions.map((s) => s.date);
  const weightNow = [...data.body].reverse().find((b) => b.weight !== null)?.weight ?? profile.weightKg;
  const records = personalRecords(data.sets);
  const programTotal = stored ? totalWorkouts(stored.program) : 0;
  const weekDone = dates.filter((d) => d >= weekStart(today)).length;
  const totalVolume = data.sessions.reduce((sum, s) => sum + s.volume, 0);

  /** Current value, share complete and a label for each kind of goal. */
  const measure = (g: GoalRow): { ratio: number; label: string } => {
    switch (g.kind) {
      case 'weight': {
        const span = Math.abs(g.start - g.target);
        const moved = (g.start - weightNow) * Math.sign(g.start - g.target);
        return { ratio: span === 0 ? 1 : moved / span, label: `${weightNow} / ${g.target} ${t('kg')}` };
      }
      case 'strength': {
        const best = records.find((r) => r.exerciseId === g.exercise_id && r.unit === 'kg')?.value ?? 0;
        return { ratio: best / g.target, label: `${best} / ${g.target} ${t('kg')}` };
      }
      case 'program':
        return { ratio: programTotal ? completed.size / programTotal : 0, label: `${completed.size} / ${programTotal}` };
      case 'steps':
        return { ratio: data.daily.steps / g.target, label: `${data.daily.steps.toLocaleString()} / ${g.target.toLocaleString()}` };
      case 'frequency':
        return { ratio: weekDone / g.target, label: `${weekDone} / ${g.target}` };
      default:
        return { ratio: g.done_at ? 1 : 0, label: '' };
    }
  };

  const goalTitle = (g: GoalRow) =>
    g.kind === 'custom' ? g.title : g.kind === 'strength' && g.exercise_id ? `${t('gk_strength')}: ${text(g.exercise_id).name}` : t(`gk_${g.kind}`);

  const defaults: Record<GoalKind, number> = {
    weight: profile.targetWeightKg,
    strength: 60,
    program: programTotal,
    steps: profile.stepGoal,
    frequency: profile.daysPerWeek,
    custom: 1,
  };
  const pickKind = (next: GoalKind) => {
    setKind(next);
    setTarget(defaults[next]);
  };

  const create = async () => {
    await addGoal(db, user.id, {
      kind,
      title: title.trim(),
      exercise_id: kind === 'strength' ? lift : null,
      target,
      start: kind === 'weight' ? weightNow : 0,
    });
    touch();
    setTitle('');
    setAdding(false);
  };

  const achievements: { label: StringKey; icon: IconName; earned: boolean }[] = [
    { label: 'ach_first', icon: 'play', earned: dates.length >= 1 },
    { label: 'ach_5', icon: 'ribbon', earned: dates.length >= 5 },
    { label: 'ach_25', icon: 'medal', earned: dates.length >= 25 },
    { label: 'ach_50', icon: 'trophy', earned: dates.length >= 50 },
    { label: 'ach_streak4', icon: 'flame', earned: weekStreak(dates, profile.daysPerWeek, today) >= 4 },
    { label: 'ach_pr', icon: 'trending-up', earned: records.some((r) => r.previous !== null && r.value > r.previous) },
    { label: 'ach_program', icon: 'flag', earned: programTotal > 0 && completed.size >= programTotal },
    { label: 'ach_10t', icon: 'barbell', earned: totalVolume >= 10000 },
  ];

  return (
    <Screen onBack={() => router.back()} title={t('goals')} right={<IconButton icon="add" color="primary" onPress={() => setAdding(true)} />}>
      {data.goals.length === 0 ? (
        <Empty icon="flag" text={t('no_goals')} />
      ) : (
        data.goals.map((g) => {
          const { ratio, label } = measure(g);
          const complete = g.done_at !== null || ratio >= 1;
          return (
            <Card key={g.id} style={complete ? { borderColor: c.success } : undefined}>
              <View style={styles.row}>
                <Ionicons
                  name={complete ? 'checkmark-circle' : (KINDS.find((k) => k.id === g.kind)?.icon ?? 'flag')}
                  size={24}
                  color={complete ? c.success : c.primary}
                />
                <View style={{ flex: 1 }}>
                  <Txt variant="h3">{goalTitle(g)}</Txt>
                  {label !== '' && (
                    <Txt variant="small" color="dim">
                      {label}
                    </Txt>
                  )}
                </View>
                <IconButton
                  icon="trash"
                  color="dim"
                  onPress={async () => {
                    await deleteGoal(db, g.id);
                    touch();
                  }}
                />
              </View>
              <Bar value={ratio} color={complete ? 'success' : 'primary'} />
              {g.kind === 'custom' && (
                <Button
                  variant="secondary"
                  icon={g.done_at ? 'refresh' : 'checkmark'}
                  label={t(g.done_at ? 'undo' : 'mark_done')}
                  onPress={async () => {
                    await setGoalDone(db, g.id, g.done_at === null);
                    touch();
                  }}
                />
              )}
            </Card>
          );
        })
      )}
      <Button icon="add" label={t('add_goal')} onPress={() => setAdding(true)} />

      <Section title={t('achievements')} />
      <View style={styles.wrap}>
        {achievements.map((a) => (
          <View
            key={a.label}
            style={{
              width: '47%',
              flexGrow: 1,
              alignItems: 'center',
              gap: Space.xs,
              padding: Space.md,
              borderRadius: 16,
              backgroundColor: a.earned ? c.primarySoft : c.cardAlt,
              opacity: a.earned ? 1 : 0.55,
            }}>
            <Ionicons name={a.earned ? a.icon : 'lock-closed'} size={26} color={a.earned ? c.primary : c.dim} />
            <Txt variant="small" bold center>
              {t(a.label)}
            </Txt>
          </View>
        ))}
      </View>

      <Sheet visible={adding} onClose={() => setAdding(false)} title={t('add_goal')}>
        <View style={styles.wrap}>
          {KINDS.map((k) => (
            <Chip key={k.id} icon={k.icon} label={t(`gk_${k.id}`)} selected={kind === k.id} onPress={() => pickKind(k.id)} />
          ))}
        </View>
        {kind === 'custom' && <Field label={t('goal_title_ph')} value={title} onChangeText={setTitle} />}
        {kind === 'strength' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.sm }}>
            {LIFTS.map((e) => (
              <Chip key={e.id} label={text(e.id).name} selected={lift === e.id} onPress={() => setLift(e.id)} />
            ))}
          </ScrollView>
        )}
        {(kind === 'weight' || kind === 'strength') && (
          <Stepper big label={t('target')} value={target} onChange={setTarget} step={kind === 'weight' ? 0.5 : 2.5} min={1} max={500} unit={t('kg')} />
        )}
        {kind === 'steps' && <Stepper big label={t('target')} value={target} onChange={setTarget} step={500} min={1000} max={50000} />}
        {kind === 'frequency' && <Stepper big label={t('target')} value={target} onChange={setTarget} min={1} max={7} />}
        <Button big icon="checkmark" label={t('save')} onPress={create} disabled={kind === 'custom' && !title.trim()} />
      </Sheet>
    </Screen>
  );
}
