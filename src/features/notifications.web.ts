import { tNow } from '../i18n';

export async function setDailyReminder(_enabled: boolean) {
  return { ok: false, message: tNow('settings.reminderWeb') };
}
