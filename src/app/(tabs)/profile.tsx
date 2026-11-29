import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { confirm } from '@/components/confirm';
import { Button, Card, Chip, Divider, RowItem, Screen, Section, styles, Txt } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { LANGUAGES, useI18n } from '@/i18n';
import { useApp } from '@/state/app';
import { shareProgressReport } from '@/state/report';

export default function ProfileScreen() {
  const c = useColors();
  const db = useSQLiteContext();
  const { t, ex, lang, setLang } = useI18n();
  const { user, profile, signOut } = useApp();
  const [sharing, setSharing] = useState(false);

  if (!user) return <Screen title={t('profile_title')}>{null}</Screen>;

  const share = async () => {
    setSharing(true);
    try {
      await shareProgressReport(db, user, profile, t, ex);
    } finally {
      setSharing(false);
    }
  };

  const leave = async () => {
    if (await confirm({ title: t('sign_out'), confirm: t('sign_out'), cancel: t('cancel') })) await signOut();
  };

  return (
    <Screen title={t('profile_title')}>
      <Card>
        <View style={styles.row}>
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: c.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Txt variant="h2" color="onPrimary">
              {user.name.charAt(0).toUpperCase()}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="h2">{user.name}</Txt>
            <Txt variant="small" color="dim">
              {user.email}
            </Txt>
          </View>
        </View>
        <Txt variant="small" color="dim">
          {t(`level_${profile.level}`)} · {t(`goal_${profile.goal}`)} · {t(`place_${profile.place}`)}
        </Txt>
      </Card>

      <Section title={t('language')} />
      <Card>
        <View style={styles.wrap}>
          {LANGUAGES.map((l) => (
            <Chip key={l.id} label={l.label} selected={lang === l.id} onPress={() => setLang(l.id)} />
          ))}
        </View>
        <Txt variant="small" color="dim">
          {LANGUAGES.find((l) => l.id === lang)?.sample}
        </Txt>
      </Card>

      <Card>
        <RowItem icon="options" title={t('my_plan')} subtitle={t('change_plan')} onPress={() => router.push('/plan-setup')} />
        <Divider />
        <RowItem icon="body" title={t('body_title')} onPress={() => router.push('/body')} />
        <Divider />
        <RowItem icon="footsteps" tint="steps" title={t('steps_title')} subtitle={t('daily_goals')} onPress={() => router.push('/activity')} />
        <Divider />
        <RowItem icon="flag" tint="warn" title={t('goals')} onPress={() => router.push('/goals')} />
        <Divider />
        <RowItem icon="notifications" tint="water" title={t('reminders')} onPress={() => router.push('/reminders')} />
        <Divider />
        <RowItem icon="library" title={t('exercise_library')} onPress={() => router.push('/exercises')} />
      </Card>

      <Button variant="secondary" icon="share-outline" label={t('export_report')} onPress={share} disabled={sharing} />
      <Button variant="ghost" icon="log-out-outline" label={t('sign_out')} onPress={leave} />
      <Txt variant="small" color="dim" center>
        {t('local_note')}
      </Txt>
    </Screen>
  );
}
