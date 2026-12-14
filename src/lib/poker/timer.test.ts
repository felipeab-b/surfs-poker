import { describe, expect, it } from "vitest";

import {
  INITIAL_TIMER_STATE,
  MINUTE_MS,
  elapsedMs,
  getTimerSnapshot,
  pauseTimer,
  previousLevel,
  resumeTimer,
  skipLevel,
  startTimer,
  type TimerState,
} from "./timer";

const T0 = 1_700_000_000_000;
const min = (n: number) => n * MINUTE_MS;
// 20 + 20 + intervalo 10 + 20 = 70 min
const LEVELS = [
  { name: "N1", minutes: 20 },
  { name: "N2", minutes: 20 },
  { name: "INTERVALO", minutes: 10 },
  { name: "N3", minutes: 20 },
];
const started = startTimer(INITIAL_TIMER_STATE, T0);

describe("elapsedMs", () => {
  it("0 antes de iniciar", () => {
    expect(elapsedMs(INITIAL_TIMER_STATE, T0 + min(5))).toBe(0);
  });

  it("now − startedAt − totalPausedMs − pausa atual", () => {
    const state: TimerState = { startedAt: T0, totalPausedMs: min(3), pausedAt: T0 + min(10) };
    // 15 − 3 − (15 − 10) = 7
    expect(elapsedMs(state, T0 + min(15))).toBe(min(7));
  });
});

describe("getTimerSnapshot", () => {
  it("não iniciado: nível 1 com tempo cheio", () => {
    const s = getTimerSnapshot(LEVELS, INITIAL_TIMER_STATE, T0);
    expect(s).toMatchObject({ status: "not_started", levelIndex: 0, remainingMs: min(20), isLastMinute: false });
  });

  it("rodando: nível atual, restante, progresso e próximo nível", () => {
    const s = getTimerSnapshot(LEVELS, started, T0 + min(5));
    expect(s.status).toBe("running");
    expect(s.level.name).toBe("N1");
    expect(s.nextLevel.name).toBe("N2");
    expect(s.remainingMs).toBe(min(15));
    expect(s.progress).toBe(0.25);
  });

  it("troca de nível exatamente na virada", () => {
    expect(getTimerSnapshot(LEVELS, started, T0 + min(20) - 1).levelIndex).toBe(0);
    expect(getTimerSnapshot(LEVELS, started, T0 + min(20)).levelIndex).toBe(1);
    expect(getTimerSnapshot(LEVELS, started, T0 + min(45)).level.name).toBe("INTERVALO");
  });

  it("último minuto", () => {
    expect(getTimerSnapshot(LEVELS, started, T0 + min(18)).isLastMinute).toBe(false);
    const s = getTimerSnapshot(LEVELS, started, T0 + min(19.5));
    expect(s.isLastMinute).toBe(true);
    expect(s.remainingMs).toBe(30_000);
  });

  it("depois do fim, repete o último nível", () => {
    const s = getTimerSnapshot(LEVELS, started, T0 + min(75));
    expect(s.level.name).toBe("N3");
    expect(s.nextLevel.name).toBe("N3");
    expect(s.repeat).toBe(1);
    expect(s.remainingMs).toBe(min(15));
  });

  it("estrutura vazia é inválida", () => {
    expect(() => getTimerSnapshot([], started, T0)).toThrow(RangeError);
  });
});

describe("timer pausado", () => {
  const paused = pauseTimer(started, T0 + min(5));

  it("congela o tempo enquanto pausado", () => {
    const s = getTimerSnapshot(LEVELS, paused, T0 + min(30));
    expect(s.status).toBe("paused");
    expect(s.elapsedMs).toBe(min(5));
    expect(s.remainingMs).toBe(min(15));
    expect(s.levelIndex).toBe(0);
  });

  it("ao retomar, acumula o tempo pausado e continua de onde parou", () => {
    const resumed = resumeTimer(paused, T0 + min(30));
    expect(resumed).toEqual({ startedAt: T0, pausedAt: null, totalPausedMs: min(25) });
    expect(elapsedMs(resumed, T0 + min(31))).toBe(min(6));
  });

  it("várias pausas somam", () => {
    let s = resumeTimer(paused, T0 + min(10)); // 5 pausado
    s = pauseTimer(s, T0 + min(12));
    s = resumeTimer(s, T0 + min(15)); // +3 pausado
    expect(s.totalPausedMs).toBe(min(8));
    expect(elapsedMs(s, T0 + min(20))).toBe(min(12));
  });

  it("pausado no último minuto continua mostrando o mesmo restante", () => {
    const p = pauseTimer(started, T0 + min(19.5));
    const s = getTimerSnapshot(LEVELS, p, T0 + min(60));
    expect(s.levelIndex).toBe(0);
    expect(s.remainingMs).toBe(30_000);
    expect(s.isLastMinute).toBe(true);
  });
});

describe("controles", () => {
  it("iniciar duas vezes não reinicia", () => {
    expect(startTimer(started, T0 + min(5))).toBe(started);
  });

  it("pausar sem iniciar / já pausado e retomar sem pausa não fazem nada", () => {
    expect(pauseTimer(INITIAL_TIMER_STATE, T0)).toBe(INITIAL_TIMER_STATE);
    const p = pauseTimer(started, T0 + 1);
    expect(pauseTimer(p, T0 + 2)).toBe(p);
    expect(resumeTimer(started, T0 + 5)).toBe(started);
  });

  it("pular nível vai para o início do próximo", () => {
    const now = T0 + min(5);
    const s = getTimerSnapshot(LEVELS, skipLevel(LEVELS, started, now), now);
    expect(s.levelIndex).toBe(1);
    expect(s.remainingMs).toBe(min(20));
  });

  it("pular nível enquanto pausado mantém pausado", () => {
    const now = T0 + min(8);
    const p = pauseTimer(started, T0 + min(5));
    const s = getTimerSnapshot(LEVELS, skipLevel(LEVELS, p, now), now);
    expect(s.status).toBe("paused");
    expect(s.levelIndex).toBe(1);
    expect(s.remainingMs).toBe(min(20));
  });

  it("voltar nível vai para o início do anterior", () => {
    const now = T0 + min(25);
    const s = getTimerSnapshot(LEVELS, previousLevel(LEVELS, started, now), now);
    expect(s.levelIndex).toBe(0);
    expect(s.remainingMs).toBe(min(20));
  });

  it("voltar no 1º nível reinicia o nível", () => {
    const now = T0 + min(3);
    expect(elapsedMs(previousLevel(LEVELS, started, now), now)).toBe(0);
  });

  it("pular e voltar sem iniciar não fazem nada", () => {
    expect(skipLevel(LEVELS, INITIAL_TIMER_STATE, T0)).toBe(INITIAL_TIMER_STATE);
    expect(previousLevel(LEVELS, INITIAL_TIMER_STATE, T0)).toBe(INITIAL_TIMER_STATE);
  });
});
