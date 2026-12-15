"use client";

export type SfxKind = "click" | "nav" | "equip" | "flip" | "success" | "error";

// shortcut: procedural Web Audio synth instead of MP3 assets, upgrade to audio sprites if realistic foley is needed
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (document.documentElement.dataset.sfx === "false") return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  delaySec = 0,
  type: OscillatorType = "triangle",
  peakGain = 0.05
) {
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
  }

  // Warm low-pass filter keeps every sound soft and lo-fi ("tipis-tipis")
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1650, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.01);
}

export function playSfx(kind: SfxKind) {
  try {
    const ctx = getCtx();
    if (!ctx) return;

    switch (kind) {
      case "click":
        tone(ctx, 270, 175, 0.042, 0, "triangle", 0.042);
        break;
      case "nav":
        tone(ctx, 330, 470, 0.06, 0, "sine", 0.045);
        break;
      case "flip":
        tone(ctx, 310, 440, 0.05, 0, "triangle", 0.045);
        break;
      case "equip":
        tone(ctx, 392, 440, 0.055, 0, "triangle", 0.05);
        tone(ctx, 523.25, 587.33, 0.075, 0.045, "triangle", 0.052);
        break;
      case "success":
        tone(ctx, 523.25, 523.25, 0.07, 0, "triangle", 0.05);
        tone(ctx, 659.25, 659.25, 0.07, 0.055, "triangle", 0.052);
        tone(ctx, 783.99, 880, 0.12, 0.11, "sine", 0.055);
        break;
      case "error":
        tone(ctx, 195, 135, 0.095, 0, "triangle", 0.048);
        break;
    }
  } catch {
    // Never throw on blocked audio
  }
}
