import * as DocumentPicker from 'expo-document-picker';
import { tNow } from '../../i18n';
import { cleanFileTitle } from '../../utils/format';
import type { AudioTrack, ImportedAudioResult } from './types';
import { AUDIO_MIME_TYPES, localAudioId, mediaKindForFile, mimeTypeForFile, validateAudioFile } from './validation';

const DB_NAME = 'still-audio';
const STORE_NAME = 'files';
const objectUrls = new Map<string, string>();

type StoredAudio = { blob: Blob; name: string };

type WebAudioInput = { blob: Blob; name: string; size: number; type: string };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode);
      const request = operation(transaction.objectStore(STORE_NAME));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

async function saveBlob(id: string, input: WebAudioInput) {
  await withStore('readwrite', (store) => store.put({ blob: input.blob, name: input.name } satisfies StoredAudio, id));
}

function readDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const audio = document.createElement('audio');
    const url = URL.createObjectURL(blob);
    const finish = (duration: number) => {
      URL.revokeObjectURL(url);
      audio.removeAttribute('src');
      resolve(Number.isFinite(duration) ? duration : 0);
    };
    const timeout = window.setTimeout(() => finish(0), 10000);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      finish(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timeout);
      finish(0);
    };
    audio.src = url;
  });
}

async function importInputs(inputs: WebAudioInput[], existing: AudioTrack[] = []): Promise<ImportedAudioResult> {
  const tracks: AudioTrack[] = [];
  const errors: string[] = [];
  const seen = new Set(
    existing.flatMap((track) => track.fileName && track.size !== undefined
      ? [`${track.fileName.toLowerCase()}::${track.size}`]
      : []),
  );
  for (const input of inputs) {
    const invalid = validateAudioFile(input.name, input.type, input.size, tNow);
    if (invalid) {
      errors.push(invalid);
      continue;
    }
    const duplicateKey = `${input.name.toLowerCase()}::${input.size}`;
    if (seen.has(duplicateKey)) {
      errors.push(tNow('import.duplicate', { name: input.name }));
      continue;
    }
    const id = localAudioId();
    const mimeType = mimeTypeForFile(input.name, input.type);
    const blob = input.blob.type ? input.blob : new Blob([input.blob], { type: mimeType });
    try {
      await saveBlob(id, { ...input, blob });
      const duration = await readDuration(blob);
      seen.add(duplicateKey);
      tracks.push({
        id,
        title: cleanFileTitle(input.name, tNow('import.untitled')),
        description: 'From your personal library',
        category: 'My Music',
        origin: 'local',
        duration,
        addedAt: Date.now(),
        mediaKind: mediaKindForFile(input.name, mimeType),
        uri: `indexeddb://${id}`,
        fileName: input.name,
        mimeType,
        size: input.size,
      });
    } catch {
      await withStore('readwrite', (store) => store.delete(id)).catch(() => {});
      errors.push(tNow('import.storageFailed', { name: input.name }));
    }
  }
  return { tracks, errors };
}

export async function pickAndImportAudio(existing: AudioTrack[] = []): Promise<ImportedAudioResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: AUDIO_MIME_TYPES,
    multiple: true,
    copyToCacheDirectory: false,
  });
  if (result.canceled) return { tracks: [], errors: [] };
  const inputs: WebAudioInput[] = [];
  for (const asset of result.assets) {
    if (asset.file) {
      inputs.push({ blob: asset.file, name: asset.name, size: asset.file.size, type: asset.file.type });
    } else {
      try {
        const blob = await (await fetch(asset.uri)).blob();
        inputs.push({ blob, name: asset.name, size: asset.size ?? blob.size, type: asset.mimeType ?? blob.type });
      } catch {
        return { tracks: [], errors: [tNow('import.readFailed', { name: asset.name })] };
      }
    }
  }
  return importInputs(inputs, existing);
}

export async function importDroppedAudio(files: FileList | File[], existing: AudioTrack[] = []): Promise<ImportedAudioResult> {
  return importInputs(Array.from(files).map((file) => ({ blob: file, name: file.name, size: file.size, type: file.type })), existing);
}

/** Whether the blob for an imported track is still in IndexedDB. */
export async function isAudioAvailable(track: AudioTrack) {
  if (!track.uri?.startsWith('indexeddb://')) return false;
  const id = track.uri.replace('indexeddb://', '');
  const stored = await withStore<StoredAudio | undefined>('readonly', (store) => store.get(id) as IDBRequest<StoredAudio | undefined>);
  return Boolean(stored?.blob);
}

export async function getPlayableAudioUri(track: AudioTrack) {
  if (!track.uri?.startsWith('indexeddb://')) throw new Error(tNow('import.unavailable'));
  const id = track.uri.replace('indexeddb://', '');
  const cached = objectUrls.get(id);
  if (cached) return cached;
  const stored = await withStore<StoredAudio | undefined>('readonly', (store) => store.get(id) as IDBRequest<StoredAudio | undefined>);
  if (!stored?.blob) throw new Error(tNow('import.notInStorage'));
  const url = URL.createObjectURL(stored.blob);
  objectUrls.set(id, url);
  return url;
}

export async function removeImportedAudio(track: AudioTrack) {
  const id = track.uri?.replace('indexeddb://', '') ?? track.id;
  const url = objectUrls.get(id);
  if (url) {
    URL.revokeObjectURL(url);
    objectUrls.delete(id);
  }
  await withStore('readwrite', (store) => store.delete(id));
}

/** Drops the whole audio database, including blobs no longer in the library. */
export async function clearAudioStorage() {
  for (const url of objectUrls.values()) URL.revokeObjectURL(url);
  objectUrls.clear();
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('still-audio database is blocked by another tab'));
  });
}
