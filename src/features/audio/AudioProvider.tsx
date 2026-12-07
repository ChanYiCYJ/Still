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
  /**
   * A meditation session keeps its sound going for the whole countdown without
   * changing the listener's own loop preference.
   */
  setSessionLoop: (active: boolean) => void;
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
  setSessionLoop: noop,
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
  const [sessionLoop, setSessionLoop] = useState(false);
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const playerRef = useRef(player);
  const volume = useStillStore((state) => state.settings.volume);
  const loop = useStillStore((state) => state.settings.loop);
  const markRecent = useStillStore((state) => state.markRecent);
  const updateSettings = useStillStore((state) => state.updateSettings);
  const updateTrackDuration = useStillStore((state) => state.updateTrackDuration);
  const queueRef = useRef(queue);
  const requestRef = useRef(0);
  const volumeRef = useRef(volume);
  const loopRef = useRef(loop);
  const sessionLoopRef = useRef(sessionLoop);
  const fadeRef = useRef(0);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  }, []);

  useEffect(() => {
    volumeRef.current = volume;
    playerRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    loopRef.current = loop;
    playerRef.current.loop = loop || sessionLoopRef.current;
  }, [loop]);

  useEffect(() => {
    sessionLoopRef.current = sessionLoop;
    playerRef.current.loop = loopRef.current || sessionLoop;
  }, [sessionLoop]);

  /**
   * A short equal-step fade used when sounds change. It keeps transitions
   * calm and, just as importantly, lets us restore the stored volume on the
   * freshly created media element that expo-audio's web `replace()` installs.
   */
  const fadeTo = useCallback((target: number, duration: number) => new Promise<void>((resolve) => {
    const token = ++fadeRef.current;
    const media = playerRef.current;
    const start = media.volume;
    const steps = Math.max(1, Math.round(duration / 16));
    let step = 0;
    const timer = setInterval(() => {
      if (token !== fadeRef.current) {
        clearInterval(timer);
        resolve();
        return;
      }
      step += 1;
      const progress = Math.min(1, step / steps);
      media.volume = Math.max(0, Math.min(1, start + (target - start) * progress));
      if (progress >= 1) {
        clearInterval(timer);
        resolve();
      }
    }, 16);
  }), []);

  const stop = useCallback(() => {
    requestRef.current += 1;
    fadeRef.current += 1;
    const media = playerRef.current;
    media.pause();
    if (media.isLoaded) void media.seekTo(0);
    media.clearLockScreenControls();
    media.replace(null);
    setCurrentTrack(null);
    setError(null);
    setQueue([]);
    setTimerEndsAt(null);
    setSleepTimerSeconds(null);
  }, []);

  const playTrack = useCallback(async (track: AudioTrack, nextQueue: AudioTrack[] = [track]) => {
    const media = playerRef.current;
    if (currentTrack?.id === track.id) {
      setQueue(nextQueue.length ? nextQueue : [track]);
      if (!media.playing) {
        media.volume = 0;
        media.play();
        void fadeTo(volumeRef.current, 220);
      }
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
      // Let the outgoing sound fall away before the new one begins.
      if (media.playing) await fadeTo(0, 150);
      if (request !== requestRef.current) return;
      media.replace(playableSource);
      // replace() builds a new media element (volume 1, loop false) on web,
      // so every per-player setting has to be re-applied here.
      media.volume = 0;
      media.loop = loopRef.current || sessionLoopRef.current;
      media.setActiveForLockScreen(true, {
        title: trackTitle(track, tNow),
        artist: track.author ?? 'Still',
        albumTitle: tNow('player.album'),
        artworkUrl: track.cover,
      });
      setQueue(nextQueue.length ? nextQueue : [track]);
      setCurrentTrack(track);
      media.play();
      void fadeTo(volumeRef.current, 320);
      markRecent(track.id);
    } catch (caught) {
      if (request === requestRef.current) setError(caught instanceof Error ? caught.message : tNow('player.audioPlaybackFailed'));
    }
  }, [currentTrack?.id, fadeTo, markRecent]);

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
    if (!status.didJustFinish || loop || sessionLoop) return;
    if (currentTrack) {
      const index = queue.findIndex((item) => item.id === currentTrack.id);
      if (index >= 0 && index < queue.length - 1) next();
      // Completion is an external player event, not a render synchronization.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      else stop();
    }
  }, [status.didJustFinish, loop, sessionLoop, currentTrack, queue, next, stop]);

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
      const media = playerRef.current;
      if (media.playing) {
        void fadeTo(0, 140).then(() => media.pause());
      } else {
        media.volume = 0;
        media.play();
        void fadeTo(volumeRef.current, 220);
      }
    },
    stop,
    seekTo: async (seconds) => {
      const media = playerRef.current;
      await media.seekTo(Math.max(0, Math.min(seconds, status.duration || seconds)));
    },
    next,
    previous,
    setVolume: (value) => updateSettings({ volume: Math.max(0, Math.min(1, value)) }),
    toggleLoop: () => updateSettings({ loop: !loop }),
    setSessionLoop,
    setSleepTimer: (minutes) => {
      setSleepTimerSeconds(minutes ? minutes * 60 : null);
      setTimerEndsAt(minutes ? Date.now() + minutes * 60 * 1000 : null);
    },
    clearError: () => setError(null),
  }), [currentTrack, status, error, sleepTimerSeconds, playTrack, stop, next, previous, updateSettings, loop, fadeTo]);

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) throw new Error('useAudio must be used within AudioProvider');
  return context;
}
