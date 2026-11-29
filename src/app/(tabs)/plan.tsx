import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { GuideLine, Tips, UpgradeCard, WeekPreview } from '@/components/coach';
import { confirm } from '@/components/confirm';
import { Bar, Button, Card, Chip, Empty, Screen, Section, styles, Tag, Txt } from '@/components/ui';
import { Space, useColors } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/data/exercises';
import { weeklyCardio } from '@/domain/coach';
import { nextWorkout, totalWorkouts, workoutKey } from '@/domain/plan';
import type { Profile } from '@/domain/types';
import { useI18n } from '@/i18n';
import { useApp } from '@/state/app';

const DAY_OPTIONS: Profile['daysPerWeek'][] = [3, 4, 5, 6];
const range = ([low, high]: [number, number]) => (low === high ? String(low) : `${low}–${high}`);

export default function PlanScreen() {
  const c = useColors();
  const { t, ex: text } = useI18n();
  const { stored, completed, profile, createPlan } = useApp();
  const program = stored?.program;
  const next = program ? nextWorkout(program, completed) : null;
  const [openWeek, setOpenWeek] = useState<number | null>(null);
  const [openDay, setOpenDay] = useState<string | null>(null);

  const [switching, setSwitching] = useState(false);

  const shownWeek = openWeek ?? next?.week ?? 1;
  const total = program ? totalWorkouts(program) : 0;
  const cardio = weeklyCardio(profile);

  const switchDays = async (daysPerWeek: Profile['daysPerWeek']) => {
    if (daysPerWeek === profile.daysPerWeek || switching) return;
    const ok = await confirm({
      title: t('days_switch_title', { n: daysPerWeek }),
      body: t('days_switch_body', { n: daysPerWeek }),
      confirm: t('days_switch_ok'),
      cancel: t('cancel'),
    });
    if (!ok) return;
    setSwitching(true);
    await createPlan({ ...profile, daysPerWeek });
    setOpenWeek(null);
    setOpenDay(null);
    setSwitching(false);
  };

  return (
    <Screen title={t('plan_title')} subtitle={`${t(`goal_${profile.goal}`)} · ${t(`level_${profile.level}`)}`}>
      <UpgradeCard />
      <View style={styles.row}>
        <Button variant="secondary" icon="library" label={t('exercise_library')} onPress={() => router.push('/exercises')} style={{ flex: 1 }} />
        <Button variant="secondary" icon="options" label={t('change_plan')} onPress={() => router.push('/plan-setup')} style={{ flex: 1 }} />
      </View>

      <Card>
        <Txt variant="tiny" color="dim">
          {t('training_days').toUpperCase()}
        </Txt>
        <View style={styles.wrap}>
          {DAY_OPTIONS.map((n) => (
            <Chip key={n} label={String(n)} selected={profile.daysPerWeek === n} onPress={() => switchDays(n)} />
          ))}
        </View>
        <WeekPreview profile={profile} />
      </Card>

      <Section title={t('weekly_guide')} />
      <Card>
        <GuideLine icon="footsteps" color="steps" text={t('guide_steps', { n: profile.stepGoal.toLocaleString() })} />
        {cardio.finishers > 0 && <GuideLine icon="flash" color="warn" text={t('guide_finishers', { n: cardio.finishers })} />}
        {cardio.circuits > 0 && <GuideLine icon="repeat" color="primary" text={t('guide_circuits', { n: cardio.circuits })} />}
        <GuideLine
          icon="bicycle"
          color="water"
          text={t('guide_easy', { sessions: range(cardio.easySessions), minutes: range(cardio.easyMinutes) })}
        />
        <GuideLine icon="bed" color="protein" text={t('guide_rest_day')} />
      </Card>

      {!program ? (
        <Empty icon="calendar" text={t('program_complete_sub')} />
      ) : (
        <>
          <Card>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Txt variant="h3">{t('weeks_n', { n: program.weeks.length })}</Txt>
              <Txt bold>
                {completed.size} / {total}
              </Txt>
            </View>
            <Bar value={total ? completed.size / total : 0} />
          </Card>

          {program.weeks.map((week) => {
            const doneCount = week.days.filter((_, day) => completed.has(workoutKey(week.week, day))).length;
            const isOpen = week.week === shownWeek;
            return (
              <Card key={week.week} style={isOpen ? { borderColor: c.primary } : undefined}>
                <Pressable onPress={() => setOpenWeek(week.week)} style={styles.row}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Txt variant="h3">{t('plan_week_n', { n: week.week })}</Txt>
                    <View style={styles.wrap}>
                      <Tag label={t('phase_n', { n: week.phase })} />
                      <Tag label={t(`wk_${week.kind}`)} color={week.kind === 'deload' ? 'water' : week.kind === 'peak' ? 'warn' : 'dim'} />
                    </View>
                  </View>
                  <Txt variant="small" color={doneCount === week.days.length ? 'success' : 'dim'} bold>
                    {doneCount} / {week.days.length}
                  </Txt>
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={c.dim} />
                </Pressable>

                {isOpen &&
                  week.days.map((day, dayIndex) => {
                    const key = workoutKey(week.week, dayIndex);
                    const isDone = completed.has(key);
                    const isNext = next?.week === week.week && next.day === dayIndex;
                    const expanded = openDay === key;
                    return (
                      <View key={key} style={{ gap: Space.sm, borderTopWidth: 1, borderTopColor: c.border, paddingTop: Space.md }}>
                        <Pressable onPress={() => setOpenDay(expanded ? null : key)} style={styles.row}>
                          <Ionicons
                            name={isDone ? 'checkmark-circle' : isNext ? 'play-circle' : 'ellipse-outline'}
                            size={24}
                            color={isDone ? c.success : isNext ? c.primary : c.border}
                          />
                          <View style={{ flex: 1 }}>
                            <Txt bold>{t(`day_${day.kind}`)}</Txt>
                            <Txt variant="small" color="dim">
                              {t('exercises_n', { n: day.exercises.length })} · {t('est_minutes', { n: day.estMinutes })}
                              {isDone ? ` · ${t('completed')}` : isNext ? ` · ${t('current')}` : ''}
                            </Txt>
                          </View>
                          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={c.dim} />
                        </Pressable>
                        {expanded && (
                          <View style={{ gap: Space.sm }}>
                            {day.circuit && (
                              <View style={{ gap: 4 }}>
                                <Tag label={t('circuit_n', { n: day.circuit.rounds })} color="primary" />
                                <Txt variant="small" color="dim">
                                  {t('circuit_how')}
                                </Txt>
                              </View>
                            )}
                            <View style={styles.wrap}>
                              {day.muscles.map((m) => (
                                <Chip key={m} label={t(`m_${m}`)} />
                              ))}
                            </View>
                            {day.exercises.map((p) => (
                              <Pressable
                                key={p.exerciseId}
                                onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: p.exerciseId } })}
                                style={[styles.row, { justifyContent: 'space-between' }]}>
                                <Txt variant="small" color="primary" style={{ flex: 1 }}>
                                  {text(p.exerciseId).name}
                                </Txt>
                                <Txt variant="small" color="dim">
                                  {p.sets} × {p.min}–{p.max} {EXERCISE_BY_ID[p.exerciseId]?.unit === 'seconds' ? t('sec') : ''}
                                </Txt>
                              </Pressable>
                            ))}
                            <Button
                              variant={isNext ? 'primary' : 'secondary'}
                              icon="play"
                              label={t('start_workout')}
                              onPress={() => router.push({ pathname: '/workout', params: { week: week.week, day: dayIndex } })}
                            />
                          </View>
                        )}
                      </View>
                    );
                  })}
              </Card>
            );
          })}
        </>
      )}

      <Section title={t('coach_tips')} />
      <Tips keys={['tip_train_1', 'tip_train_2', 'tip_train_3', 'tip_train_4', 'tip_train_5', 'tip_train_6']} />
    </Screen>
  );
}
