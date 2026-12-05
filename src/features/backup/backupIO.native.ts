import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { tNow } from '../../i18n';

export type SaveResult = { ok: true } | { ok: false; message: string };
export type PickResult =
  | { ok: true; contents: string; name: string }
  | { ok: false; cancelled?: boolean; message?: string };

export async function saveBackup(contents: string, fileName: string): Promise<SaveResult> {
  try {
    const file = new File(Paths.cache, fileName);
    if (file.exists) file.delete();
    file.create();
    file.write(contents);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/json',
        dialogTitle: tNow('settings.saveDialogTitle'),
        UTI: 'public.json',
      });
    }
    return { ok: true };
  } catch {
    return { ok: false, message: tNow('backup.createFailed') };
  }
}

export async function pickBackup(): Promise<PickResult> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets?.length) return { ok: false, cancelled: true };
    const asset = result.assets[0];
    const contents = await new File(asset.uri).text();
    return { ok: true, contents, name: asset.name ?? 'still-backup.json' };
  } catch {
    return { ok: false, message: tNow('backup.readFailed') };
  }
}
