import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useStillStore } from '../../store/useStillStore';
import { useAudio } from '../audio/AudioProvider';
import { builtInTracks } from '../audio/catalog';
import type { AudioTrack } from '../audio/types';
import { MeditationRecorder } from '../calendar/recording';

export type PlayerViewMode = 'expanded' | 'minimized';

export type PlayerSession = {
  trackId: string;
  totalSeconds: number;
  startedAt: number;
};

type PlayerSessionValue = {
  session: PlayerSession | null;
  track: AudioTrack | null;
  viewMode: PlayerViewMode | null;
  running: boolean;
  remainingSeconds: number;
  progress: number;
  error: string | null;
};

type PlayerCommands = {
  startSession: (track: AudioTrack, minutes: number) => void;
  expand: () => void;
  minimize: () => void;
  togglePlayback: () => void;
  stopSession: () => void;
};

const SessionContext = createContext<PlayerSessionValue | null>(null);
const CommandsContext = createContext<PlayerCommands | null>(null);
const PresenceContext = createContext(false);

/**
 * Owns the meditation session (countdown, breathing view, record) while the
 * audio element itself stays in AudioProvider. Because this provider lives
 * above the navigator, minimizing the player only hides its UI: the sound,
 * the elapsed time and the countdown keep running.
 */
export function PlayerSessionProvider({ children }: { children: ReactNode }) {
  const {
    status,
    error,
    playTrack,
    pauseAudio,
    stop: stopAudio,
    setSessionLoop,
    clearError,
  } = useAudio();
  const importedTracks = useStillStore((state) => state.importedTracks);

  const [session, setSession] = useState<PlayerSession | null>(null);
  const [viewMode, setViewMode] = useState<PlayerViewMode | null>(null);
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(0);

  const sessionRef = useRef<PlayerSession | null>(null);
  const runningRef = useRef(false);
  const remainingRef = useRef(0);
  const endsAtRef = useRef<number | null>(null);
  const recorderRef = useRef<MeditationRecorder | null>(null);
  const endingRef = useRef(false);
  /** Invalidates the result of a superseded play attempt. */
  const attemptRef = useRef(0);

  const tracks = useMemo(() => [...builtInTracks, ...importedTracks], [importedTracks]);
  const track = useMemo(
    () => (session ? tracks.find((item) => item.id === session.trackId) ?? null : null),
    [session, tracks],
  );
  const active = running && Boolean(session);

  const clearSession = useCallback((keepAudio = false) => {
    if (endingRef.current) return;
    endingRef.current = true;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    recorder?.finish();
    endsAtRef.current = null;
    sessionRef.current = null;
    runningRef.current = false;
    remainingRef.current = 0;
    setSession(null);
    setRunning(false);
    setRemaining(0);
    setViewMode(null);
    setSessionLoop(false);
    if (!keepAudio) stopAudio();
  }, [setSessionLoop, stopAudio]);

  const finalize = useCallback(() => clearSession(false), [clearSession]);

  /**
   * Freeze the countdown without ending the session. Used for user pauses and
   * when the sound itself fails: a silent session must not keep counting as
   * meditation time.
   */
  const pauseSession = useCallback(() => {
    const endsAt = endsAtRef.current;
    const left = endsAt === null
      ? remainingRef.current
      : Math.max(1, Math.ceil((endsAt - Date.now()) / 1000));
    endsAtRef.current = null;
    remainingRef.current = left;
    setRemaining(left);
    runningRef.current = false;
    setRunning(false);
    recorderRef.current?.setActive(false);
  }, []);

  const startSession = useCallback((nextTrack: AudioTrack, minutes: number) => {
    // A new session replaces any unfinished one, saving it first. Restarting
    // the same sound keeps the audio element alive instead of tearing it down.
    const previous = sessionRef.current;
    if (previous) clearSession(previous.trackId === nextTrack.id);
    endingRef.current = false;
    clearError();
    const attempt = ++attemptRef.current;

    const totalSeconds = Math.max(60, Math.round(minutes * 60));
    const next: PlayerSession = {
      trackId: nextTrack.id,
      totalSeconds,
      startedAt: Date.now(),
    };
    const recorder = new MeditationRecorder(
      {
        key: `audio-${nextTrack.id}`,
        title: nextTrack.title,
        source: nextTrack.origin === 'local' ? 'local' : 'builtin',
      },
      useStillStore.getState().addMeditationRecord,
    );
    recorder.setActive(true);
    recorderRef.current = recorder;

    sessionRef.current = next;
    runningRef.current = true;
    remainingRef.current = totalSeconds;
    endsAtRef.current = Date.now() + totalSeconds * 1000;

    setSession(next);
    setRunning(true);
    setRemaining(totalSeconds);
    setViewMode('expanded');
    setSessionLoop(true);
    // If the sound cannot start, freeze the countdown instead of recording a
    // silent session. The overlay keeps showing the reason from AudioProvider.
    void playTrack(nextTrack).then((started) => {
      if (attempt !== attemptRef.current) return;
      if (!started && sessionRef.current === next) pauseSession();
    });
  }, [clearError, clearSession, pauseSession, playTrack, setSessionLoop]);

  const togglePlayback = useCallback(() => {
    const current = sessionRef.current;
    if (!current || endingRef.current) return;

    if (runningRef.current) {
      // pauseAudio reads the live player state, unlike the 250 ms status snapshot.
      pauseAudio();
      pauseSession();
      return;
    }

    runningRef.current = true;
    setRunning(true);
    endsAtRef.current = Date.now() + remainingRef.current * 1000;
    recorderRef.current?.setActive(true);
    clearError();
    const activeTrack = tracks.find((item) => item.id === current.trackId);
    if (!activeTrack) {
      pauseSession();
      return;
    }
    const attempt = ++attemptRef.current;
    void playTrack(activeTrack).then((started) => {
      // A newer pause/resume supersedes this attempt; only a real failure of
      // the latest attempt may freeze the session.
      if (attempt !== attemptRef.current) return;
      if (!started && sessionRef.current === current && runningRef.current) pauseSession();
    });
  }, [clearError, pauseAudio, pauseSession, playTrack, tracks]);

  const expand = useCallback(() => {
    if (sessionRef.current) setViewMode('expanded');
  }, []);

  const minimize = useCallback(() => {
    if (sessionRef.current) setViewMode('minimized');
  }, []);

  useEffect(() => {
    if (!session || !running) return;
    const tick = () => {
      const endsAt = endsAtRef.current;
      const left = endsAt === null
        ? remainingRef.current
        : Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (left !== remainingRef.current) {
        remainingRef.current = left;
        setRemaining(left);
      }
      if (left <= 0) finalize();
    };
    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [finalize, running, session]);

  // Provider teardown (for example a full remount) finishes the current
  // segment instead of losing it. A page reload or app kill cannot run this.
  useEffect(() => () => {
    recorderRef.current?.finish();
    recorderRef.current = null;
  }, []);

  const sessionValue = useMemo<PlayerSessionValue>(() => ({
    session,
    track,
    viewMode,
    running: active,
    remainingSeconds: remaining,
    progress: status.duration > 0
      ? Math.min(1, Math.max(0, status.currentTime / status.duration))
      : 0,
    error: error ?? null,
  }), [active, error, remaining, session, status.currentTime, status.duration, track, viewMode]);

  const commands = useMemo<PlayerCommands>(() => ({
    startSession,
    expand,
    minimize,
    togglePlayback,
    stopSession: finalize,
  }), [expand, finalize, minimize, startSession, togglePlayback]);

  return (
    <CommandsContext.Provider value={commands}>
      <SessionContext.Provider value={sessionValue}>
        <PresenceContext.Provider value={session !== null}>{children}</PresenceContext.Provider>
      </SessionContext.Provider>
    </CommandsContext.Provider>
  );
}

export function usePlayerSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('usePlayerSession must be used within PlayerSessionProvider');
  return context;
}

/** Stable actions for screens that only need to start or change the session. */
export function usePlayerCommands() {
  const context = useContext(CommandsContext);
  if (!context) throw new Error('usePlayerCommands must be used within PlayerSessionProvider');
  return context;
}

/** True only while a session exists, so navigation chrome does not re-render on ticks. */
export function useHasPlayerSession() {
  return useContext(PresenceContext);
}
