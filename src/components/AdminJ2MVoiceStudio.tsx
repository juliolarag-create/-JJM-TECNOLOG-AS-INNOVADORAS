import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  BookOpen,
  Brain,
  CheckCircle2,
  Globe,
  Mic,
  Radio,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useLanguageCompanion } from '../context/LanguageCompanionContext';
import { playBase64AudioWithTimbre } from '../utils/naturalVoiceEngine';
import type {
  CalibratedVoiceProfile,
  J2MSelfReasoningRule,
  J2MVoiceCorpusItem,
} from '../types';

interface AdminJ2MVoiceStudioProps {
  adminToken: string;
}

const VOICE_CONTEXT_GUIDE: {
  category: J2MVoiceCorpusItem['contextCategory'];
  stageLabel: string;
  howToRead: string;
  samplePhrases: string[];
}[] = [
  {
    category: 'Saludo y Empatía',
    stageLabel: 'Apertura Cálida y Natural',
    howToRead:
      'Sonríe al leer en voz pausada y cercana (130–145 ppm), proyectando hospitalidad ejecutiva.',
    samplePhrases: [
      'Muy buenos días, qué alegría recibirte en JJM Tecnologías Innovadoras. Soy Agente J2M y estoy contigo para escucharte y ayudarte con soluciones reales.',
      'Bienvenido a nuestra sesión internacional. Cuéntame con toda confianza qué necesitas lograr hoy en tu organización.',
    ],
  },
  {
    category: 'Aclarar Dudas',
    stageLabel: '1. Aclarar Dudas',
    howToRead:
      'Vocaliza con claridad y tono sereno, evitando tecnicismos innecesarios para que cualquier persona comprenda al instante.',
    samplePhrases: [
      'En términos muy simples, digitalizamos y certificamos tus procesos bajo normas ISO y PMBOK para que tengas control total desde tu celular o computadora.',
      'No necesitas conocimientos técnicos avanzados: nosotros nos encargamos de toda la arquitectura, seguridad y capacitación de tu equipo.',
    ],
  },
  {
    category: 'Cuestionamiento Estratégico',
    stageLabel: '2. Realizar Cuestionamientos',
    howToRead:
      'Utiliza una ligera inflexión ascendente al final de cada pregunta para invitar al cliente a dialogar naturalmente.',
    samplePhrases: [
      '¿Cuál es el cuello de botella que hoy te quita más tiempo o dinero en tu operación diaria?',
      'Si pudieras automatizar hoy una sola área de tu empresa con retorno medible en treinta días, ¿por cuál empezarías?',
    ],
  },
  {
    category: 'Reflexión de Valor',
    stageLabel: '3. Reflexionar',
    howToRead:
      'Haz una pausa breve antes de la idea clave; transmite convicción reflexiva sobre el impacto de decidir hoy.',
    samplePhrases: [
      'Reflexiona un momento: cada semana sin trazabilidad ni ciberseguridad multiplica riesgos operativos que hoy puedes prevenir con una sola decisión inteligente.',
      'Tomar acción hoy no es un gasto, es blindar la continuidad, la reputación y el crecimiento de tu empresa frente a un mercado que cambia cada día.',
    ],
  },
  {
    category: 'Concretización y Contratación',
    stageLabel: '4. Concretizar y 5. Contratar',
    howToRead:
      'Tono firme, amable y resolutivo, invitando al cierre inmediato con claridad en alcance y tiempos.',
    samplePhrases: [
      'Con base en lo que conversamos, el paquete ideal para ti incluye diagnóstico, implementación certificada y soporte continuo. Podemos activarlo ahora mismo en tu carrito.',
      'Confirmemos los alcances hoy para asignarte un consultor especialista y arrancar tu proyecto esta misma semana.',
    ],
  },
  {
    category: 'Experiencia de Usuario y Alianzas',
    stageLabel: '6. Experiencia en Alianzas',
    howToRead:
      'Tono de agradecimiento genuino y cercanía para invitar al cliente a compartir su testimonio viva voz en Alianzas.',
    samplePhrases: [
      'Tu opinión viva voz es muy valiosa para nosotros: compártenos cómo fue tu experiencia y nivel de respuesta para publicarlo en nuestro portal de Alianzas.',
      'Cada alianza y testimonio verificado refleja nuestro compromiso real con la calidad, la rapidez de atención y los resultados medibles.',
    ],
  },
];

const BROADCAST_LANGUAGES = [
  { code: 'es', name: 'Español' },
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'pt', name: 'Português' },
  { code: 'zh-CN', name: 'Chino Mandarín' },
  { code: 'ja', name: 'Japonés' },
  { code: 'ar', name: 'Árabe' },
];

function estimatePitchHz(buffer: Float32Array, sampleRate: number): number {
  let rms = 0;
  for (let i = 0; i < buffer.length; i++) rms += buffer[i] * buffer[i];
  rms = Math.sqrt(rms / buffer.length);
  if (rms < 0.014) return 0;

  const minLag = Math.floor(sampleRate / 340);
  const maxLag = Math.floor(sampleRate / 75);
  let bestLag = -1;
  let bestCorr = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < buffer.length - lag; i++) corr += buffer[i] * buffer[i + lag];
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }
  if (bestLag <= 0) return 0;
  const freq = sampleRate / bestLag;
  return freq >= 75 && freq <= 340 ? Math.round(freq) : 0;
}

export const AdminJ2MVoiceStudio: React.FC<AdminJ2MVoiceStudioProps> = ({ adminToken }) => {
  const {
    refreshVoiceProfile,
    speakNaturally,
    setCalibratedProfile: setGlobalCalibratedProfile,
    setIsBotSpeaking,
    setSpeakingAmplitude,
  } = useLanguageCompanion();

  const [loading, setLoading] = useState(true);
  const [calibratedProfile, setCalibratedProfile] = useState<CalibratedVoiceProfile | null>(null);
  const [voiceCorpus, setVoiceCorpus] = useState<J2MVoiceCorpusItem[]>([]);
  const [selfReasoningRules, setSelfReasoningRules] = useState<J2MSelfReasoningRule[]>([]);
  const [activeRooms, setActiveRooms] = useState<
    { roomId: string; participantsCount: number; messagesCount: number }[]
  >([]);

  // Recording state
  const [speakerName, setSpeakerName] = useState('Ing. Julio Lara (Dirección General)');
  const [selectedContext, setSelectedContext] =
    useState<J2MVoiceCorpusItem['contextCategory']>('Saludo y Empatía');
  const [phraseText, setPhraseText] = useState(VOICE_CONTEXT_GUIDE[0].samplePhrases[0]);
  const [recording, setRecording] = useState(false);
  const [analyzingPhrase, setAnalyzingPhrase] = useState(false);
  const [liveMicLevel, setLiveMicLevel] = useState(0);
  const [livePitchHz, setLivePitchHz] = useState(0);
  const [recordFeedback, setRecordFeedback] = useState<string | null>(null);

  // Self-reasoning cycle state
  const [focusGoal, setFocusGoal] = useState('');
  const [runningSelfReason, setRunningSelfReason] = useState(false);
  const [reasonFeedback, setReasonFeedback] = useState<string | null>(null);

  // Multi-language session broadcaster state
  const [broadcastPrompt, setBroadcastPrompt] = useState(
    'Muy buenos días a todos. Soy Agente J2M: aclaremos sus dudas sobre transformación digital, reflexionemos sobre el retorno inmediato y definamos la mejor solución.'
  );
  const [broadcastStage, setBroadcastStage] = useState('Sesión Multilingüe 6 Etapas');
  const [selectedBroadcastLangs, setSelectedBroadcastLangs] = useState<string[]>(
    BROADCAST_LANGUAGES.map((l) => l.code)
  );
  const [broadcasting, setBroadcasting] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState<{
    replySpanish: string;
    diagnosticQuestion?: string;
    reflectionPrompt?: string;
    reasoningStage?: string;
    translationsByLang: Record<string, string>;
    participantsNotified: number;
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const pitchSamplesRef = useRef<number[]>([]);
  const recStartRef = useRef<number>(0);

  const loadStudio = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/j2m-studio', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        const d = await res.json();
        setCalibratedProfile(d.calibratedProfile || null);
        setVoiceCorpus(d.voiceCorpus || []);
        setSelfReasoningRules(d.selfReasoningRules || []);
        setActiveRooms(d.activeRooms || []);
      }
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    void loadStudio();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current) void audioCtxRef.current.close().catch(() => {});
    };
  }, [loadStudio]);

  const currentGuide =
    VOICE_CONTEXT_GUIDE.find((g) => g.category === selectedContext) || VOICE_CONTEXT_GUIDE[0];

  const handleSelectContext = (cat: J2MVoiceCorpusItem['contextCategory']) => {
    setSelectedContext(cat);
    const guide = VOICE_CONTEXT_GUIDE.find((g) => g.category === cat);
    if (guide && guide.samplePhrases[0]) {
      setPhraseText(guide.samplePhrases[0]);
    }
  };

  const startRecordingPhrase = async () => {
    setRecordFeedback(null);
    pitchSamplesRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);

      const floatBuf = new Float32Array(analyser.fftSize);
      const byteBuf = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getFloatTimeDomainData(floatBuf);
        analyser.getByteFrequencyData(byteBuf);
        let sum = 0;
        for (let i = 0; i < byteBuf.length; i++) sum += byteBuf[i];
        setLiveMicLevel(Math.min(100, Math.round((sum / byteBuf.length / 128) * 100)));

        const hz = estimatePitchHz(floatBuf, ctx.sampleRate);
        if (hz > 0) {
          pitchSamplesRef.current.push(hz);
          setLivePitchHz(hz);
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      const chunks: Blob[] = [];
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      recStartRef.current = Date.now();
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      mr.onstop = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
        setLiveMicLevel(0);

        const elapsedSec = Math.max(1.5, (Date.now() - recStartRef.current) / 1000);
        const words = Math.max(4, phraseText.trim().split(/\s+/).length);
        const measuredWpm = Math.max(90, Math.min(210, Math.round((words / elapsedSec) * 60)));
        const pitches = pitchSamplesRef.current;
        const measuredPitchHz =
          pitches.length > 0 ? Math.round(pitches.reduce((a, b) => a + b, 0) / pitches.length) : 134;

        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          const audioBase64 = dataUrl.split(',')[1] || undefined;
          setAnalyzingPhrase(true);
          try {
            const res = await fetch('/api/admin/j2m-studio/record-phrase', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${adminToken}`,
              },
              body: JSON.stringify({
                speakerName,
                contextCategory: selectedContext,
                phraseText,
                measuredPitchHz,
                measuredWpm,
                audioBase64,
                mimeType: blob.type || 'audio/webm',
              }),
            });
            const data = await res.json();
            if (res.ok) {
              if (data.calibratedProfile) {
                setCalibratedProfile(data.calibratedProfile);
                setGlobalCalibratedProfile(data.calibratedProfile);
              }
              if (Array.isArray(data.voiceCorpus)) setVoiceCorpus(data.voiceCorpus);
              if (Array.isArray(data.selfReasoningRules)) setSelfReasoningRules(data.selfReasoningRules);
              await refreshVoiceProfile();
              setRecordFeedback(
                `Frase grabada (${measuredPitchHz} Hz · ${measuredWpm} ppm). Agente J2M aprendió automáticamente tu entonación, generó una nueva regla de autorrazonamiento y la adaptó a 8 idiomas.`
              );
            } else {
              setRecordFeedback(data.error || 'Error guardando la grabación.');
            }
          } finally {
            setAnalyzingPhrase(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mr.start();
      setRecording(true);
    } catch {
      setRecording(false);
      setRecordFeedback(
        'Permite el acceso al micrófono en tu navegador para grabar tu voz real y calibrar el Agente J2M.'
      );
    }
  };

  const stopRecordingPhrase = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleSaveTextOnlyTraining = async () => {
    if (!phraseText.trim() || analyzingPhrase) return;
    setAnalyzingPhrase(true);
    setRecordFeedback(null);
    try {
      const res = await fetch('/api/admin/j2m-studio/record-phrase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          speakerName,
          contextCategory: selectedContext,
          phraseText,
          measuredPitchHz: calibratedProfile?.basePitchHz || 134,
          measuredWpm: calibratedProfile?.cadenceWpm || 140,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.calibratedProfile) {
          setCalibratedProfile(data.calibratedProfile);
          setGlobalCalibratedProfile(data.calibratedProfile);
        }
        if (Array.isArray(data.voiceCorpus)) setVoiceCorpus(data.voiceCorpus);
        if (Array.isArray(data.selfReasoningRules)) setSelfReasoningRules(data.selfReasoningRules);
        await refreshVoiceProfile();
        setRecordFeedback(
          'Frase y contexto programados por autoaprendizaje en el Agente J2M con adaptaciones multilingües.'
        );
      } else {
        setRecordFeedback(data.error || 'No se pudo procesar la frase.');
      }
    } finally {
      setAnalyzingPhrase(false);
    }
  };

  const handleRunSelfReasoningCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (runningSelfReason) return;
    setRunningSelfReason(true);
    setReasonFeedback(null);
    try {
      const res = await fetch('/api/admin/j2m-studio/self-reason', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ focusGoal }),
      });
      const data = await res.json();
      if (res.ok) {
        if (Array.isArray(data.selfReasoningRules)) setSelfReasoningRules(data.selfReasoningRules);
        setFocusGoal('');
        setReasonFeedback(
          `Ciclo autónomo completado: se evolucionaron ${Array.isArray(data.addedRules) ? data.addedRules.length : 2} nuevas reglas cognitivas de autoconocimiento y autorrazonamiento.`
        );
      } else {
        setReasonFeedback(data.error || 'Error ejecutando ciclo de autorrazonamiento.');
      }
    } finally {
      setRunningSelfReason(false);
    }
  };

  const handleBroadcastMultiSession = async () => {
    if (!broadcastPrompt.trim() || broadcasting) return;
    setBroadcasting(true);
    try {
      const sessionLanguages = BROADCAST_LANGUAGES.filter((l) =>
        selectedBroadcastLangs.includes(l.code)
      );
      const res = await fetch('/api/admin/j2m-studio/broadcast-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          promptText: broadcastPrompt,
          contextStage: broadcastStage,
          roomId: 'j2m-sala-global',
          sessionLanguages,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setBroadcastResult({
          replySpanish: data.reasoned?.replySpanish || data.botEntry?.originalText || '',
          diagnosticQuestion: data.reasoned?.diagnosticQuestion,
          reflectionPrompt: data.reasoned?.reflectionPrompt,
          reasoningStage: data.reasoned?.reasoningStage,
          translationsByLang: data.translationsByLang || {},
          participantsNotified: Number(data.participantsNotified || 0),
        });
        const textToSpeak = data.reasoned?.replySpanish || '';
        if (data.audioBase64) {
          const played = await playBase64AudioWithTimbre({
            audioBase64: data.audioBase64,
            calibratedProfile,
            onAmplitude: setSpeakingAmplitude,
            onStart: () => setIsBotSpeaking(true),
            onEnd: () => {
              setIsBotSpeaking(false);
              setSpeakingAmplitude(0);
            },
          });
          if (!played && textToSpeak) await speakNaturally(textToSpeak);
        } else if (textToSpeak) {
          await speakNaturally(textToSpeak);
        }
      }
    } finally {
      setBroadcasting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Executive Header */}
      <div className="p-6 border border-slate-800 bg-[#0B162C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-950 text-emerald-300 border border-emerald-500/40">
              Entrenamiento Vocal & Autorrazonamiento
            </span>
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#00355F] text-[#A7C6ED] border border-sky-400/40">
              Voz Humana Natural (Cero Robotización)
            </span>
          </div>
          <h2 className="text-xl font-bold text-white">
            Agente J2M · Estudio de Voz, Autoaprendizaje y Autorrazonamiento
          </h2>
          <p className="text-xs text-slate-300 max-w-3xl">
            Graba tus frases con tu propio timbre de voz en cada contexto de negocio para que el{' '}
            <strong className="text-white">Agente J2M</strong> evolucione de manera autónoma y converse
            en tiempo real en múltiples idiomas y sesiones simultáneas aclarando dudas, cuestionando,
            haciendo reflexionar, concretando, contratando y generando experiencias visibles en Alianzas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadStudio()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-700 bg-[#081122] text-sky-200 hover:border-sky-400 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar Estado J2M
        </button>
      </div>

      {/* Step-by-Step Admin Protocol Guide + Active Timbre Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 p-5 border border-sky-500/30 bg-[#081122] space-y-3">
          <div className="flex items-center gap-2 text-sky-300 text-xs font-bold uppercase tracking-wider">
            <BookOpen className="w-4 h-4" />
            Cómo Grabar Frases y Programar el Autorrazonamiento del Agente J2M
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-[#0B162C] border border-slate-800 space-y-1">
              <p className="font-bold text-emerald-300">Paso 1 · Elige el Contexto Conversacional</p>
              <p className="text-slate-300 leading-relaxed">
                Selecciona una de las 6 etapas (Saludo, Aclarar Dudas, Cuestionamientos, Reflexión,
                Concretización/Contratación o Experiencia en Alianzas) para variar tu intención vocal.
              </p>
            </div>
            <div className="p-3 bg-[#0B162C] border border-slate-800 space-y-1">
              <p className="font-bold text-amber-300">Paso 2 · Graba con tu Tono de Voz Natural</p>
              <p className="text-slate-300 leading-relaxed">
                {currentGuide.howToRead} Evita lectura monótona; el estudio mide tu frecuencia (Hz) y
                cadencia real (palabras/min).
              </p>
            </div>
            <div className="p-3 bg-[#0B162C] border border-slate-800 space-y-1">
              <p className="font-bold text-sky-300">Paso 3 · Autoaprendizaje y Traducción</p>
              <p className="text-slate-300 leading-relaxed">
                Al guardar cada grabación, la IA analiza tu audio, redacta una nueva regla de
                autorrazonamiento y adapta la frase a 8+ idiomas preservando tu timbre humano.
              </p>
            </div>
            <div className="p-3 bg-[#0B162C] border border-slate-800 space-y-1">
              <p className="font-bold text-purple-300">Paso 4 · Transmite en Múltiples Sesiones</p>
              <p className="text-slate-300 leading-relaxed">
                Usa el transmisor en vivo de abajo para hablar al instante en varios idiomas y
                verificar las 6 etapas antes de que los clientes interactúen en el portal.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 p-5 border border-emerald-500/30 bg-[#0B162C] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
              <AudioWaveform className="w-4 h-4" /> Perfil Vocal Activo
            </span>
            <span className="text-[10px] font-mono-tabular px-2 py-0.5 bg-[#081122] border border-slate-700 text-sky-200">
              {voiceCorpus.length} frase(s) grabada(s)
            </span>
          </div>

          {calibratedProfile ? (
            <div className="space-y-2 text-xs">
              <div className="p-2.5 bg-[#081122] border border-slate-800">
                <p className="text-[10px] text-slate-400">Hablante Maestro</p>
                <p className="font-bold text-white">{calibratedProfile.speakerName}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono-tabular">
                <div className="p-2.5 bg-[#081122] border border-slate-800">
                  <p className="text-[10px] text-slate-400">Tono Base</p>
                  <p className="font-bold text-sky-300">{calibratedProfile.basePitchHz} Hz</p>
                </div>
                <div className="p-2.5 bg-[#081122] border border-slate-800">
                  <p className="text-[10px] text-slate-400">Cadencia</p>
                  <p className="font-bold text-emerald-300">{calibratedProfile.cadenceWpm} ppm</p>
                </div>
              </div>
              <div className="p-2.5 bg-[#081122] border border-slate-800">
                <p className="text-[10px] text-slate-400">Timbre Clasificado</p>
                <p className="font-semibold text-white">{calibratedProfile.timbreLabel}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void speakNaturally(
                    `Muy buenos días, soy Agente J2M hablando con la voz calibrada y natural de ${calibratedProfile.speakerName}.`
                  )
                }
                className="w-full py-2 bg-[#0066CC] hover:bg-sky-500 text-white font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Volume2 className="w-4 h-4" /> Escuchar Timbre Actual J2M
              </button>
            </div>
          ) : (
            <div className="p-4 bg-[#081122] border border-amber-500/30 text-xs text-slate-300 space-y-2">
              <p className="font-semibold text-amber-300">Pendiente primera grabación en estudio</p>
              <p>
                Graba tu primera frase en el panel inferior para capturar tu frecuencia vocal (Hz) y
                activar tu timbre humano en los 215+ idiomas del Agente J2M.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Phrase Recorder + Multi-Context Selector */}
      <div className="p-6 border border-slate-800 bg-[#0B162C] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Mic className="w-4 h-4 text-rose-400" />
            Grabación de Frases e Información por Contexto
          </h3>
          <span className="text-[11px] text-sky-300 font-semibold">
            Etapa guía: {currentGuide.stageLabel}
          </span>
        </div>

        {/* Context Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {VOICE_CONTEXT_GUIDE.map((g) => (
            <button
              key={g.category}
              type="button"
              onClick={() => handleSelectContext(g.category)}
              className={`px-3 py-2 text-left text-[11px] font-semibold border transition-colors ${
                selectedContext === g.category
                  ? 'bg-[#00355F] border-sky-400 text-white'
                  : 'bg-[#081122] border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <span className="block text-[9px] text-sky-300 uppercase">{g.stageLabel}</span>
              <span className="line-clamp-1">{g.category}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Nombre del Hablante / Directivo
                </label>
                <input
                  type="text"
                  value={speakerName}
                  onChange={(e) => setSpeakerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#081122] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Frases Sugeridas para &ldquo;{selectedContext}&rdquo;
                </label>
                <div className="flex gap-1.5">
                  {currentGuide.samplePhrases.map((sp, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPhraseText(sp)}
                      className="flex-1 px-2.5 py-2 text-[11px] font-semibold bg-[#081122] border border-slate-700 hover:border-sky-400 text-sky-200"
                    >
                      Cargar Frase Guía #{i + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Texto o Información a Grabar y Programar en Agente J2M
              </label>
              <textarea
                rows={3}
                value={phraseText}
                onChange={(e) => setPhraseText(e.target.value)}
                placeholder="Escribe o selecciona la frase que vas a leer con tu tono natural..."
                className="w-full px-3 py-2.5 text-xs bg-[#081122] border border-slate-700 text-white"
              />
            </div>
          </div>

          <div className="lg:col-span-4 p-4 bg-[#081122] border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-sky-300">
              <span>Nivel Mic: {liveMicLevel}%</span>
              <span>Frecuencia: {livePitchHz > 0 ? `${livePitchHz} Hz` : '-- Hz'}</span>
            </div>
            <div className="w-full h-2.5 bg-slate-900 overflow-hidden border border-slate-800">
              <div
                className="h-full bg-emerald-400 transition-all duration-75"
                style={{ width: `${liveMicLevel}%` }}
              />
            </div>

            <div className="space-y-2 pt-1">
              {!recording ? (
                <button
                  type="button"
                  onClick={() => void startRecordingPhrase()}
                  disabled={analyzingPhrase}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Mic className="w-4 h-4" />
                  {analyzingPhrase ? 'Analizando Timbre y Aprendiendo...' : 'Grabar Frase con Mi Voz'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecordingPhrase}
                  className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-[#040E21] text-xs font-bold inline-flex items-center justify-center gap-2"
                >
                  <Square className="w-4 h-4" />
                  Detener, Analizar y Evolucionar J2M
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleSaveTextOnlyTraining()}
                disabled={analyzingPhrase || recording || !phraseText.trim()}
                className="w-full py-2 bg-[#00355F] hover:bg-[#004A85] border border-sky-400/40 text-white text-[11px] font-semibold disabled:opacity-50"
              >
                Programar Información Sin Micrófono (Usando Timbre Actual)
              </button>
            </div>
          </div>
        </div>

        {recordFeedback && (
          <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{recordFeedback}</span>
          </div>
        )}

        {/* Recorded Phrases & Multilingual Corpus */}
        {voiceCorpus.length > 0 && (
          <div className="pt-3 border-t border-slate-800 space-y-2.5">
            <p className="text-xs font-bold text-[#A7C6ED]">
              Frases Grabadas y Transformadas a Múltiples Idiomas ({voiceCorpus.length})
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {voiceCorpus.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 bg-[#081122] border border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-[#00355F] text-sky-200 border border-sky-500/30">
                      {item.contextCategory}
                    </span>
                    <span className="text-[10px] font-mono-tabular text-emerald-300">
                      {item.measuredPitchHz} Hz · {item.measuredWpm} ppm · {item.emotionalTone}
                    </span>
                  </div>
                  <p className="text-white font-medium italic">&ldquo;{item.phraseText}&rdquo;</p>
                  <p className="text-[11px] text-sky-300">
                    Aprendizaje autónomo: {item.selfLearnedInsight}
                  </p>
                  {item.audioDataUrl && (
                    <audio controls src={item.audioDataUrl} className="w-full h-8" />
                  )}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {Object.entries(item.multilingualAdaptations).map(([code, translated]) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => void speakNaturally(translated, code, code)}
                        title={translated}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] bg-[#0B162C] border border-slate-700 hover:border-emerald-400 text-slate-200"
                      >
                        <Volume2 className="w-3 h-3 text-emerald-400" />
                        {code.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Self-Knowledge, Self-Evolution & Self-Reasoning Console (6 Stages) */}
      <div className="p-6 border border-slate-800 bg-[#0B162C] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Brain className="w-4 h-4 text-purple-400" />
              Motor de Autoconocimiento, Autoevolución y Autorrazonamiento (6 Etapas)
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              El Agente J2M razona continuamente qué preguntas formular, cómo generar reflexión de valor y
              cómo guiar al cliente hacia la contratación y publicación de su experiencia en Alianzas.
            </p>
          </div>
        </div>

        {/* 6 Conversational Stages Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
          {[
            '1. Aclarar Dudas',
            '2. Realizar Cuestionamientos',
            '3. Reflexión de Valor',
            '4. Concretizar',
            '5. Contratar',
            '6. Experiencia -> Alianzas',
          ].map((stageName) => {
            const count = selfReasoningRules.filter((r) => r.stage === stageName).length;
            return (
              <div
                key={stageName}
                className="p-2.5 bg-[#081122] border border-slate-800 flex items-center justify-between gap-2"
              >
                <span className="font-semibold text-white truncate">{stageName}</span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono-tabular bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                  {count}
                </span>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleRunSelfReasoningCycle} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={focusGoal}
            onChange={(e) => setFocusGoal(e.target.value)}
            placeholder="Enfoque opcional para evolución cognitiva (ej. mejorar objeciones de presupuesto y reflexión sobre ciberseguridad)..."
            className="md:col-span-8 px-3.5 py-2.5 text-xs bg-[#081122] border border-slate-700 text-white"
          />
          <button
            type="submit"
            disabled={runningSelfReason}
            className="md:col-span-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-[#0066CC] hover:bg-sky-500 text-white disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {runningSelfReason
              ? 'Autorrazonando y Evolucionando...'
              : 'Ejecutar Ciclo de Autorrazonamiento IA'}
          </button>
        </form>

        {reasonFeedback && (
          <p className="p-3 bg-purple-950/50 border border-purple-400/40 text-xs text-purple-200">
            {reasonFeedback}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
          {selfReasoningRules.map((rule) => (
            <div key={rule.id} className="p-4 bg-[#081122] border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#00355F] text-sky-200 border border-sky-400/40">
                  {rule.stage}
                </span>
                <span className="text-[10px] font-mono-tabular text-emerald-300">
                  Confianza {Math.round(rule.confidenceScore * 100)}% · {rule.evolvedAt}
                </span>
              </div>
              <p className="font-semibold text-white">Contexto: {rule.triggerContext}</p>
              <p className="text-slate-300">
                <strong className="text-purple-300">Autorrazonamiento:</strong> {rule.cognitiveHypothesis}
              </p>
              <p className="text-slate-200 bg-[#0B162C] p-2.5 border border-slate-800">
                <strong className="text-emerald-300">Estrategia Activa:</strong>{' '}
                {rule.conversationalStrategy}
              </p>
              <p className="text-[10px] text-slate-400">{rule.evolutionNote}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Real-Time Multi-Language & Multi-Session Conversational Broadcaster */}
      <div className="p-6 border border-slate-800 bg-[#0B162C] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400" />
              Transformación y Emisión Simultánea en Múltiples Idiomas y Sesiones
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Envía un mensaje o escenario desde Administración para que el Agente J2M autorrazone,
              emita con tu timbre natural y actualice en tiempo real la sala multiusuario{' '}
              <span className="font-mono-tabular text-sky-300">j2m-sala-global</span>.
            </p>
          </div>
          <span className="text-[11px] font-mono-tabular px-2.5 py-1 bg-[#081122] border border-slate-700 text-emerald-300">
            Salas activas: {activeRooms.length} · Participantes:{' '}
            {activeRooms.reduce((acc, r) => acc + r.participantsCount, 0)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Contexto de la Sesión
            </label>
            <input
              type="text"
              value={broadcastStage}
              onChange={(e) => setBroadcastStage(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#081122] border border-slate-700 text-white"
            />
          </div>
          <div className="md:col-span-8">
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Idiomas Simultáneos en Vivo
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BROADCAST_LANGUAGES.map((lang) => {
                const active = selectedBroadcastLangs.includes(lang.code);
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() =>
                      setSelectedBroadcastLangs((prev) =>
                        prev.includes(lang.code)
                          ? prev.length > 1
                            ? prev.filter((c) => c !== lang.code)
                            : prev
                          : [...prev, lang.code]
                      )
                    }
                    className={`px-2.5 py-1 text-[11px] font-semibold border ${
                      active
                        ? 'bg-[#00355F] border-sky-400 text-white'
                        : 'bg-[#081122] border-slate-700 text-slate-400'
                    }`}
                  >
                    {lang.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={broadcastPrompt}
            onChange={(e) => setBroadcastPrompt(e.target.value)}
            placeholder="Mensaje o duda de cliente para probar las 6 etapas y emitir a todos los idiomas..."
            className="flex-1 px-3.5 py-2.5 text-xs bg-[#081122] border border-slate-700 text-white"
          />
          <button
            type="button"
            onClick={() => void handleBroadcastMultiSession()}
            disabled={broadcasting || !broadcastPrompt.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
            {broadcasting ? 'Razonando y Emitiendo...' : 'Emitir en Vivo (Voz + Multilingüe)'}
          </button>
        </div>

        {broadcastResult && (
          <div className="p-4 bg-[#081122] border border-emerald-500/40 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-emerald-300">
                Etapa Aplicada: {broadcastResult.reasoningStage || 'Autorrazonamiento Activo'}
              </span>
              <span className="text-[11px] text-sky-300">
                Transmitido a {broadcastResult.participantsNotified} participante(s) en sala
              </span>
            </div>
            <p className="text-white leading-relaxed">{broadcastResult.replySpanish}</p>
            {broadcastResult.diagnosticQuestion && (
              <p className="text-amber-200 bg-[#0B162C] p-2.5 border border-amber-500/30">
                <strong>Cuestionamiento:</strong> {broadcastResult.diagnosticQuestion}
              </p>
            )}
            {broadcastResult.reflectionPrompt && (
              <p className="text-sky-200 bg-[#0B162C] p-2.5 border border-sky-500/30">
                <strong>Reflexión:</strong> {broadcastResult.reflectionPrompt}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
              {Object.entries(broadcastResult.translationsByLang).map(([code, txt]) => (
                <div key={code} className="p-2.5 bg-[#0B162C] border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-sky-300 flex items-center gap-1">
                      <Globe className="w-3 h-3" /> {code.toUpperCase()}
                    </span>
                    <button
                      type="button"
                      onClick={() => void speakNaturally(txt, code, code)}
                      className="text-[10px] text-emerald-300 hover:underline inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3" /> Oír
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">{txt}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
