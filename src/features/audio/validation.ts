import { translate } from '../../i18n/core';
import type { Translator } from '../../i18n/types';

export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
export const AUDIO_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'audio/ogg',
  'application/ogg',
  'video/mp4',
  'video/x-m4v',
  'application/mp4',
];

export type ImportedMediaKind = 'audio' | 'video';

const extensions = ['mp3', 'mp4', 'm4v', 'm4a', 'wav', 'aac', 'ogg'];

const mimeByExtension: Record<string, string> = {
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
};

function extensionOf(name: string) {
  return name.split('.').pop()?.toLowerCase() ?? '';
}

export function mediaKindForFile(name: string, mimeType = ''): ImportedMediaKind {
  const type = mimeType.toLowerCase();
  const extension = extensionOf(name);
  if (type.startsWith('video/') || extension === 'mp4' || extension === 'm4v') return 'video';
  return 'audio';
}

export function mimeTypeForFile(name: string, mimeType = '') {
  return mimeType || mimeByExtension[extensionOf(name)] || '';
}

const english: Translator = (key, params) => translate('en', key, params);

export function validateAudioFile(
  name: string,
  mimeType = '',
  size?: number,
  t: Translator = english,
) {
  const extension = extensionOf(name);
  const type = mimeType.toLowerCase();
  const supportedType = type.startsWith('audio/') || type === 'video/mp4' || type === 'video/x-m4v' || type === 'application/mp4';
  if (!extensions.includes(extension) && !supportedType) {
    return t('import.invalidFormat', { name });
  }
  if (size !== undefined && size <= 0) return t('import.emptyFile', { name });
  if (size !== undefined && size > MAX_AUDIO_BYTES) return t('import.tooLarge', { name });
  return null;
}

export function localAudioId() {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
