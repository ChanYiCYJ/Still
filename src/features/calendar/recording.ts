import { dayKeyForDate } from './logic';
import type { MeditationRecord, RecorderContent } from './types';

export const MINIMUM_RECORD_SECONDS = 10;

type Segment = RecorderContent & {
  elapsedMs: number;
  startedAt: number | null;
  resumedAt: number | null;
};

const emptySegment = (content: RecorderContent): Segment => ({
  ...content,
  elapsedMs: 0,
  startedAt: null,
  resumedAt: null,
});

export function createMeditationRecord(content: RecorderContent, elapsedMs: number, startedAt: number, endedAt: number): MeditationRecord | null {
  const durationSeconds = Math.floor(elapsedMs / 1000);
  if (durationSeconds < MINIMUM_RECORD_SECONDS) return null;
  return {
    id: `meditation-${startedAt}-${Math.random().toString(36).slice(2, 9)}`,
    dayKey: dayKeyForDate(new Date(startedAt)),
    startedAt,
    endedAt,
    durationSeconds,
    title: content.title,
    source: content.source,
  };
}

export class MeditationRecorder {
  private segment: Segment;

  constructor(
    content: RecorderContent,
    private readonly onRecord: (record: MeditationRecord) => void,
    private readonly now: () => number = Date.now,
  ) {
    this.segment = emptySegment(content);
  }

  setContent(content: RecorderContent) {
    if (this.segment.key === content.key) {
      this.segment.title = content.title;
      this.segment.source = content.source;
      return;
    }
    this.finish();
    this.segment = emptySegment(content);
  }

  setActive(active: boolean) {
    const now = this.now();
    if (active && this.segment.resumedAt === null) {
      this.segment.startedAt ??= now;
      this.segment.resumedAt = now;
    } else if (!active && this.segment.resumedAt !== null) {
      this.segment.elapsedMs += now - this.segment.resumedAt;
      this.segment.resumedAt = null;
    }
  }

  finish() {
    const endedAt = this.now();
    const content = this.segment;
    if (content.resumedAt !== null) {
      content.elapsedMs += endedAt - content.resumedAt;
      content.resumedAt = null;
    }
    if (content.startedAt !== null) {
      const record = createMeditationRecord(content, content.elapsedMs, content.startedAt, endedAt);
      if (record) this.onRecord(record);
    }
    this.segment = emptySegment({ key: content.key, title: content.title, source: content.source });
  }
}
