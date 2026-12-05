export type MeditationSource = 'builtin' | 'local' | 'free' | 'breathing';

export type MeditationRecord = {
  id: string;
  dayKey: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  title: string;
  source: MeditationSource;
};

export type RecorderContent = {
  key: string;
  title: string;
  source: MeditationSource;
};
