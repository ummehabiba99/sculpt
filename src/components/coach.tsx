import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { View } from 'react-native';

import { Space, useColors, type ColorName } from '@/constants/theme';
import { weekSchedule } from '@/domain/coach';
import type { Profile } from '@/domain/types';
import { useI18n, type StringKey } from '@/i18n';
import { useApp } from '@/state/app';

import { confirm } from './confirm';
import { Button, Card, styles, Txt, type IconName } from './ui';

/** Offers a rebuild to users whose program came from a version without Lean & Toned training. */
export function UpgradeCard() {
  const c = useColors();
  const { t } = useI18n();
  const { stored, profile, createPlan } = useApp();
  const [busy, setBusy] = useState(false);
  // Programs from this version record their session length. Older ones do not.
  if (!stored || stored.program.sessionMinutes !== undefined) return null;

  const rebuild = async () => {
    const ok = await confirm({
      title: t('upgrade_title'),
      body: t('plan_update_note'),
      confirm: t('upgrade_ok'),
      cancel: t('cancel'),
    });
    if (!ok) return;
    setBusy(true);
    await createPlan(profile);
    setBusy(false);
  };

  return (
    <Card style={{ borderColor: c.primary, backgroundColor: c.primarySoft }}>
      <View style={styles.row}>
        <Ionicons name="sparkles" size={22} color={c.primary} />
        <Txt variant="h3" style={{ flex: 1 }}>
          {t('upgrade_title')}
        </Txt>
      </View>
      <Txt variant="small">{t('upgrade_body')}</Txt>
      <Button icon="refresh" label={t('upgrade_ok')} onPress={rebuild} disabled={busy} />
    </Card>
  );
}

/** Monday to Sunday: which workout falls on which day for the chosen number of training days. */
export function WeekPreview({ profile }: { profile: Pick<Profile, 'goal' | 'level' | 'daysPerWeek'> }) {
  const c = useColors();
  const { t } = useI18n();
  return (
    <View style={{ gap: 6 }}>
      {weekSchedule(profile).map(({ weekday, kind }) => (
        <View key={weekday} style={styles.row}>
          <Txt variant="small" bold color={kind ? 'primary' : 'dim'} style={{ width: 52 }}>
            {t(`wd_${weekday}` as StringKey)}
          </Txt>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: kind ? c.primary : c.border }} />
          <Txt variant="small" color={kind ? 'text' : 'dim'} style={{ flex: 1 }}>
            {kind ? t(`day_${kind}`) : t('rest_day')}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** One line with an icon, for guidance lists. */
export function GuideLine({ icon, color = 'primary', text }: { icon: IconName; color?: ColorName; text: string }) {
  const c = useColors();
  return (
    <View style={[styles.row, { alignItems: 'flex-start' }]}>
      <Ionicons name={icon} size={18} color={c[color]} style={{ marginTop: 1 }} />
      <Txt variant="small" style={{ flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}

/** A numbered list of coach tips. */
export function Tips({ keys }: { keys: StringKey[] }) {
  const c = useColors();
  const { t } = useI18n();
  return (
    <Card>
      {keys.map((key, i) => (
        <View key={key} style={[styles.row, { alignItems: 'flex-start', gap: Space.md }]}>
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: c.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Txt variant="tiny" color="primary">
              {i + 1}
            </Txt>
          </View>
          <Txt variant="small" style={{ flex: 1 }}>
            {t(key)}
          </Txt>
        </View>
      ))}
    </Card>
  );
}
