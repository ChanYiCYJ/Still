import { useCallback, useEffect, useState } from 'react';
import { useStillStore } from '../../store/useStillStore';
import { MeditationRecorder } from './recording';
import type { RecorderContent } from './types';

export function useMeditationRecorder(content: RecorderContent, active: boolean) {
  const addMeditationRecord = useStillStore((state) => state.addMeditationRecord);
  const [recorder] = useState(() => new MeditationRecorder(content, addMeditationRecord));

  useEffect(() => {
    recorder.setContent(content);
  }, [recorder, content]);

  useEffect(() => {
    recorder.setActive(active);
  }, [recorder, active]);

  useEffect(() => () => recorder.finish(), [recorder]);

  return useCallback(() => recorder.finish(), [recorder]);
}
