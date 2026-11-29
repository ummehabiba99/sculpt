import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Bars, TrendChart } from '@/components/charts';
import { Bar, Card, Chip, Empty, RowItem, Screen, Section, styles, Txt } from '@/components/ui';
import { Space, type ColorName } from '@/constants/theme';
import { EXERCISE_BY_ID, MUSCLES } from '@/data/exercises';
import { listSessions, loggedSets } from '@/db/repo';
import { addDays, isoDate, shortDate } from '@/domain/dates';
import { coverageStatus, muscleCoverage, personalRecords, weeklyCounts, type CoverageStatus } from '@/domain/stats';
import { useI18n } from '@/i18n';
import { useApp, useData } from '@/state/app';

const STATUS_COLOR: Record<CoverageStatus, ColorName> = { none: 'danger', low: 'warn', good: 'success', high: 'protein' };

export default function ProgressScreen() {
  const { t, ex: text } = useI18n();
  const { profile } = useApp();
  const today = isoDate();
  const [picked, setPicked] = useState<string | null>(null);

  const data = useData(async (db, userId) => {
    const [sessions, sets] = await Promise.all([listSessions(db, userId), loggedSets(db, userId)]);
    return { sessions, sets };
  }, today);

  if (!data) return <Screen title={t('progress_title')}>{null}</Screen>;
  const { sessions, sets } = data;

  if (sessions.length === 0) {
    return (
      <Screen title={t('progress_title')}>
        <Empty icon="stats-chart" text={t('no_data')} />
        <Card>
          <RowItem icon="body" title={t('body_title')} onPress={() => router.push('/body')} />
        </Card>
      </Screen>
    );
  }

  const totalMinutes = Math.round(sessions.reduce((sum, s) => sum + s.duration_sec, 0) / 60);
  const totalVolume = Math.round(sessions.reduce((sum, s) => sum + s.volume, 0));
  const weeks = weeklyCounts(sessions.map((s) => s.date), 8, today);
  const coverage = muscleCoverage(sets.filter((s) => s.date >= addDays(today, -6)));
  const records = personalRecords(sets);

  // Exercises with a load history, most recently trained first.
  const tracked = [...new Set([...sets].reverse().filter((s) => s.weight > 0).map((s) => s.exerciseId))];
  const shown = picked ?? tracked[0] ?? null;
  const strength = new Map<string, number>();
  for (const s of sets) {
    if (s.exerciseId === shown) strength.set(s.date, Math.max(strength.get(s.date) ?? 0, s.weight));
  }
  const volume = [...sessions].reverse().slice(-10);

  return (
    <Screen title={t('progress_title')}>
      <Card>
        <View style={{ flexDirection: 'row' }}>
          {[
            { label: t('total_workouts'), value: String(sessions.length) },
            { label: t('total_time'), value: `${totalMinutes} ${t('min')}` },
            { label: t('total_volume'), value: `${totalVolume.toLocaleString()} ${t('kg')}` },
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

      <Section title={t('consistency')} />
      <Card>
        <Txt variant="small" color="dim">
          {t('workouts_per_week')}
        </Txt>
        <Bars points={weeks.map((w) => ({ value: w.count, label: shortDate(w.weekStart) }))} goal={profile.daysPerWeek} />
      </Card>

      <Section title={t('muscle_coverage')} />
      <Card>
        <Txt variant="small" color="dim">
          {t('last_7_days')}
        </Txt>
        {MUSCLES.map((m) => {
          const status = coverageStatus(coverage[m]);
          return (
            <View key={m} style={{ gap: 4 }}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <Txt variant="small" bold>
                  {t(`m_${m}`)}
                </Txt>
                <Txt variant="small" color={STATUS_COLOR[status]}>
                  {t(`cov_${status}`)} · {t('sets_n', { n: Math.round(coverage[m]) })}
                </Txt>
              </View>
              <Bar value={coverage[m] / 16} color={STATUS_COLOR[status]} height={6} />
            </View>
          );
        })}
      </Card>

      {shown && (
        <>
          <Section title={t('strength_progress')} />
          <Card>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.sm }}>
              {tracked.map((id) => (
                <Chip key={id} label={text(id).name} selected={id === shown} onPress={() => setPicked(id)} />
              ))}
            </ScrollView>
            <TrendChart points={[...strength].slice(-10).map(([date, value]) => ({ value, label: shortDate(date) }))} />
          </Card>
        </>
      )}

      <Section title={t('volume_trend')} />
      <Card>
        <TrendChart points={volume.map((s) => ({ value: Math.round(s.volume), label: shortDate(s.date) }))} color="water" />
      </Card>

      <Section title={t('personal_records')} />
      <Card>
        {records.slice(0, 8).map((r) => (
          <RowItem
            key={r.exerciseId}
            icon="trophy"
            tint="warn"
            title={text(r.exerciseId).name}
            subtitle={shortDate(r.date)}
            onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: r.exerciseId } })}
            right={
              <Txt bold>
                {r.value} {t(r.unit === 'seconds' ? 'sec' : r.unit)}
                {r.unit === 'kg' && EXERCISE_BY_ID[r.exerciseId] ? ` × ${r.reps}` : ''}
              </Txt>
            }
          />
        ))}
      </Card>

      <Section title={t('history')} />
      <Card>
        {sessions.slice(0, 6).map((s) => (
          <RowItem
            key={s.id}
            icon="barbell"
            title={s.title}
            subtitle={`${shortDate(s.date)} · ${Math.max(1, Math.round(s.duration_sec / 60))} ${t('min')} · ${t('sets_n', { n: s.sets })}${s.notes ? ` · ${s.notes}` : ''}`}
            right={
              <Txt variant="small" color="dim">
                {Math.round(s.volume)} {t('kg')}
              </Txt>
            }
          />
        ))}
      </Card>

      <Card>
        <RowItem icon="body" title={t('body_title')} onPress={() => router.push('/body')} />
      </Card>
    </Screen>
  );
}
