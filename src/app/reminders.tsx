import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { notify } from '@/components/confirm';
import { Button, Card, Chip, Empty, IconButton, RowItem, Screen, Sheet, Stepper, styles, Txt, type IconName } from '@/components/ui';
import { useColors, type ColorName } from '@/constants/theme';
import { addReminder, deleteReminder, listReminders, setReminderState, type Reminder, type ReminderKind } from '@/db/repo';
import { useI18n } from '@/i18n';
import { useApp, useData } from '@/state/app';
import { cancelReminder, ensureNotificationPermission, remindersSupported, scheduleDaily } from '@/state/notifications';

const KINDS: { id: ReminderKind; icon: IconName; tint: ColorName; hour: number }[] = [
  { id: 'water', icon: 'water', tint: 'water', hour: 10 },
  { id: 'protein', icon: 'egg', tint: 'protein', hour: 9 },
  { id: 'meal', icon: 'restaurant', tint: 'warn', hour: 13 },
  { id: 'workout', icon: 'barbell', tint: 'primary', hour: 18 },
  { id: 'sleep', icon: 'moon', tint: 'dim', hour: 22 },
  { id: 'supplement', icon: 'medkit', tint: 'steps', hour: 8 },
];

const clock = (hour: number, minute: number) => `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

export default function RemindersScreen() {
  const c = useColors();
  const db = useSQLiteContext();
  const { t } = useI18n();
  const { user, touch } = useApp();
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<ReminderKind>('water');
  const [hour, setHour] = useState(10);
  const [minute, setMinute] = useState(0);

  const reminders = useData((database, userId) => listReminders(database, userId));
  if (!user || !reminders) return <Screen onBack={() => router.back()} title={t('reminders')}>{null}</Screen>;

  const schedule = async (r: Pick<Reminder, 'kind' | 'hour' | 'minute'>): Promise<string | null> => {
    if (!(await ensureNotificationPermission())) {
      notify(t('notif_denied'));
      return null;
    }
    return scheduleDaily(r.hour, r.minute, `Sculpt · ${t(`rem_${r.kind}`)}`, t(`rem_body_${r.kind}`));
  };

  const create = async () => {
    const notifId = await schedule({ kind, hour, minute });
    if (notifId === null) return;
    await addReminder(db, user.id, { kind, hour, minute, notif_id: notifId });
    touch();
    setAdding(false);
  };

  const toggle = async (r: Reminder, enabled: boolean) => {
    await cancelReminder(r.notif_id);
    const notifId = enabled ? await schedule(r) : null;
    if (enabled && notifId === null) return;
    await setReminderState(db, r.id, enabled, notifId);
    touch();
  };

  const remove = async (r: Reminder) => {
    await cancelReminder(r.notif_id);
    await deleteReminder(db, r.id);
    touch();
  };

  return (
    <Screen onBack={() => router.back()} title={t('reminders')}>
      {!remindersSupported ? (
        <Empty icon="notifications-off" text={t('notif_unsupported')} />
      ) : (
        <>
          <Card>
            {reminders.length === 0 ? (
              <Empty icon="notifications" text={t('no_reminders')} />
            ) : (
              reminders.map((r) => {
                const meta = KINDS.find((k) => k.id === r.kind) ?? KINDS[0];
                return (
                  <RowItem
                    key={r.id}
                    icon={meta.icon}
                    tint={meta.tint}
                    title={clock(r.hour, r.minute)}
                    subtitle={t(`rem_${r.kind}`)}
                    right={
                      <View style={styles.row}>
                        <Switch
                          value={r.enabled === 1}
                          onValueChange={(value) => toggle(r, value)}
                          trackColor={{ true: c.primary, false: c.border }}
                        />
                        <IconButton icon="trash" color="dim" onPress={() => remove(r)} />
                      </View>
                    }
                  />
                );
              })
            )}
          </Card>
          <Button big icon="add" label={t('add_reminder')} onPress={() => setAdding(true)} />
        </>
      )}

      <Sheet visible={adding} onClose={() => setAdding(false)} title={t('add_reminder')}>
        <View style={styles.wrap}>
          {KINDS.map((k) => (
            <Chip
              key={k.id}
              icon={k.icon}
              label={t(`rem_${k.id}`)}
              selected={kind === k.id}
              onPress={() => {
                setKind(k.id);
                setHour(k.hour);
                setMinute(0);
              }}
            />
          ))}
        </View>
        <Txt variant="title" center>
          {clock(hour, minute)}
        </Txt>
        <Stepper label={t('hour')} value={hour} onChange={setHour} min={0} max={23} />
        <Stepper label={t('minute')} value={minute} onChange={setMinute} step={5} min={0} max={55} />
        <Button big icon="checkmark" label={t('save')} onPress={create} />
      </Sheet>
    </Screen>
  );
}
