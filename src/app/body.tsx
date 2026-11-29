import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { TrendChart } from '@/components/charts';
import { Bar, Button, Card, Empty, Field, IconButton, Screen, Section, Sheet, Stepper, styles, Txt } from '@/components/ui';
import { addBodyLog, deleteBodyLog, listBodyLogs, type BodyFields } from '@/db/repo';
import { shortDate } from '@/domain/dates';
import { useI18n, type StringKey } from '@/i18n';
import { useApp, useData } from '@/state/app';

type Measure = Exclude<keyof BodyFields, 'weight'>;
const MEASURES: { field: Measure; label: StringKey; unit: string }[] = [
  { field: 'body_fat', label: 'body_fat', unit: '%' },
  { field: 'waist', label: 'waist', unit: 'cm' },
  { field: 'hip', label: 'hip', unit: 'cm' },
  { field: 'chest', label: 'chest_m', unit: 'cm' },
  { field: 'arms', label: 'arms', unit: 'cm' },
  { field: 'thighs', label: 'thighs', unit: 'cm' },
];
const EMPTY: Record<Measure, string> = { body_fat: '', waist: '', hip: '', chest: '', arms: '', thighs: '' };

export default function BodyScreen() {
  const db = useSQLiteContext();
  const { t } = useI18n();
  const { user, profile, updateProfile, touch } = useApp();
  const [logging, setLogging] = useState(false);
  const [weight, setWeight] = useState(profile.weightKg);
  const [extra, setExtra] = useState(EMPTY);

  const logs = useData((database, userId) => listBodyLogs(database, userId));
  if (!user || !logs) return <Screen onBack={() => router.back()} title={t('body_title')}>{null}</Screen>;

  const weights = logs.filter((l) => l.weight !== null);
  const startWeight = weights[0]?.weight ?? profile.weightKg;
  const nowWeight = weights.at(-1)?.weight ?? profile.weightKg;
  const target = profile.targetWeightKg;
  const span = Math.abs(startWeight - target);
  const remaining = Math.round(Math.abs(nowWeight - target) * 10) / 10;
  // Progress counts only movement toward the target, whichever direction that is.
  const moved = (startWeight - nowWeight) * Math.sign(startWeight - target);
  const reached = span > 0 && moved >= span;
  const latest = [...logs].reverse();

  const save = async () => {
    const parse = (text: string) => {
      const value = Number(text.replace(',', '.'));
      return text.trim() !== '' && Number.isFinite(value) ? value : null;
    };
    await addBodyLog(db, user.id, {
      weight,
      body_fat: parse(extra.body_fat),
      waist: parse(extra.waist),
      hip: parse(extra.hip),
      chest: parse(extra.chest),
      arms: parse(extra.arms),
      thighs: parse(extra.thighs),
    });
    await updateProfile({ weightKg: weight });
    setExtra(EMPTY);
    setLogging(false);
  };

  return (
    <Screen onBack={() => router.back()} title={t('body_title')}>
      <Card>
        <View style={{ flexDirection: 'row' }}>
          {[
            { label: t('start_w'), value: startWeight },
            { label: t('now_w'), value: nowWeight },
            { label: t('target_w'), value: target },
          ].map((item) => (
            <View key={item.label} style={{ flex: 1, alignItems: 'center' }}>
              <Txt variant="tiny" color="dim">
                {item.label.toUpperCase()}
              </Txt>
              <Txt variant="h2">
                {item.value} {t('kg')}
              </Txt>
            </View>
          ))}
        </View>
        {/* No bar until the target differs from the starting weight. */}
        {span > 0 && (
          <>
            <Bar value={moved / span} color={reached ? 'success' : 'primary'} height={10} />
            <Txt center bold color={reached ? 'success' : 'text'}>
              {reached ? t('goal_reached') : t('to_go', { n: remaining })}
            </Txt>
          </>
        )}
        <Stepper
          label={t('target_weight')}
          value={target}
          onChange={(targetWeightKg) => updateProfile({ targetWeightKg })}
          step={0.5}
          min={30}
          max={250}
          unit={t('kg')}
        />
      </Card>

      <Button big icon="add" label={t('log_measurements')} onPress={() => setLogging(true)} />

      <Section title={t('weight_trend')} />
      <Card>
        {weights.length > 0 ? (
          <TrendChart
            points={weights.slice(-12).map((l) => ({ value: l.weight ?? 0, label: shortDate(l.date) }))}
            goal={target}
          />
        ) : (
          <Empty icon="scale" text={t('no_body')} />
        )}
      </Card>

      {latest.length > 0 && (
        <>
          <Section title={t('measurements')} />
          <Card>
            {latest.slice(0, 10).map((log) => {
              const parts = MEASURES.filter((m) => log[m.field] !== null).map(
                (m) => `${t(m.label)} ${log[m.field]}${m.unit === '%' ? '' : ` ${t('cm')}`}`
              );
              return (
                <View key={log.id} style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Txt bold>
                      {shortDate(log.date)}
                      {log.weight !== null ? ` · ${log.weight} ${t('kg')}` : ''}
                    </Txt>
                    {parts.length > 0 && (
                      <Txt variant="small" color="dim">
                        {parts.join(' · ')}
                      </Txt>
                    )}
                  </View>
                  <IconButton
                    icon="trash"
                    color="dim"
                    onPress={async () => {
                      await deleteBodyLog(db, log.id);
                      touch();
                    }}
                  />
                </View>
              );
            })}
          </Card>
        </>
      )}

      <Sheet visible={logging} onClose={() => setLogging(false)} title={t('log_measurements')}>
        <Stepper big label={t('weight')} value={weight} onChange={setWeight} step={0.1} min={30} max={250} unit={t('kg')} />
        <View style={styles.wrap}>
          {MEASURES.map((m) => (
            <View key={m.field} style={{ width: '47%' }}>
              <Field
                label={`${t(m.label)}${m.unit === '%' ? '' : ` (${t('cm')})`}`}
                value={extra[m.field]}
                onChangeText={(value) => setExtra({ ...extra, [m.field]: value })}
                keyboardType="numeric"
              />
            </View>
          ))}
        </View>
        <Button big icon="checkmark" label={t('save')} onPress={save} />
      </Sheet>
    </Screen>
  );
}
