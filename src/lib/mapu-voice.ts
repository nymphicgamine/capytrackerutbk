/**
 * Realtime Voice Assistant transport for Learn with Mapu:
 * 1. GeminiLiveCallTransport (Primary): Bidirectional low-latency WebSocket audio
 *    (16kHz PCM mic -> Gemini Live API -> 24kHz PCM instant voice playback)
 *    with automatic server VAD, live transcripts, and instant barge-in interruption.
 * 2. BrowserMapuVoiceTransport (Fallback & Dictation): Continuous hands-free
 *    Web Speech STT (with smart pause auto-commit) + natural TTS auto-turn loop.
 */

export type MapuVoiceState =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking";

export type MapuVoiceEngine = "gemini-live" | "handsfree-web" | null;

export interface MapuVoiceCallbacks {
  onInterimTranscript?: (text: string) => void;
  onFinalTranscript?: (text: string) => void;
  onListeningChange?: (listening: boolean) => void;
  onSpeakingChange?: (speaking: boolean) => void;
  onAudioLevel?: (level: number) => void;
  onError?: (message: string) => void;
}

export interface GeminiLiveCallbacks {
  onStateChange?: (state: MapuVoiceState) => void;
  onUserTranscript?: (text: string, isFinal: boolean) => void;
  onAssistantTranscript?: (text: string, isFinal: boolean) => void;
  onTurnCompleted?: (userText: string, assistantText: string) => void;
  onAudioLevel?: (level: number) => void;
  onEngineReady?: (engine: "gemini-live") => void;
  onFallbackNeeded?: (reason: string) => void;
  onError?: (message: string) => void;
}

interface SpeechRecognitionAlt {
  transcript: string;
}

interface SpeechRecognitionRes {
  isFinal: boolean;
  0: SpeechRecognitionAlt;
}

interface SpeechRecognitionEv {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionRes>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEv) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechCtor = new () => SpeechRecognitionInstance;

export function getVoiceSupport(): {
  stt: boolean;
  tts: boolean;
  webAudio: boolean;
} {
  if (typeof window === "undefined") {
    return { stt: false, tts: false, webAudio: false };
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const hasMic = Boolean(navigator?.mediaDevices?.getUserMedia);
  const hasAudioCtx = Boolean(win.AudioContext || win.webkitAudioContext);
  return {
    stt: Boolean(win.SpeechRecognition || win.webkitSpeechRecognition) || (hasMic && hasAudioCtx),
    tts: "speechSynthesis" in window || hasAudioCtx,
    webAudio: hasMic && hasAudioCtx && typeof WebSocket !== "undefined",
  };
}

/* ============================================================================
 * 1. GEMINI LIVE FULL-DUPLEX WEBSOCKET VOICE ASSISTANT (Instant Audio-to-Audio)
 * ========================================================================== */
const WORKLET_CODE = `
class MapuPcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buf = [];
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch && ch.length) {
      for (let i = 0; i < ch.length; i++) this._buf.push(ch[i]);
      if (this._buf.length >= 2048) {
        const chunk = new Float32Array(this._buf);
        this._buf.length = 0;
        this.port.postMessage(chunk, [chunk.buffer]);
      }
    }
    return true;
  }
}
registerProcessor("mapu-pcm-processor", MapuPcmProcessor);
`;

function downsampleTo16kInt16(
  input: Float32Array,
  inSampleRate: number
): { pcm16: Int16Array; rms: number } {
  let sumSq = 0;
  for (let i = 0; i < input.length; i++) {
    sumSq += input[i] * input[i];
  }
  const rms = Math.sqrt(sumSq / Math.max(1, input.length));

  if (inSampleRate === 16000) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return { pcm16: out, rms };
  }

  const ratio = inSampleRate / 16000;
  const outLen = Math.max(1, Math.floor(input.length / ratio));
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let acc = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      acc += input[j];
      count++;
    }
    const sample = count > 0 ? acc / count : input[start] ?? 0;
    const clamped = Math.max(-1, Math.min(1, sample));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return { pcm16: out, rms };
}

function int16ToBase64(pcm16: Int16Array): string {
  const bytes = new Uint8Array(pcm16.buffer, pcm16.byteOffset, pcm16.byteLength);
  let bin = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(bin);
}

function base64ToFloat32Pcm(b64: string): { samples: Float32Array; rms: number } {
  const bin = atob(b64);
  const byteLen = bin.length - (bin.length % 2);
  const samples = new Float32Array(byteLen / 2);
  let sumSq = 0;
  for (let i = 0; i < byteLen; i += 2) {
    const lo = bin.charCodeAt(i);
    const hi = bin.charCodeAt(i + 1);
    let val = (hi << 8) | lo;
    if (val >= 0x8000) val -= 0x10000;
    const f = val / 32768;
    samples[i / 2] = f;
    sumSq += f * f;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, samples.length));
  return { samples, rms };
}

export class GeminiLiveCallTransport {
  private ws: WebSocket | null = null;
  private audioCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private workletNode: AudioWorkletNode | ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextPlayTime = 0;
  private micMuted = false;
  private setupDone = false;
  private closedIntentionally = false;
  private userTurnBuffer = "";
  private assistantTurnBuffer = "";
  private callbacks: GeminiLiveCallbacks;

  constructor(callbacks: GeminiLiveCallbacks) {
    this.callbacks = callbacks;
  }

  updateCallbacks(callbacks: GeminiLiveCallbacks) {
    this.callbacks = callbacks;
  }

  setMicMuted(muted: boolean) {
    this.micMuted = muted;
    if (muted) this.callbacks.onAudioLevel?.(0);
  }

  async connect(opts: {
    token: string;
    model: string;
    systemInstruction: string;
    topic?: string;
    subtest: string;
  }): Promise<boolean> {
    this.dispose();
    this.closedIntentionally = false;
    this.callbacks.onStateChange?.("connecting");

    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
    } catch {
      this.callbacks.onError?.(
        "Izin mikrofon ditolak atau tidak ditemukan. Aktifkan izin mikrofon di browser."
      );
      this.callbacks.onStateChange?.("idle");
      return false;
    }

    const WinAudio =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    this.audioCtx = new WinAudio();
    if (this.audioCtx.state === "suspended") {
      await this.audioCtx.resume().catch(() => {});
    }

    const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(
      opts.token
    )}`;

    return await new Promise<boolean>((resolve) => {
      let settled = false;
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      const connectTimer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          this.dispose();
          this.callbacks.onFallbackNeeded?.("ws_connect_timeout");
          resolve(false);
        }
      }, 9000);

      ws.onopen = () => {
        const setupMsg = {
          setup: {
            model: opts.model.startsWith("models/")
              ? opts.model
              : `models/${opts.model}`,
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: "Aoede" },
                },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: {
              parts: [{ text: opts.systemInstruction }],
            },
          },
        };
        ws.send(JSON.stringify(setupMsg));
      };

      ws.onmessage = async (event) => {
        let rawText = "";
        if (typeof event.data === "string") {
          rawText = event.data;
        } else if (event.data instanceof Blob) {
          rawText = await event.data.text();
        }
        if (!rawText) return;

        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          return;
        }

        if ("setupComplete" in msg && !this.setupDone) {
          this.setupDone = true;
          window.clearTimeout(connectTimer);
          await this.startMicCapture();
          this.callbacks.onEngineReady?.("gemini-live");
          this.callbacks.onStateChange?.("listening");

          // Immediate natural greeting (<0.6s) + prevents 120s idle close
          const introPrompt = opts.topic?.trim()
            ? `Sapa aku singkat dalam 1 kalimat ramah dan ajak aku langsung menjelaskan konsep "${opts.topic.trim()}" (${opts.subtest}) pakai bahasaku sendiri.`
            : `Sapa aku singkat dalam 1 kalimat ramah sebagai Mapu dan tanyakan topik UTBK (${opts.subtest}) apa yang mau kita bahas sekarang.`;
          ws.send(
            JSON.stringify({
              realtimeInput: { text: introPrompt },
            })
          );

          if (!settled) {
            settled = true;
            resolve(true);
          }
          return;
        }

        const sc = msg.serverContent as
          | {
              interrupted?: boolean;
              turnComplete?: boolean;
              inputTranscription?: { text?: string };
              outputTranscription?: { text?: string };
              modelTurn?: {
                parts?: Array<{
                  inlineData?: { data?: string; mimeType?: string };
                }>;
              };
            }
          | undefined;

        if (!sc) return;

        // Instant Barge-In: user spoke over Mapu -> flush queued audio immediately!
        if (sc.interrupted) {
          this.clearPlaybackQueue();
          this.callbacks.onStateChange?.("listening");
        }

        if (sc.inputTranscription?.text) {
          this.userTurnBuffer += sc.inputTranscription.text;
          this.callbacks.onUserTranscript?.(this.userTurnBuffer.trim(), false);
        }

        if (sc.outputTranscription?.text) {
          this.assistantTurnBuffer += sc.outputTranscription.text;
          this.callbacks.onAssistantTranscript?.(
            this.assistantTurnBuffer.trim(),
            false
          );
        }

        if (sc.modelTurn?.parts) {
          for (const part of sc.modelTurn.parts) {
            const b64 = part.inlineData?.data;
            if (b64) {
              this.enqueuePcm24k(b64);
            }
          }
        }

        if (sc.turnComplete) {
          const finalUser = this.userTurnBuffer.trim();
          const finalAssistant = this.assistantTurnBuffer.trim();
          if (finalUser) {
            this.callbacks.onUserTranscript?.(finalUser, true);
          }
          if (finalAssistant) {
            this.callbacks.onAssistantTranscript?.(finalAssistant, true);
          }
          if (finalUser || finalAssistant) {
            this.callbacks.onTurnCompleted?.(finalUser, finalAssistant);
          }
          this.userTurnBuffer = "";
          this.assistantTurnBuffer = "";
          if (this.activeSources.size === 0) {
            this.callbacks.onStateChange?.("listening");
          }
        }
      };

      ws.onerror = () => {
        window.clearTimeout(connectTimer);
        if (!settled) {
          settled = true;
          this.dispose();
          this.callbacks.onFallbackNeeded?.("ws_error");
          resolve(false);
        }
      };

      ws.onclose = (ev) => {
        window.clearTimeout(connectTimer);
        const wasSetup = this.setupDone;
        const intentional = this.closedIntentionally;
        this.cleanupMedia();
        if (!settled) {
          settled = true;
          this.callbacks.onFallbackNeeded?.(`ws_closed_${ev.code}`);
          resolve(false);
          return;
        }
        if (!intentional && wasSetup) {
          this.callbacks.onStateChange?.("idle");
          if (ev.code === 1008) {
            this.callbacks.onError?.(
              "Panggilan suara otomatis berhenti karena hening >2 menit. Tap Mulai lagi kapan saja!"
            );
          }
        }
      };
    });
  }

  private async startMicCapture() {
    if (!this.audioCtx || !this.micStream) return;
    const ctx = this.audioCtx;
    this.sourceNode = ctx.createMediaStreamSource(this.micStream);

    const handleSamples = (samples: Float32Array) => {
      if (this.micMuted || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return;
      }
      const { pcm16, rms } = downsampleTo16kInt16(samples, ctx.sampleRate);
      if (this.activeSources.size === 0) {
        this.callbacks.onAudioLevel?.(Math.min(1, rms * 5.5));
      }
      const b64 = int16ToBase64(pcm16);
      this.ws.send(
        JSON.stringify({
          realtimeInput: {
            audio: {
              data: b64,
              mimeType: "audio/pcm;rate=16000",
            },
          },
        })
      );
    };

    try {
      if (ctx.audioWorklet) {
        const blob = new Blob([WORKLET_CODE], { type: "application/javascript" });
        const url = URL.createObjectURL(blob);
        try {
          await ctx.audioWorklet.addModule(url);
        } finally {
          URL.revokeObjectURL(url);
        }
        const worklet = new AudioWorkletNode(ctx, "mapu-pcm-processor");
        worklet.port.onmessage = (e: MessageEvent<Float32Array>) => {
          handleSamples(e.data);
        };
        this.sourceNode.connect(worklet);
        this.workletNode = worklet;
        return;
      }
    } catch {
      // Fallback to ScriptProcessorNode below
    }

    const proc = ctx.createScriptProcessor(2048, 1, 1);
    proc.onaudioprocess = (e) => {
      const ch = e.inputBuffer.getChannelData(0);
      handleSamples(new Float32Array(ch));
    };
    this.sourceNode.connect(proc);
    proc.connect(ctx.destination);
    this.workletNode = proc;
  }

  private enqueuePcm24k(b64: string) {
    if (!this.audioCtx) return;
    const ctx = this.audioCtx;
    const { samples, rms } = base64ToFloat32Pcm(b64);
    if (samples.length === 0) return;

    this.callbacks.onStateChange?.("speaking");
    this.callbacks.onAudioLevel?.(Math.min(1, rms * 4.2));

    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.015, this.nextPlayTime);
    this.nextPlayTime = startAt + buffer.duration;

    this.activeSources.add(src);
    src.onended = () => {
      this.activeSources.delete(src);
      if (this.activeSources.size === 0) {
        this.callbacks.onAudioLevel?.(0);
        this.callbacks.onStateChange?.("listening");
      }
    };
    src.start(startAt);
  }

  interruptSpeaking() {
    this.clearPlaybackQueue();
    this.callbacks.onStateChange?.("listening");
  }

  private clearPlaybackQueue() {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // Ignore already-ended nodes
      }
    }
    this.activeSources.clear();
    if (this.audioCtx) {
      this.nextPlayTime = this.audioCtx.currentTime;
    }
    this.callbacks.onAudioLevel?.(0);
  }

  private cleanupMedia() {
    this.clearPlaybackQueue();
    if (this.workletNode) {
      try {
        this.workletNode.disconnect();
      } catch {
        // Ignore
      }
      this.workletNode = null;
    }
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // Ignore
      }
      this.sourceNode = null;
    }
    if (this.micStream) {
      for (const t of this.micStream.getTracks()) t.stop();
      this.micStream = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }

  dispose() {
    this.closedIntentionally = true;
    this.setupDone = false;
    if (this.ws) {
      try {
        if (
          this.ws.readyState === WebSocket.OPEN ||
          this.ws.readyState === WebSocket.CONNECTING
        ) {
          this.ws.close(1000, "Client ended call");
        }
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    this.cleanupMedia();
  }
}

/* ============================================================================
 * 2. CONTINUOUS HANDS-FREE WEB SPEECH FALLBACK & DICTATION TRANSPORT
 * ========================================================================== */
function pickBestSpeechVoice(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;
  const prefix = lang.toLowerCase().split("-")[0];
  const matching = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(prefix)
  );
  if (matching.length === 0) return null;
  return (
    matching.find((v) => /google|natural|online|gadis|ardi/i.test(v.name)) ??
    matching[0]
  );
}

export class BrowserMapuVoiceTransport {
  private recognition: SpeechRecognitionInstance | null = null;
  private listening = false;
  private silenceTimer: number | null = null;
  private callbacks: MapuVoiceCallbacks;

  constructor(callbacks: MapuVoiceCallbacks = {}) {
    this.callbacks = callbacks;
  }

  updateCallbacks(callbacks: MapuVoiceCallbacks) {
    this.callbacks = callbacks;
  }

  startListening(lang: string, handsFreeContinuous = false): boolean {
    if (typeof window === "undefined") return false;
    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      this.callbacks.onError?.(
        "Browser ini belum mendukung pengenalan suara. Gunakan Chrome/Edge terbaru."
      );
      return false;
    }

    this.stopSpeaking();
    this.stopListening();

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = handsFreeContinuous;
    rec.interimResults = true;

    let finalBuffer = "";
    let latestPreview = "";
    let committedOnce = false;

    const commitTurnNow = () => {
      if (committedOnce) return;
      const textToCommit = (finalBuffer.trim() || latestPreview.trim());
      if (!textToCommit) return;
      committedOnce = true;
      if (this.silenceTimer) {
        window.clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }
      this.stopListening();
      this.callbacks.onFinalTranscript?.(textToCommit);
    };

    rec.onresult = (ev) => {
      let interim = "";
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const piece = res?.[0]?.transcript ?? "";
        if (res?.isFinal) finalBuffer += `${piece} `;
        else interim += piece;
      }
      latestPreview = `${finalBuffer}${interim}`.trim();
      if (latestPreview) {
        this.callbacks.onInterimTranscript?.(latestPreview);
        this.callbacks.onAudioLevel?.(0.55 + Math.random() * 0.35);
      }

      // Smart pause auto-commit (1.1s after last word) so user never has to click "Stop"
      if (handsFreeContinuous && latestPreview.length >= 3) {
        if (this.silenceTimer) window.clearTimeout(this.silenceTimer);
        this.silenceTimer = window.setTimeout(commitTurnNow, 1100);
      }
    };

    rec.onerror = (ev) => {
      if (this.silenceTimer) {
        window.clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }
      this.listening = false;
      this.callbacks.onListeningChange?.(false);
      this.callbacks.onAudioLevel?.(0);
      if (ev?.error === "no-speech" || ev?.error === "aborted") return;
      this.callbacks.onError?.(
        ev?.error === "not-allowed"
          ? "Izin mikrofon ditolak. Aktifkan izin mikrofon di browser."
          : "Gagal menangkap suara. Coba ucapkan lagi."
      );
    };

    rec.onend = () => {
      if (this.silenceTimer) {
        window.clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }
      this.listening = false;
      this.callbacks.onListeningChange?.(false);
      this.callbacks.onAudioLevel?.(0);
      if (!committedOnce) {
        const committed = (finalBuffer.trim() || latestPreview.trim());
        if (committed) {
          committedOnce = true;
          this.callbacks.onFinalTranscript?.(committed);
        }
      }
    };

    this.recognition = rec;
    try {
      rec.start();
      this.listening = true;
      this.callbacks.onListeningChange?.(true);
      return true;
    } catch {
      this.listening = false;
      this.callbacks.onListeningChange?.(false);
      this.callbacks.onError?.("Mikrofon sedang sibuk. Coba tap sekali lagi.");
      return false;
    }
  }

  stopListening() {
    if (this.silenceTimer) {
      window.clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore already-stopped recognition
      }
      this.recognition = null;
    }
    if (this.listening) {
      this.listening = false;
      this.callbacks.onListeningChange?.(false);
      this.callbacks.onAudioLevel?.(0);
    }
  }

  speak(text: string, lang: string, onDone?: () => void): boolean {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onDone?.();
      return false;
    }
    window.speechSynthesis.cancel();
    const clean = text.replace(/[*_`#]/g, "").replace(/\s+/g, " ").trim();
    if (!clean) {
      onDone?.();
      return false;
    }

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = lang;
    const preferred = pickBestSpeechVoice(lang);
    if (preferred) utter.voice = preferred;
    utter.rate = 1.06;
    utter.onstart = () => {
      this.callbacks.onSpeakingChange?.(true);
      this.callbacks.onAudioLevel?.(0.65);
    };
    utter.onend = () => {
      this.callbacks.onSpeakingChange?.(false);
      this.callbacks.onAudioLevel?.(0);
      onDone?.();
    };
    utter.onerror = () => {
      this.callbacks.onSpeakingChange?.(false);
      this.callbacks.onAudioLevel?.(0);
      onDone?.();
    };

    this.callbacks.onSpeakingChange?.(true);
    window.speechSynthesis.speak(utter);
    return true;
  }

  stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    this.callbacks.onSpeakingChange?.(false);
    this.callbacks.onAudioLevel?.(0);
  }

  dispose() {
    this.stopListening();
    this.stopSpeaking();
  }
}
