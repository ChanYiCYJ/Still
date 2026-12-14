import { Platform } from 'react-native';
import { tNow } from '../../i18n';
import { useStillStore } from '../../store/useStillStore';
import { builtInTracks } from '../audio/catalog';
import { isAudioAvailable } from '../audio/importAudio';
import { ensureDailyReminder } from '../notifications';
import type { BackupFile } from './backup';
import { pruneTrackReferences, restrictToAvailableTracks } from './backup';

export type RestoreResult = {
  /** Imported sounds in the backup whose audio file is missing on this device. */
  missingAudio: number;
  /** Set when the restored reminder preference could not be honoured. */
  reminderMessage: string | null;
};

const builtInIds = new Set(builtInTracks.map((track) => track.id));

/**
 * The single restore path used by settings and onboarding.
 *
 * A backup never contains audio files, so tracks whose local file/blob is gone
 * are dropped before the store is replaced. Existing audio files are never
 * deleted here: a file may belong to a sound imported after the backup, and
 * keeping it means a later restore can still play it again. Unreferenced files
 * are removed only by the explicit "clear personal data" action.
 */
export async function restoreBackup(backup: BackupFile): Promise<RestoreResult> {
  const availableIds = new Set<string>();
  for (const track of backup.data.importedTracks) {
    try {
      if (await isAudioAvailable(track)) availableIds.add(track.id);
    } catch {
      // Storage could not be read (e.g. IndexedDB blocked). Keep the entry
      // rather than deleting metadata we cannot prove is stale.
      availableIds.add(track.id);
    }
  }
  const { data, droppedIds } = restrictToAvailableTracks(backup.data, availableIds);

  // Parsing drops malformed entries; remove references that now point nowhere.
  const knownIds = new Set([...builtInIds, ...data.importedTracks.map((track) => track.id)]);
  useStillStore.getState().restoreState(pruneTrackReferences(data, knownIds));

  let reminderMessage: string | null = null;
  const storedReminder = useStillStore.getState().settings.notifications;
  try {
    const reminderEnabled = await ensureDailyReminder(storedReminder);
    if (reminderEnabled !== storedReminder) {
      useStillStore.getState().updateSettings({ notifications: reminderEnabled });
      if (storedReminder && !reminderEnabled) {
        reminderMessage = tNow(Platform.OS === 'web' ? 'settings.reminderWeb' : 'settings.reminderDenied');
      }
    }
  } catch {
    // Keep the stored preference when the OS cannot be queried.
  }

  return { missingAudio: droppedIds.length, reminderMessage };
}
