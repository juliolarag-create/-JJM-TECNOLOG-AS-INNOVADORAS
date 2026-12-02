import type { CalibratedVoiceProfile } from '../types';

let sharedAudioCtx: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let activeRaf: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function stopNaturalVoicePlayback() {
  if (activeRaf !== null) {
    cancelAnimationFrame(activeRaf);
    activeRaf = null;
  }
  if (activeSource) {
    try {
      activeSource.stop();
      activeSource.disconnect();
    } catch {
      // ignore already stopped
    }
    activeSource = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function decodeBase64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function playBase64AudioWithTimbre(options: {
  audioBase64: string;
  calibratedProfile?: CalibratedVoiceProfile | null;
  onAmplitude?: (amp: number) => void;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx || !options.audioBase64) return false;

  try {
    stopNaturalVoicePlayback();
    const arrayBuf = decodeBase64ToArrayBuffer(options.audioBase64);
    const audioBuf = await ctx.decodeAudioData(arrayBuf.slice(0));

    const source = ctx.createBufferSource();
    source.buffer = audioBuf;

    // Subtle cadence & timbre resonator matched to user's calibrated vocal sample
    const profile = options.calibratedProfile?.useUserVoiceClone ? options.calibratedProfile : null;
    if (profile) {
      const rateRatio = Math.max(0.92, Math.min(1.12, profile.cadenceWpm / 145));
      source.playbackRate.value = rateRatio;
    }

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;

    if (profile) {
      const formantFilter = ctx.createBiquadFilter();
      formantFilter.type = 'peaking';
      formantFilter.frequency.value = Math.max(110, Math.min(340, profile.basePitchHz * 1.4));
      formantFilter.Q.value = 1.1;
      formantFilter.gain.value = 3.2;

      const warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowshelf';
      warmthFilter.frequency.value = 260;
      warmthFilter.gain.value = profile.basePitchHz < 160 ? 2.5 : -1.0;

      source.connect(formantFilter);
      formantFilter.connect(warmthFilter);
      warmthFilter.connect(analyser);
    } else {
      source.connect(analyser);
    }

    analyser.connect(ctx.destination);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let stopped = false;

    const tick = () => {
      if (stopped) return;
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
      const avg = sum / dataArray.length / 160;
      options.onAmplitude?.(Math.min(1, Math.max(0.05, avg)));
      activeRaf = requestAnimationFrame(tick);
    };

    source.onended = () => {
      stopped = true;
      if (activeRaf !== null) {
        cancelAnimationFrame(activeRaf);
        activeRaf = null;
      }
      activeSource = null;
      options.onAmplitude?.(0);
      options.onEnd?.();
    };

    activeSource = source;
    options.onStart?.();
    source.start(0);
    tick();
    return true;
  } catch {
    options.onAmplitude?.(0);
    options.onEnd?.();
    return false;
  }
}

export async function playNaturalHumanVoice(options: {
  text: string;
  targetLanguage: string;
  targetBcp47: string;
  calibratedProfile?: CalibratedVoiceProfile | null;
  onAmplitude?: (amp: number) => void;
  onStart?: () => void;
  onEnd?: () => void;
}) {
  const cleanText = options.text.trim();
  if (!cleanText) return;

  stopNaturalVoicePlayback();
  options.onStart?.();

  try {
    const res = await fetch('/api/ai/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleanText,
        targetLanguage: options.targetLanguage,
        useUserClone: Boolean(options.calibratedProfile?.useUserVoiceClone),
      }),
    });
    const data = await res.json();
    if (res.ok && data.audioBase64) {
      const ok = await playBase64AudioWithTimbre({
        audioBase64: data.audioBase64,
        calibratedProfile: options.calibratedProfile,
        onAmplitude: options.onAmplitude,
        onStart: options.onStart,
        onEnd: options.onEnd,
      });
      if (ok) return;
    }
  } catch {
    // Fall through cleanly to native SpeechSynthesis fallback
  }

  // Fallback only if Gemini TTS audio cannot be fetched
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = options.targetBcp47 || 'es-MX';
    if (options.calibratedProfile?.useUserVoiceClone) {
      utter.pitch = Math.max(0.75, Math.min(1.35, options.calibratedProfile.basePitchHz / 150));
      utter.rate = Math.max(0.88, Math.min(1.15, options.calibratedProfile.cadenceWpm / 145));
    }
    let simTimer: ReturnType<typeof setInterval> | null = null;
    utter.onstart = () => {
      simTimer = setInterval(() => {
        options.onAmplitude?.(0.35 + Math.random() * 0.45);
      }, 90);
    };
    utter.onend = () => {
      if (simTimer) clearInterval(simTimer);
      options.onAmplitude?.(0);
      options.onEnd?.();
    };
    utter.onerror = () => {
      if (simTimer) clearInterval(simTimer);
      options.onAmplitude?.(0);
      options.onEnd?.();
    };
    window.speechSynthesis.speak(utter);
  } else {
    options.onAmplitude?.(0);
    options.onEnd?.();
  }
}
