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

async function scheduleDailyReminder() {
  await Notifications.scheduleNotificationAsync({
    content: { title: tNow('settings.reminderTitle'), body: tNow('settings.reminderBody') },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 20, minute: 0 },
  });
}

export async function setDailyReminder(enabled: boolean) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled) return { ok: true, message: tNow('settings.reminderOff') };
  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) return { ok: false, message: tNow('settings.reminderDenied') };
  await scheduleDailyReminder();
  return { ok: true, message: tNow('settings.reminderSet') };
}

/**
 * Aligns the stored preference with what the OS actually has scheduled.
 *
 * Permission can be revoked, scheduled notifications can be cleared by the
 * system, and a restored backup can claim reminders are on when nothing was
 * ever scheduled. The returned value is the preference that is true now.
 */
export async function ensureDailyReminder(enabled: boolean) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  if (!enabled) {
    if (scheduled.length) await Notifications.cancelAllScheduledNotificationsAsync();
    return false;
  }
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return false;
  if (!scheduled.length) await scheduleDailyReminder();
  return true;
}
