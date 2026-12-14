/**
 * Timer sem websocket: o estado fica no banco e cada cliente calcula sozinho.
 * `elapsed = now − startedAt − totalPausedMs − (pausedAt ? now − pausedAt : 0)`
 * Todos os instantes em milissegundos (epoch).
 */
export interface TimerState {
  startedAt: number | null;
  pausedAt: number | null;
  totalPausedMs: number;
}

export interface TimedLevel {
  minutes: number;
}

export type TimerStatus = "not_started" | "running" | "paused";

export interface TimerSnapshot<L extends TimedLevel> {
  status: TimerStatus;
  elapsedMs: number;
  levelIndex: number;
  level: L;
  /** Próximo nível; depois do último, o último se repete. */
  nextLevel: L;
  /** Quantas vezes o último nível já se repetiu (0 enquanto dentro da estrutura). */
  repeat: number;
  levelElapsedMs: number;
  remainingMs: number;
  /** 0 → 1 dentro do nível atual. */
  progress: number;
  /** Último minuto do nível (relógio pulsa em vermelho, som de alerta). */
  isLastMinute: boolean;
}

export const MINUTE_MS = 60_000;

export const INITIAL_TIMER_STATE: TimerState = {
  startedAt: null,
  pausedAt: null,
  totalPausedMs: 0,
};

export function levelDurationMs(level: TimedLevel): number {
  return level.minutes * MINUTE_MS;
}

export function timerStatus(state: TimerState): TimerStatus {
  if (state.startedAt === null) return "not_started";
  return state.pausedAt === null ? "running" : "paused";
}

export function elapsedMs(state: TimerState, now: number): number {
  if (state.startedAt === null) return 0;
  const pausedNow = state.pausedAt !== null ? now - state.pausedAt : 0;
  return Math.max(0, now - state.startedAt - state.totalPausedMs - pausedNow);
}

function assertLevels(levels: readonly TimedLevel[]) {
  if (levels.length === 0) throw new RangeError("A estrutura precisa de pelo menos 1 nível");
  if (levels.some((l) => !(l.minutes > 0))) {
    throw new RangeError("Todo nível precisa ter duração > 0");
  }
}

interface LevelPosition {
  index: number;
  repeat: number;
  startMs: number;
  endMs: number;
}

/** Em qual nível está um dado tempo decorrido (repetindo o último depois do fim). */
function locate(levels: readonly TimedLevel[], elapsed: number): LevelPosition {
  assertLevels(levels);
  let startMs = 0;
  for (let i = 0; i < levels.length; i++) {
    const endMs = startMs + levelDurationMs(levels[i]!);
    if (elapsed < endMs) return { index: i, repeat: 0, startMs, endMs };
    if (i < levels.length - 1) startMs = endMs;
  }
  // Passou do fim: o último nível se repete.
  const lastIndex = levels.length - 1;
  const lastDuration = levelDurationMs(levels[lastIndex]!);
  const repeat = Math.floor((elapsed - startMs) / lastDuration);
  const repeatStart = startMs + repeat * lastDuration;
  return { index: lastIndex, repeat, startMs: repeatStart, endMs: repeatStart + lastDuration };
}

export function getTimerSnapshot<L extends TimedLevel>(
  levels: readonly L[],
  state: TimerState,
  now: number,
): TimerSnapshot<L> {
  const elapsed = elapsedMs(state, now);
  const pos = locate(levels, elapsed);
  const status = timerStatus(state);
  const duration = pos.endMs - pos.startMs;
  const levelElapsedMs = elapsed - pos.startMs;
  const remainingMs = pos.endMs - elapsed;

  return {
    status,
    elapsedMs: elapsed,
    levelIndex: pos.index,
    level: levels[pos.index]!,
    nextLevel: levels[Math.min(pos.index + 1, levels.length - 1)]!,
    repeat: pos.repeat,
    levelElapsedMs,
    remainingMs,
    progress: levelElapsedMs / duration,
    isLastMinute: status !== "not_started" && remainingMs <= MINUTE_MS,
  };
}

/* ---------- Controles do admin (transições puras de estado) ---------- */

export function startTimer(state: TimerState, now: number): TimerState {
  if (state.startedAt !== null) return state;
  return { startedAt: now, pausedAt: null, totalPausedMs: 0 };
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  if (timerStatus(state) !== "running") return state;
  return { ...state, pausedAt: now };
}

export function resumeTimer(state: TimerState, now: number): TimerState {
  if (timerStatus(state) !== "paused") return state;
  return {
    ...state,
    pausedAt: null,
    totalPausedMs: state.totalPausedMs + (now - state.pausedAt!),
  };
}

/** Desloca `startedAt` para que o tempo decorrido passe a ser `targetElapsed`. */
function seek(state: TimerState, now: number, targetElapsed: number): TimerState {
  if (state.startedAt === null) return state;
  const delta = elapsedMs(state, now) - targetElapsed;
  return { ...state, startedAt: state.startedAt + delta };
}

/** Pula para o início do próximo nível. */
export function skipLevel(
  levels: readonly TimedLevel[],
  state: TimerState,
  now: number,
): TimerState {
  return seek(state, now, locate(levels, elapsedMs(state, now)).endMs);
}

/** Volta para o início do nível anterior (no 1º nível, reinicia o nível). */
export function previousLevel(
  levels: readonly TimedLevel[],
  state: TimerState,
  now: number,
): TimerState {
  const pos = locate(levels, elapsedMs(state, now));
  if (pos.startMs === 0) return seek(state, now, 0);
  return seek(state, now, locate(levels, pos.startMs - 1).startMs);
}
