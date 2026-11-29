import { Platform } from 'react-native';

const CHANNEL = 'reminders';

export const remindersSupported = Platform.OS !== 'web';

// Loaded on first use, so the module stays out of app start-up.
const load = () => import('expo-notifications');

let prepared = false;

async function prepare() {
  const Notifications = await load();
  if (prepared) return Notifications;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  prepared = true;
  return Notifications;
}

/** Asks for permission when needed. False when the user has denied it. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  const Notifications = await prepare();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Schedules a reminder that repeats every day. Returns the id needed to cancel it. */
export async function scheduleDaily(hour: number, minute: number, title: string, body: string): Promise<string> {
  const Notifications = await prepare();
  return Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
  });
}

export async function cancelReminder(notifId: string | null): Promise<void> {
  if (!notifId || !remindersSupported) return;
  const Notifications = await load();
  await Notifications.cancelScheduledNotificationAsync(notifId);
}
