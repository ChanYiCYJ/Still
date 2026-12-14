import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { tNow } from '../../i18n';
import { cleanFileTitle } from '../../utils/format';
import type { AudioTrack, ImportedAudioResult } from './types';
import { AUDIO_MIME_TYPES, localAudioId, mediaKindForFile, mimeTypeForFile, validateAudioFile } from './validation';

export async function pickAndImportAudio(existing: AudioTrack[] = []): Promise<ImportedAudioResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: AUDIO_MIME_TYPES,
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return { tracks: [], errors: [] };

  const directory = new Directory(Paths.document, 'audio');
  directory.create({ idempotent: true, intermediates: true });
  const tracks: AudioTrack[] = [];
  const errors: string[] = [];
  const seen = new Set(
    existing.flatMap((track) => track.fileName && track.size !== undefined
      ? [`${track.fileName.toLowerCase()}::${track.size}`]
      : []),
  );

  for (const asset of result.assets) {
    const invalid = validateAudioFile(asset.name, asset.mimeType, asset.size, tNow);
    if (invalid) {
      errors.push(invalid);
      continue;
    }
    const duplicateKey = `${asset.name.toLowerCase()}::${asset.size ?? 0}`;
    if (seen.has(duplicateKey)) {
      errors.push(tNow('import.duplicate', { name: asset.name }));
      continue;
    }
    const id = localAudioId();
    const extension = asset.name.split('.').pop()?.toLowerCase() || 'audio';
    const destination = new File(directory, `${id}.${extension}`);
    const mimeType = mimeTypeForFile(asset.name, asset.mimeType);
    try {
      await new File(asset.uri).copy(destination);
      seen.add(duplicateKey);
      tracks.push({
        id,
        title: cleanFileTitle(asset.name, tNow('import.untitled')),
        description: 'From your personal library',
        category: 'My Music',
        origin: 'local',
        duration: 0,
        addedAt: Date.now(),
        mediaKind: mediaKindForFile(asset.name, mimeType),
        uri: destination.uri,
        fileName: asset.name,
        mimeType,
        size: asset.size,
      });
    } catch {
      if (destination.exists) destination.delete();
      errors.push(tNow('import.saveFailed', { name: asset.name }));
    }
  }
  return { tracks, errors };
}

export async function getPlayableAudioUri(track: AudioTrack) {
  if (!track.uri || !new File(track.uri).exists) {
    throw new Error(tNow('import.notAvailable'));
  }
  return track.uri;
}

/** Whether the copied audio file still exists on this device. */
export async function isAudioAvailable(track: AudioTrack) {
  try {
    return Boolean(track.uri && new File(track.uri).exists);
  } catch {
    return false;
  }
}

export async function removeImportedAudio(track: AudioTrack) {
  if (!track.uri) return;
  const file = new File(track.uri);
  if (file.exists) file.delete();
}

/** Wipes the app's audio directory, including files no longer in the library. */
export async function clearAudioStorage() {
  const directory = new Directory(Paths.document, 'audio');
  if (directory.exists) directory.delete();
}
