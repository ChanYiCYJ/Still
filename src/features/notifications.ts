import * as Notifications from 'expo-notifications';
import { tNow } from '../i18n';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function setDailyReminder(enabled: boolean) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled) return { ok: true, message: tNow('settings.reminderOff') };
  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) return { ok: false, message: tNow('settings.reminderDenied') };
  await Notifications.scheduleNotificationAsync({
    content: { title: tNow('settings.reminderTitle'), body: tNow('settings.reminderBody') },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 20, minute: 0 },
  });
  return { ok: true, message: tNow('settings.reminderSet') };
}
