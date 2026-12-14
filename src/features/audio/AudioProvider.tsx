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
  /** Resolves to false when the sound could not be started. */
  playTrack: (track: AudioTrack) => Promise<boolean>;
  togglePlayback: () => void;
  /** Stops the sound even if the status snapshot has not caught up yet. */
  pauseAudio: () => void;
  stop: () => void;
  /**
   * A meditation session keeps its sound going for the whole countdown without
   * changing the listener's own loop preference.
   */
  setSessionLoop: (active: boolean) => void;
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
  playTrack: async () => false,
  togglePlayback: noop,
  pauseAudio: noop,
  stop: noop,
  setSessionLoop: noop,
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
  const [error, setError] = useState<string | null>(null);
  const [sessionLoop, setSessionLoop] = useState(false);
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const playerRef = useRef(player);
  const volume = useStillStore((state) => state.settings.volume);
  const loop = useStillStore((state) => state.settings.loop);
  const markRecent = useStillStore((state) => state.markRecent);
  const updateTrackDuration = useStillStore((state) => state.updateTrackDuration);
  const requestRef = useRef(0);
  const volumeRef = useRef(volume);
  const loopRef = useRef(loop);
  const sessionLoopRef = useRef(sessionLoop);
  const fadeRef = useRef(0);
  const pauseTokenRef = useRef(0);
  const statusRef = useRef(status);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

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

  const pauseAudio = useCallback(() => {
    const media = playerRef.current;
    // Pause even if the status says "not playing yet": a pending load can
    // still start after the session has been paused.
    const token = ++pauseTokenRef.current;
    void fadeTo(0, 140).then(() => {
      // A resume may have happened during the fade; only pause if it did not.
      if (token === pauseTokenRef.current) media.pause();
    });
  }, [fadeTo]);

  /**
   * `play()` returns before the media is usable on both platforms. Waiting for
   * the first load status (or an error) lets the session refuse to count time
   * when a file exists but cannot actually be decoded.
   */
  const waitForPlayback = useCallback(async (request: number) => {
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline) {
      if (request !== requestRef.current) return false;
      const current = statusRef.current;
      if (current.error) return false;
      if (current.isLoaded) return true;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    // Local files should be ready well within this window. Treating a timeout
    // as a failure is safer than counting minutes of silence.
    return false;
  }, []);

  const stop = useCallback(() => {
    requestRef.current += 1;
    fadeRef.current += 1;
    pauseTokenRef.current += 1;
    const media = playerRef.current;
    media.pause();
    if (media.isLoaded) void media.seekTo(0);
    media.clearLockScreenControls();
    media.replace(null);
    setCurrentTrack(null);
    setError(null);
  }, []);

  const playTrack = useCallback(async (track: AudioTrack): Promise<boolean> => {
    const media = playerRef.current;
    // Any new play cancels a scheduled pause from the fade-out.
    pauseTokenRef.current += 1;
    // A track whose media errored is reloaded from scratch instead of resumed.
    if (currentTrack?.id === track.id && !statusRef.current.error) {
      if (!media.playing) {
        setError(null);
        media.volume = 0;
        media.play();
        void fadeTo(volumeRef.current, 220);
      } else {
        void fadeTo(volumeRef.current, 120);
      }
      return true;
    }
    const request = ++requestRef.current;
    try {
      setError(null);
      const playableSource: AudioSource = track.origin === 'builtin'
        ? track.source ?? null
        : { uri: await getPlayableAudioUri(track), name: track.title };
      if (!playableSource) throw new Error(tNow('player.audioUnavailable'));
      if (request !== requestRef.current) return false;
      // Let the outgoing sound fall away before the new one begins.
      if (media.playing) await fadeTo(0, 150);
      if (request !== requestRef.current) return false;
      media.replace(playableSource);
      // replace() builds a new media element (volume 1, loop false) on web,
      // so every per-player setting has to be re-applied here.
      media.volume = 0;
      media.loop = loopRef.current || sessionLoopRef.current;
      // The previous track's loaded status must not make the new source look
      // ready before its own load/error status arrives.
      statusRef.current = { ...statusRef.current, isLoaded: false, error: null };
      media.setActiveForLockScreen(true, {
        title: trackTitle(track, tNow),
        artist: track.author ?? 'Still',
        albumTitle: tNow('player.album'),
        artworkUrl: track.cover,
      });
      setCurrentTrack(track);
      media.play();
      void fadeTo(volumeRef.current, 320);
      markRecent(track.id);
      const started = await waitForPlayback(request);
      if (!started && request === requestRef.current && !statusRef.current.error) {
        setError(tNow('player.audioPlaybackFailed'));
      }
      return started;
    } catch (caught) {
      if (request === requestRef.current) {
        setError(caught instanceof Error ? caught.message : tNow('player.audioPlaybackFailed'));
      }
      return false;
    }
  }, [currentTrack?.id, fadeTo, markRecent, waitForPlayback]);

  useEffect(() => {
    if (!status.didJustFinish || loop || sessionLoop) return;
    // Completion is an external player event, not a render synchronization.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    stop();
  }, [status.didJustFinish, loop, sessionLoop, stop]);

  useEffect(() => {
    if (currentTrack?.origin === 'local' && status.duration > 0 && Math.abs(status.duration - currentTrack.duration) > 1) {
      updateTrackDuration(currentTrack.id, status.duration);
    }
  }, [currentTrack, status.duration, updateTrackDuration]);

  useEffect(() => () => player.clearLockScreenControls(), [player]);

  const value = useMemo<AudioContextValue>(() => ({
    currentTrack,
    status,
    error: error ?? status.error,
    playTrack,
    togglePlayback: () => {
      if (!currentTrack) return;
      const media = playerRef.current;
      if (media.playing) {
        pauseAudio();
      } else {
        pauseTokenRef.current += 1;
        media.volume = 0;
        media.play();
        void fadeTo(volumeRef.current, 220);
      }
    },
    pauseAudio,
    stop,
    setSessionLoop,
    clearError: () => setError(null),
  }), [currentTrack, status, error, playTrack, stop, fadeTo, pauseAudio]);

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) throw new Error('useAudio must be used within AudioProvider');
  return context;
}
