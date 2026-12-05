import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioSource,
  type AudioStatus,
} from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { tNow, trackTitle } from '../../i18n';
import { useStillStore } from '../../store/useStillStore';
import { getPlayableAudioUri } from './importAudio';
import type { AudioTrack } from './types';

type AudioContextValue = {
  currentTrack: AudioTrack | null;
  status: AudioStatus;
  error: string | null;
  sleepTimerSeconds: number | null;
  playTrack: (track: AudioTrack, queue?: AudioTrack[]) => Promise<void>;
  togglePlayback: () => void;
  stop: () => void;
  seekTo: (seconds: number) => Promise<void>;
  next: () => void;
  previous: () => void;
  setVolume: (volume: number) => void;
  toggleLoop: () => void;
  setSleepTimer: (minutes: number | null) => void;
  clearError: () => void;
};

const AudioContext = createContext<AudioContextValue | null>(null);

const idleStatus: AudioStatus = {
  id: 'still-idle',
  currentTime: 0,
  playbackState: 'idle',
  timeControlStatus: 'paused',
  reasonForWaitingToPlay: '',
  mute: false,
  duration: 0,
  playing: false,
  loop: false,
  didJustFinish: false,
  isBuffering: false,
  isLoaded: false,
  playbackRate: 1,
  shouldCorrectPitch: true,
  isLive: false,
  currentOffsetFromLive: null,
  error: null,
};

const noop = () => {};
const serverAudio: AudioContextValue = {
  currentTrack: null,
  status: idleStatus,
  error: null,
  sleepTimerSeconds: null,
  playTrack: async () => {},
  togglePlayback: noop,
  stop: noop,
  seekTo: async () => {},
  next: noop,
  previous: noop,
  setVolume: noop,
  toggleLoop: noop,
  setSleepTimer: noop,
  clearError: noop,
};

export function AudioProvider({ children }: { children: ReactNode }) {
  if (Platform.OS === 'web' && typeof window === 'undefined') {
    return <AudioContext.Provider value={serverAudio}>{children}</AudioContext.Provider>;
  }
  return <ClientAudioProvider>{children}</ClientAudioProvider>;
}

function ClientAudioProvider({ children }: { children: ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<AudioTrack | null>(null);
  const [queue, setQueue] = useState<AudioTrack[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null);
  const [sleepTimerSeconds, setSleepTimerSeconds] = useState<number | null>(null);
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const volume = useStillStore((state) => state.settings.volume);
  const loop = useStillStore((state) => state.settings.loop);
  const markRecent = useStillStore((state) => state.markRecent);
  const updateSettings = useStillStore((state) => state.updateSettings);
  const updateTrackDuration = useStillStore((state) => state.updateTrackDuration);
  const queueRef = useRef(queue);
  const requestRef = useRef(0);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  }, []);

  useEffect(() => {
    // expo-audio exposes the native player as an intentionally mutable object.
    // eslint-disable-next-line react-hooks/immutability
    player.volume = volume;
  }, [player, volume]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability
    player.loop = loop;
  }, [player, loop]);

  const stop = useCallback(() => {
    requestRef.current += 1;
    player.pause();
    if (player.isLoaded) void player.seekTo(0);
    player.clearLockScreenControls();
    player.replace(null);
    setCurrentTrack(null);
    setError(null);
    setQueue([]);
    setTimerEndsAt(null);
    setSleepTimerSeconds(null);
  }, [player]);

  const playTrack = useCallback(async (track: AudioTrack, nextQueue: AudioTrack[] = [track]) => {
    if (currentTrack?.id === track.id) {
      setQueue(nextQueue.length ? nextQueue : [track]);
      if (!status.playing) player.play();
      return;
    }
    const request = ++requestRef.current;
    try {
      setError(null);
      const playableSource: AudioSource = track.origin === 'builtin'
        ? track.source ?? null
        : { uri: await getPlayableAudioUri(track), name: track.title };
      if (!playableSource) throw new Error(tNow('player.audioUnavailable'));
      if (request !== requestRef.current) return;
      player.replace(playableSource);
      player.setActiveForLockScreen(true, {
        title: trackTitle(track, tNow),
        artist: track.author ?? 'Still',
        albumTitle: tNow('player.album'),
        artworkUrl: track.cover,
      });
      setQueue(nextQueue.length ? nextQueue : [track]);
      setCurrentTrack(track);
      player.play();
      markRecent(track.id);
    } catch (caught) {
      if (request === requestRef.current) setError(caught instanceof Error ? caught.message : tNow('player.audioPlaybackFailed'));
    }
  }, [currentTrack?.id, markRecent, player, status.playing]);

  const next = useCallback(() => {
    if (!currentTrack) return;
    const items = queueRef.current;
    const index = items.findIndex((item) => item.id === currentTrack.id);
    if (index >= 0 && index < items.length - 1) void playTrack(items[index + 1], items);
  }, [currentTrack, playTrack]);

  const previous = useCallback(() => {
    if (!currentTrack) return;
    if (status.currentTime > 4) {
      void player.seekTo(0);
      return;
    }
    const items = queueRef.current;
    const index = items.findIndex((item) => item.id === currentTrack.id);
    if (index > 0) void playTrack(items[index - 1], items);
    else void player.seekTo(0);
  }, [currentTrack, playTrack, player, status.currentTime]);

  useEffect(() => {
    if (!status.didJustFinish || loop) return;
    if (currentTrack) {
      const index = queue.findIndex((item) => item.id === currentTrack.id);
      if (index >= 0 && index < queue.length - 1) next();
      // Completion is an external player event, not a render synchronization.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      else stop();
    }
  }, [status.didJustFinish, loop, currentTrack, queue, next, stop]);

  useEffect(() => {
    if (currentTrack?.origin === 'local' && status.duration > 0 && Math.abs(status.duration - currentTrack.duration) > 1) {
      updateTrackDuration(currentTrack.id, status.duration);
    }
  }, [currentTrack, status.duration, updateTrackDuration]);

  useEffect(() => {
    if (!timerEndsAt) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
      setSleepTimerSeconds(remaining);
      if (remaining <= 0) stop();
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [timerEndsAt, stop]);

  useEffect(() => () => player.clearLockScreenControls(), [player]);

  const value = useMemo<AudioContextValue>(() => ({
    currentTrack,
    status,
    error: error ?? status.error,
    sleepTimerSeconds,
    playTrack,
    togglePlayback: () => {
      if (!currentTrack) return;
      if (status.playing) player.pause();
      else player.play();
    },
    stop,
    seekTo: async (seconds) => player.seekTo(Math.max(0, Math.min(seconds, status.duration || seconds))),
    next,
    previous,
    setVolume: (value) => updateSettings({ volume: Math.max(0, Math.min(1, value)) }),
    toggleLoop: () => updateSettings({ loop: !loop }),
    setSleepTimer: (minutes) => {
      setSleepTimerSeconds(minutes ? minutes * 60 : null);
      setTimerEndsAt(minutes ? Date.now() + minutes * 60 * 1000 : null);
    },
    clearError: () => setError(null),
  }), [currentTrack, status, error, sleepTimerSeconds, playTrack, stop, next, previous, updateSettings, loop, player]);

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) throw new Error('useAudio must be used within AudioProvider');
  return context;
}
