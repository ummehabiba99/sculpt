import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, Vibration, View } from 'react-native';

import { confirm, notify } from '@/components/confirm';
import { ExerciseAnimation, ExerciseFigure } from '@/components/exercise-animation';
import { ExerciseGuide } from '@/components/exercise-guide';
import { Bar, Button, Card, Chip, Empty, Field, IconButton, Ring, Screen, Sheet, Stepper, styles, Tag, Txt } from '@/components/ui';
import { Space, useColors } from '@/constants/theme';
import { alternativesFor, canDo, EXERCISE_BY_ID } from '@/data/exercises';
import { lastSetsFor, loggedSets, saveSession } from '@/db/repo';
import { workoutCalories } from '@/domain/nutrition';
import { availableEquipment, suggestWeight, swapExercise } from '@/domain/plan';
import { personalRecords, setVolume } from '@/domain/stats';
import type { PlanDay, SetLog } from '@/domain/types';
import { useI18n } from '@/i18n';
import { useApp } from '@/state/app';
import { formatClock, useCountdown } from '@/state/countdown';

type Mode = 'work' | 'rest' | 'summary';

interface Summary {
  durationSec: number;
  records: { exerciseId: string; value: number; unit: 'kg' | 'reps' | 'seconds' }[];
}

export default function WorkoutScreen() {
  const c = useColors();
  const db = useSQLiteContext();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const { t, ex: text } = useI18n();
  const { user, profile, stored, replaceProgram, touch } = useApp();
  const params = useLocalSearchParams<{ week: string; day: string }>();
  const week = Number(params.week);
  const dayIndex = Number(params.day);
  const planWeek = stored?.program.weeks[week - 1];
  const planDay = planWeek?.days[dayIndex];
  const deload = planWeek?.kind === 'deload';

  const [index, setIndex] = useState(0);
  const [logs, setLogs] = useState<SetLog[]>([]);
  const [history, setHistory] = useState<{ exerciseId: string; sets: { weight: number; reps: number }[] } | null>(null);
  const [edits, setEdits] = useState<{ exerciseId: string; weight?: number; amount?: number } | null>(null);
  const [mode, setMode] = useState<Mode>('work');
  const [restTotal, setRestTotal] = useState(0);
  /** True while resting between circuit rounds rather than between sets. */
  const [roundBreak, setRoundBreak] = useState(false);
  const [sheet, setSheet] = useState<'guide' | 'swap' | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const leaving = useRef(false);

  const plan = planDay?.exercises[index];
  const exercise = plan ? EXERCISE_BY_ID[plan.exerciseId] : undefined;
  const setsDone = plan ? logs.filter((l) => l.exerciseId === plan.exerciseId && !l.skipped).length : 0;
  const done = logs.filter((l) => !l.skipped && l.reps > 0);

  // What the user lifted last time, for whichever exercise is on screen.
  const currentId = plan?.exerciseId;
  const userId = user?.id;
  useEffect(() => {
    if (currentId === undefined || userId === undefined) return;
    let live = true;
    lastSetsFor(db, userId, currentId).then((sets) => {
      if (live) setHistory({ exerciseId: currentId, sets });
    });
    return () => {
      live = false;
    };
  }, [db, userId, currentId]);

  // Inputs start from last time's numbers and keep the user's changes until the exercise changes.
  const last = history && history.exerciseId === currentId ? history.sets : [];
  const suggestion = plan && exercise ? suggestWeight(exercise, plan, last, deload) : null;
  const mine = edits && edits.exerciseId === currentId ? edits : null;
  // Circuits come back to each exercise every round, so start from what was just done.
  const thisSession = [...logs].reverse().find((l) => l.exerciseId === currentId && !l.skipped);
  const weight = mine?.weight ?? thisSession?.weight ?? suggestion?.weight ?? 0;
  const amount = mine?.amount ?? thisSession?.reps ?? (plan ? (exercise?.unit === 'seconds' ? plan.max : plan.min) : 0);
  const edit = (patch: { weight?: number; amount?: number }) => {
    if (currentId !== undefined) setEdits({ ...mine, exerciseId: currentId, ...patch });
  };

  const rest = useCountdown(() => {
    Vibration.vibrate(400);
    setMode('work');
  });

  const finish = async (finalLogs: SetLog[]) => {
    const real = finalLogs.filter((l) => !l.skipped && l.reps > 0);
    if (!user || real.length === 0) return notify(t('nothing_logged'));
    rest.stop();
    const before = personalRecords(await loggedSets(db, user.id));
    const records: Summary['records'] = [];
    for (const id of new Set(real.map((l) => l.exerciseId))) {
      const best = before.find((r) => r.exerciseId === id);
      if (!best) continue;
      const mine = real.filter((l) => l.exerciseId === id);
      const value = Math.max(...mine.map((l) => (best.unit === 'kg' ? l.weight : l.reps)));
      if (value > best.value) records.push({ exerciseId: id, value, unit: best.unit });
    }
    setSummary({ durationSec: Math.round((Date.now() - startedAt) / 1000), records });
    setMode('summary');
  };

  const startRest = (seconds: number, betweenRounds = false) => {
    setRestTotal(seconds);
    setRoundBreak(betweenRounds);
    setMode('rest');
    rest.start(seconds);
  };

  // A circuit visits every exercise once per round, so the next one is the next exercise with sets left.
  const advanceCircuit = (nextLogs: SetLog[], circuit: NonNullable<PlanDay['circuit']>, restSec: number) => {
    if (!planDay) return;
    setLogs(nextLogs);
    const hasSetsLeft = (i: number) => {
      const p = planDay.exercises[i];
      const mine = nextLogs.filter((l) => l.exerciseId === p.exerciseId);
      return !mine.some((l) => l.skipped) && mine.length < p.sets;
    };
    const count = planDay.exercises.length;
    for (let step = 1; step <= count; step++) {
      const next = (index + step) % count;
      if (!hasSetsLeft(next)) continue;
      setIndex(next);
      const newRound = next <= index;
      const pause = newRound ? circuit.roundRestSec : restSec;
      if (pause > 0) startRest(pause, newRound);
      return;
    }
    return finish(nextLogs);
  };

  const advance = (nextLogs: SetLog[], finishedExercise: boolean, restSec: number) => {
    if (!planDay) return;
    if (planDay.circuit) return advanceCircuit(nextLogs, planDay.circuit, restSec);
    setLogs(nextLogs);
    if (!finishedExercise) {
      startRest(restSec);
      return;
    }
    if (index + 1 >= planDay.exercises.length) return finish(nextLogs);
    setIndex(index + 1);
    if (restSec > 0) startRest(restSec);
  };

  const recordSet = () => {
    if (!plan || !exercise) return;
    const entry: SetLog = {
      exerciseId: plan.exerciseId,
      setIndex: setsDone,
      weight: exercise.weighted ? weight : 0,
      reps: amount,
      skipped: false,
    };
    advance([...logs, entry], setsDone + 1 >= plan.sets, plan.restSec);
  };

  // Timed exercises count down, then log themselves.
  const hold = useCountdown(() => {
    Vibration.vibrate(400);
    recordSet();
  });

  const logSet = () => {
    hold.stop();
    recordSet();
  };

  const skipExercise = () => {
    if (!plan) return;
    hold.stop();
    const entry: SetLog = { exerciseId: plan.exerciseId, setIndex: setsDone, weight: 0, reps: 0, skipped: true };
    advance([...logs, entry], true, 0);
  };

  const swapTo = async (toId: string) => {
    if (!stored || !plan) return;
    setSheet(null);
    hold.stop();
    await replaceProgram(swapExercise(stored.program, plan.exerciseId, toId, week));
  };

  const save = async () => {
    if (!user || !planDay || !summary || !stored) return;
    setSaving(true);
    await saveSession(db, user.id, {
      programId: stored.id,
      week,
      day: dayIndex,
      title: t(`day_${planDay.kind}`),
      durationSec: summary.durationSec,
      calories: workoutCalories(profile.weightKg, summary.durationSec),
      notes: notes.trim(),
      sets: logs,
    });
    touch();
    leaving.current = true;
    router.back();
  };

  usePreventRemove(logs.length > 0, async ({ data }) => {
    if (leaving.current) return navigation.dispatch(data.action);
    const quit = await confirm({
      title: t('quit_workout'),
      body: t('quit_body'),
      confirm: t('quit'),
      cancel: t('keep_going'),
      destructive: true,
    });
    if (quit) navigation.dispatch(data.action);
  });

  if (!planDay || !plan || !exercise) {
    return (
      <Screen onBack={() => router.back()} title={t('workout')}>
        <Empty icon="barbell" text={t('no_data')} />
      </Screen>
    );
  }

  const name = text(plan.exerciseId).name;
  const isTimed = exercise.unit === 'seconds';
  const targetText = t(isTimed ? 'target_secs' : 'target_reps', { min: plan.min, max: plan.max });
  const lastText = last
    .map((s) => (exercise.weighted && s.weight > 0 ? `${s.weight}×${s.reps}` : String(s.reps)))
    .join(', ');
  const weightStep = exercise.equipment.includes('barbell') || exercise.equipment.includes('machine') ? 2.5 : 1;
  const animWidth = Math.min(width - Space.lg * 2, 300);
  const circuit = planDay.circuit;
  const setLabel = t(circuit ? 'round_n_of' : 'set_n_of', { n: Math.min(setsDone + 1, plan.sets), total: plan.sets });
  const progress = circuit
    ? planDay.exercises.reduce((sum, p) => {
        const mine = logs.filter((l) => l.exerciseId === p.exerciseId);
        return sum + (mine.some((l) => l.skipped) ? p.sets : mine.length);
      }, 0) / planDay.exercises.reduce((sum, p) => sum + p.sets, 0)
    : (index + setsDone / plan.sets) / planDay.exercises.length;

  // ----- Summary -----
  if (mode === 'summary' && summary) {
    return (
      <Screen
        title={t('workout_complete')}
        subtitle={t(`day_${planDay.kind}`)}
        footer={<Button big icon="checkmark" label={t('save_workout')} onPress={save} disabled={saving} />}>
        <Card>
          <View style={{ flexDirection: 'row' }}>
            {[
              { label: t('duration'), value: `${Math.max(1, Math.round(summary.durationSec / 60))} ${t('min')}` },
              { label: t('sets_done'), value: String(done.length) },
              { label: t('volume'), value: `${Math.round(setVolume(done))} ${t('kg')}` },
              { label: t('kcal_est'), value: String(workoutCalories(profile.weightKg, summary.durationSec)) },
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
        {summary.records.length > 0 && (
          <Card style={{ borderColor: c.warn }}>
            <View style={styles.row}>
              <Ionicons name="trophy" size={22} color={c.warn} />
              <Txt variant="h3">{t('new_prs')}</Txt>
            </View>
            {summary.records.map((r) => (
              <View key={r.exerciseId} style={[styles.row, { justifyContent: 'space-between' }]}>
                <Txt style={{ flex: 1 }}>{text(r.exerciseId).name}</Txt>
                <Txt bold>
                  {r.value} {t(r.unit === 'seconds' ? 'sec' : r.unit)}
                </Txt>
              </View>
            ))}
          </Card>
        )}
        <Card>
          <Field
            label={t('notes')}
            value={notes}
            onChangeText={setNotes}
            placeholder={t('notes_ph')}
            multiline
            style={{ minHeight: 80, paddingTop: Space.md, textAlignVertical: 'top' }}
          />
        </Card>
      </Screen>
    );
  }

  // ----- Rest -----
  if (mode === 'rest' && rest.left !== null) {
    return (
      <Screen scroll={false}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: Space.xl }}>
          <Txt variant="h2" color="dim">
            {t(roundBreak ? 'round_rest' : 'rest')}
          </Txt>
          <Ring value={rest.left / Math.max(restTotal, rest.left, 1)} size={220} color="water">
            <Txt style={{ fontSize: 64, fontWeight: '800', lineHeight: 72 }}>{formatClock(rest.left)}</Txt>
          </Ring>
          <View style={{ alignItems: 'center', gap: Space.sm }}>
            <Txt variant="h3" center>
              {t('next_up', { name })}
            </Txt>
            <Txt color="dim">
              {setLabel} · {targetText}
            </Txt>
            <ExerciseFigure anim={exercise.anim} width={96} />
          </View>
          <View style={[styles.row, { alignSelf: 'stretch' }]}>
            <Button variant="secondary" label={t('rest_add')} onPress={() => rest.add(15)} style={{ flex: 1 }} />
            <Button
              label={t('rest_skip')}
              icon="play-forward"
              style={{ flex: 2 }}
              onPress={() => {
                rest.stop();
                setMode('work');
              }}
            />
          </View>
        </View>
      </Screen>
    );
  }

  // ----- Work -----
  const alternatives = alternativesFor(plan.exerciseId, availableEquipment(profile), profile.limitations).filter(
    (alt) => !planDay.exercises.some((p) => p.exerciseId === alt.id)
  );

  return (
    <Screen
      footer={
        hold.left !== null ? (
          <Button big variant="secondary" icon="stop" label={formatClock(hold.left)} onPress={hold.stop} />
        ) : isTimed ? (
          <View style={styles.row}>
            <Button big icon="timer" label={formatClock(amount)} onPress={() => hold.start(amount)} style={{ flex: 2 }} />
            <Button big variant="secondary" icon="checkmark" label={t('log_set')} onPress={logSet} style={{ flex: 1 }} />
          </View>
        ) : (
          <Button big icon="checkmark" label={t('log_set')} onPress={logSet} />
        )
      }>
      <View style={styles.row}>
        <IconButton icon="close" onPress={() => router.back()} />
        <View style={{ flex: 1, gap: 4 }}>
          <Txt variant="tiny" color="dim">
            {t('exercise_n_of', { n: index + 1, total: planDay.exercises.length }).toUpperCase()}
          </Txt>
          <Bar value={progress} />
        </View>
        <Pressable
          hitSlop={10}
          onPress={() => {
            hold.stop();
            finish(logs);
          }}>
          <Txt variant="small" color="primary" bold>
            {t('finish_workout')}
          </Txt>
        </Pressable>
      </View>

      <View style={{ alignItems: 'center' }}>
        <ExerciseAnimation anim={exercise.anim} width={animWidth} />
      </View>

      <View style={{ gap: Space.sm }}>
        <Txt variant="title">{name}</Txt>
        <View style={styles.wrap}>
          {exercise.primary.map((m) => (
            <Chip key={m} label={t(`m_${m}`)} selected />
          ))}
          {exercise.secondary.slice(0, 2).map((m) => (
            <Chip key={m} label={t(`m_${m}`)} />
          ))}
        </View>
      </View>

      <View style={styles.row}>
        <Button variant="secondary" icon="information-circle" label={t('how_to')} onPress={() => setSheet('guide')} style={{ flex: 2 }} />
        <Button variant="secondary" icon="swap-horizontal" label={t('swap')} onPress={() => setSheet('swap')} style={{ flex: 1 }} />
      </View>

      <Card>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <Txt variant="h2">{setLabel}</Txt>
          <View style={{ alignItems: 'flex-end' }}>
            <Txt variant="tiny" color="dim">
              {t('target').toUpperCase()}
            </Txt>
            <Txt bold color="primary">
              {targetText}
            </Txt>
          </View>
        </View>
        {lastText !== '' && (
          <Txt variant="small" color="dim">
            {t('last_time', { text: lastText })}{' '}
            {suggestion &&
              t(suggestion.deload ? 'deload_weight' : suggestion.increased ? 'try_weight' : 'same_weight', {
                n: suggestion.weight,
              })}
          </Txt>
        )}
        {exercise.weighted && (
          <Stepper
            big
            label={t('weight_label')}
            value={weight}
            onChange={(value) => edit({ weight: value })}
            step={weightStep}
            max={500}
            unit={t('kg')}
          />
        )}
        <Stepper
          big
          label={t(isTimed ? 'seconds_label' : 'reps_label')}
          value={amount}
          onChange={(value) => edit({ amount: value })}
          step={isTimed ? 5 : 1}
          min={1}
          max={600}
        />
      </Card>

      <Button variant="ghost" icon="play-skip-forward" label={t('skip_exercise')} onPress={skipExercise} />

      <Sheet visible={sheet === 'guide'} onClose={() => setSheet(null)} title={name} subtitle={targetText}>
        <ExerciseGuide exerciseId={plan.exerciseId} />
      </Sheet>

      <Sheet visible={sheet === 'swap'} onClose={() => setSheet(null)} title={t('alt_title')} subtitle={t('alt_sub')}>
        {alternatives.map((alt) => {
          const missing = alt.equipment.filter((e) => e !== 'bodyweight' && !availableEquipment(profile).includes(e));
          return (
            <Card key={alt.id} onPress={() => swapTo(alt.id)} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <ExerciseFigure anim={alt.anim} width={64} />
              <View style={{ flex: 1, gap: 6 }}>
                <Txt variant="h3">{text(alt.id).name}</Txt>
                <View style={styles.wrap}>
                  {alt.difficulty === 1 && <Tag label={t('alt_beginner')} color="success" />}
                  {alt.stress.length === 0 && <Tag label={t('alt_gentle')} color="water" />}
                  {!canDo(alt, availableEquipment(profile)) && (
                    <Tag label={t('alt_needs', { items: missing.map((e) => t(`eq_${e}`)).join(', ') })} color="warn" />
                  )}
                </View>
              </View>
              <Ionicons name="swap-horizontal" size={20} color={c.primary} />
            </Card>
          );
        })}
        <Txt variant="small" color="dim" center>
          {t('alt_applies')}
        </Txt>
      </Sheet>
    </Screen>
  );
}
