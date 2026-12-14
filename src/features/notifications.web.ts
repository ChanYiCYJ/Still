import { tNow } from '../i18n';

export async function setDailyReminder(_enabled: boolean) {
  return { ok: false, message: tNow('settings.reminderWeb') };
}

/** Web builds never schedule notifications, so reminders always resolve off. */
export async function ensureDailyReminder(_enabled: boolean) {
  return false;
}
