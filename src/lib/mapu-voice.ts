/**
 * Browser-native voice transport for Learn with Mapu (Web Speech STT + TTS).
 * Structured behind a small transport interface so a WebSocket/Realtime audio
 * backend can replace this implementation later without touching UI components.
 */

export type MapuVoiceState = "idle" | "listening" | "thinking" | "speaking";

export interface MapuVoiceCallbacks {
  onInterimTranscript?: (text: string) => void;
  onFinalTranscript?: (text: string) => void;
  onListeningChange?: (listening: boolean) => void;
  onSpeakingChange?: (speaking: boolean) => void;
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

export function getVoiceSupport(): { stt: boolean; tts: boolean } {
  if (typeof window === "undefined") return { stt: false, tts: false };
  const win = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return {
    stt: Boolean(win.SpeechRecognition || win.webkitSpeechRecognition),
    tts: "speechSynthesis" in window,
  };
}

export class BrowserMapuVoiceTransport {
  private recognition: SpeechRecognitionInstance | null = null;
  private listening = false;
  private callbacks: MapuVoiceCallbacks;

  constructor(callbacks: MapuVoiceCallbacks = {}) {
    this.callbacks = callbacks;
  }

  updateCallbacks(callbacks: MapuVoiceCallbacks) {
    this.callbacks = callbacks;
  }

  startListening(lang: string): boolean {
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
    rec.continuous = false;
    rec.interimResults = true;

    let finalBuffer = "";
    rec.onresult = (ev) => {
      let interim = "";
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const piece = res?.[0]?.transcript ?? "";
        if (res?.isFinal) finalBuffer += `${piece} `;
        else interim += piece;
      }
      const preview = `${finalBuffer}${interim}`.trim();
      if (preview) this.callbacks.onInterimTranscript?.(preview);
    };

    rec.onerror = (ev) => {
      this.listening = false;
      this.callbacks.onListeningChange?.(false);
      if (ev?.error === "no-speech" || ev?.error === "aborted") return;
      this.callbacks.onError?.(
        ev?.error === "not-allowed"
          ? "Izin mikrofon ditolak. Aktifkan izin mikrofon di browser."
          : "Gagal menangkap suara. Coba ucapkan lagi."
      );
    };

    rec.onend = () => {
      this.listening = false;
      this.callbacks.onListeningChange?.(false);
      const committed = finalBuffer.trim();
      if (committed) {
        this.callbacks.onFinalTranscript?.(committed);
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
    }
  }

  speak(text: string, lang: string, onDone?: () => void): boolean {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onDone?.();
      return false;
    }
    window.speechSynthesis.cancel();
    // Strip markdown/newlines for smoother spoken cadence.
    const clean = text.replace(/[*_`#]/g, "").replace(/\s+/g, " ").trim();
    if (!clean) {
      onDone?.();
      return false;
    }

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = lang;
    utter.rate = 1.03;
    utter.onstart = () => this.callbacks.onSpeakingChange?.(true);
    utter.onend = () => {
      this.callbacks.onSpeakingChange?.(false);
      onDone?.();
    };
    utter.onerror = () => {
      this.callbacks.onSpeakingChange?.(false);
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
  }

  dispose() {
    this.stopListening();
    this.stopSpeaking();
  }
}
