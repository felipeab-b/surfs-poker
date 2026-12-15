"use client";

/**
 * Sons curtos gerados com Web Audio (sem arquivos). O navegador só libera áudio
 * depois de um toque do usuário: chame `unlockAudio()` num clique.
 */
let ctx: AudioContext | null = null;

export function unlockAudio(): boolean {
  if (typeof window === "undefined") return false;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return true;
}

function tone(freq: number, start: number, duration: number, gain = 0.25) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  const t = ctx.currentTime + start;
  vol.gain.setValueAtTime(0.0001, t);
  vol.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  vol.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(vol).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

/** Troca de nível: arpejo ascendente. */
export function playLevelChange() {
  tone(523.25, 0, 0.35);
  tone(659.25, 0.12, 0.35);
  tone(783.99, 0.24, 0.6);
}

/** Falta 1 minuto: três bipes. */
export function playOneMinute() {
  tone(880, 0, 0.15, 0.2);
  tone(880, 0.25, 0.15, 0.2);
  tone(880, 0.5, 0.15, 0.2);
}
