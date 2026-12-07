export type AudioCategory = 'Calm' | 'Sleep' | 'Focus' | 'Breathing' | 'Nature' | 'Noise' | 'Ambience' | 'My Music';
export type AudioOrigin = 'builtin' | 'local';

export type AudioTrack = {
  id: string;
  title: string;
  description: string;
  category: AudioCategory;
  origin: AudioOrigin;
  duration: number;
  addedAt: number;
  mediaKind?: 'audio' | 'video';
  source?: number;
  uri?: string;
  fileName?: string;
  mimeType?: string;
  size?: number;
  cover?: string;
  author?: string;
  license?: string;
  licenseUrl?: string;
  sourceUrl?: string;
  attribution?: string;
};

export type RecentEntry = {
  id: string;
  playedAt: number;
};

export type ImportedAudioResult = {
  tracks: AudioTrack[];
  errors: string[];
};
