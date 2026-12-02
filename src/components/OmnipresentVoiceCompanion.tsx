import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  AudioWaveform,
  CheckCircle2,
  Glasses,
  Globe,
  Languages,
  MapPin,
  Mic,
  MicOff,
  Pin,
  Plus,
  Search,
  Send,
  ShoppingCart,
  Square,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  COUNTRY_LANGUAGE_PRESETS,
  WORLD_LANGUAGES_200,
  detectCountryPresetFromBrowser,
} from '../data/worldLanguages200';
import { useLanguageCompanion } from '../context/LanguageCompanionContext';
import { Chatbot3DAvatar, type AvatarMood } from './Chatbot3DAvatar';
import { SignLanguageInterpreterBox, type SignGlossStep } from './SignLanguageInterpreterBox';
import { playBase64AudioWithTimbre } from '../utils/naturalVoiceEngine';
import type { CartLineItem, PublicTab, WorkspaceMode } from '../types';

interface SpeechRecognitionAlt {
  transcript: string;
}
interface SpeechRecognitionRes {
  [index: number]: SpeechRecognitionAlt;
}
interface SpeechRecognitionEvt {
  results: ArrayLike<SpeechRecognitionRes>;
}
interface SpeechRecognitionInst {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEvt) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface OmnipresentVoiceCompanionProps {
  workspaceMode: WorkspaceMode;
  activeTab: PublicTab;
  onOpenFullVR: (service?: { division: string; service: string; priceMxn: number }) => void;
  onAddCartItem?: (item: Omit<CartLineItem, 'id'>) => void;
  onOpenCart?: () => void;
}

interface RecommendedServicePayload {
  hasRecommendation: boolean;
  division: string;
  service: string;
  priceMxn: number;
}

interface G2MParticipant {
  id: string;
  userName: string;
  langCode: string;
  langName: string;
  dialect: string;
  joinedAt: string;
}

interface G2MRoomMessage {
  id: string;
  sender: string;
  isBot: boolean;
  sourceLangCode: string;
  originalText: string;
  translationsByLang: Record<string, string>;
  diagnosticQuestion?: string;
  reflectionPrompt?: string;
  reasoningStage?: string;
  inviteExperienceReview?: boolean;
  mood?: string;
  mimicryAction?: string;
  signLanguageGloss?: SignGlossStep[];
  recommendedService?: RecommendedServicePayload;
  timestamp: string;
}

const DEFAULT_10_SESSION_LANG_CODES = ['es', 'en', 'fr', 'de', 'pt', 'zh-CN', 'ja', 'ar', 'ko', 'ru'];

const MULTILINGUAL_MORNING_GREETINGS: {
  code: string;
  bcp47: string;
  label: string;
  phrase: string;
}[] = [
  { code: 'es', bcp47: 'es-MX', label: 'Español', phrase: '¡Muy buenos días! Soy Agente J2M, qué alegría saludarte hoy.' },
  { code: 'en', bcp47: 'en-US', label: 'English', phrase: 'Very good morning! I am Agent J2M, happy to welcome you.' },
  { code: 'fr', bcp47: 'fr-FR', label: 'Français', phrase: 'Très bonjour ! Je suis Agent J2M, ravi de vous accueillir.' },
  { code: 'de', bcp47: 'de-DE', label: 'Deutsch', phrase: 'Guten Morgen! Ich bin Agent J2M und freue mich sehr.' },
  { code: 'pt', bcp47: 'pt-BR', label: 'Português', phrase: 'Muito bom dia! Sou Agente J2M, com muita alegria para ajudar.' },
  { code: 'zh-CN', bcp47: 'zh-CN', label: '中文', phrase: '早上好！我是 Agente J2M，很高兴为您服务。' },
  { code: 'ja', bcp47: 'ja-JP', label: '日本語', phrase: 'おはようございます！私はAgente J2Mです。喜んでお手伝いします。' },
  { code: 'ar', bcp47: 'ar-SA', label: 'العربية', phrase: 'صباح الخير! أنا Agente J2M، يسعدني الترحيب بك اليوم.' },
  { code: 'ko', bcp47: 'ko-KR', label: '한국어', phrase: '좋은 아침입니다! 저는 Agente J2M이며 기쁘게 도와드리겠습니다.' },
  { code: 'ru', bcp47: 'ru-RU', label: 'Русский', phrase: 'Доброе утро! Я Agente J2M, искренне рад приветствовать вас.' },
];

const CALIBRATION_PROMPTS = [
  'Muy buenos días y bienvenidos a JJM Tecnologías Innovadoras. Soy Agente J2M, tu asistente personal en línea para explicarte con alegría cada solución.',
  'Te acompaño en tiempo real con normas ISO 9000, ciberseguridad, desarrollo a la medida y formación multilingüe con lenguaje de señas y mímica inclusiva.',
  'Dime qué meta o necesidad tienes en tu empresa hoy mismo; juntos reflexionaremos, elegiremos el mejor servicio y prepararemos tu contratación paso a paso.',
];

function getTimeGreeting(): 'Buenos días' | 'Buenas tardes' | 'Buenas noches' {
  const hr = new Date().getHours();
  if (hr < 12) return 'Buenos días';
  if (hr < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

// Autocorrelation pitch estimator in Hz from microphone Float32 PCM buffer
function estimatePitchHz(buffer: Float32Array, sampleRate: number): number {
  let rms = 0;
  for (let i = 0; i < buffer.length; i++) rms += buffer[i] * buffer[i];
  rms = Math.sqrt(rms / buffer.length);
  if (rms < 0.015) return 0;

  const minLag = Math.floor(sampleRate / 340);
  const maxLag = Math.floor(sampleRate / 75);
  let bestLag = -1;
  let bestCorr = 0;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < buffer.length - lag; i++) {
      corr += buffer[i] * buffer[i + lag];
    }
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }
  if (bestLag <= 0) return 0;
  const freq = sampleRate / bestLag;
  return freq >= 75 && freq <= 340 ? Math.round(freq) : 0;
}

export const OmnipresentVoiceCompanion: React.FC<OmnipresentVoiceCompanionProps> = ({
  workspaceMode,
  activeTab,
  onOpenFullVR,
  onAddCartItem,
  onOpenCart,
}) => {
  const {
    countryPreset,
    selectedLanguage,
    selectedDialect,
    autoTranslatePage,
    isTranslatingPage,
    setCountryByCode,
    setLanguageByCode,
    setSelectedDialect,
    setAutoTranslatePage,
    calibratedProfile,
    setCalibratedProfile,
    toggleUserVoiceClone,
    signGlosses,
    setSignGlosses,
    signSubtitle,
    setSignSubtitle,
    showGlobalSignBox,
    setShowGlobalSignBox,
    isBotSpeaking,
    speakingAmplitude,
    setIsBotSpeaking,
    setSpeakingAmplitude,
    speakNaturally,
    stopSpeaking,
  } = useLanguageCompanion();

  const timeGreeting = getTimeGreeting();

  const [open, setOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<'voz3d' | 'sala10' | 'idiomas' | 'timbre' | 'senas'>('voz3d');
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inputText, setInputText] = useState('');
  const [langSearch, setLangSearch] = useState('');

  // Agente J2M Congruent Facial/Bodily Mood & Mimicry State (starts joyful & visible!)
  const [avatarMood, setAvatarMood] = useState<AvatarMood>('alegria');
  const [mimicryAction, setMimicryAction] = useState<string>(
    'Sonrisa radiante, rostro visible y saludo alegre de muy buenos días'
  );
  const [greetingTourRunning, setGreetingTourRunning] = useState<boolean>(false);
  const greetingTourAbortRef = useRef<boolean>(false);

  // Multi-user WebSocket Room & 10 Simultaneous Language Sessions
  const [roomId, setRoomId] = useState('j2m-sala-global');
  const [participantName, setParticipantName] = useState('Ing. Julio Lara');
  const [wsConnected, setWsConnected] = useState(false);
  const [roomParticipants, setRoomParticipants] = useState<G2MParticipant[]>([]);
  const [roomMessages, setRoomMessages] = useState<G2MRoomMessage[]>([]);
  const [session10LangCodes, setSession10LangCodes] = useState<string[]>(DEFAULT_10_SESSION_LANG_CODES);
  const [multiSessionEnabled, setMultiSessionEnabled] = useState<boolean>(true);
  const [addLangCode, setAddLangCode] = useState<string>('it');
  const wsRef = useRef<WebSocket | null>(null);
  const lastLocalBotIdRef = useRef<string>('');

  // Quick Text & Voice Translator inside Idiomas Tab
  const [quickTransText, setQuickTransText] = useState('');
  const [quickTransOutput, setQuickTransOutput] = useState('');
  const [quickTransLoading, setQuickTransLoading] = useState(false);

  // Voice Calibration Recorder State
  const [sampleIdx, setSampleIdx] = useState(0);
  const [recordingSample, setRecordingSample] = useState(false);
  const [liveMicLevel, setLiveMicLevel] = useState(0);
  const [livePitchHz, setLivePitchHz] = useState(0);
  const [capturedSamplesCount, setCapturedSamplesCount] = useState(0);
  const [calibratingAI, setCalibratingAI] = useState(false);
  const [calibrationStatus, setCalibrationStatus] = useState('');
  const [speakerNameInput, setSpeakerNameInput] = useState('Ing. Julio Lara');

  // Stage 6 UX Experience -> Alianzas Form State
  const [showExperienceForm, setShowExperienceForm] = useState(false);
  const [uxOrgName, setUxOrgName] = useState('');
  const [uxPersonName, setUxPersonName] = useState('');
  const [uxServiceName, setUxServiceName] = useState('Consultoría y Transformación Digital JJM');
  const [uxQuote, setUxQuote] = useState('');
  const [uxResponseScore, setUxResponseScore] = useState(99);
  const [uxQualityScore, setUxQualityScore] = useState(5.0);
  const [uxScore, setUxScore] = useState(5.0);
  const [submittingUx, setSubmittingUx] = useState(false);
  const [uxSubmittedMsg, setUxSubmittedMsg] = useState<string | null>(null);

  const sampleRecorderRef = useRef<MediaRecorder | null>(null);
  const sampleAudioCtxRef = useRef<AudioContext | null>(null);
  const sampleRafRef = useRef<number | null>(null);
  const pitchMeasurementsRef = useRef<number[]>([]);
  const sampleStartTimeRef = useRef<number>(0);

  const [messages, setMessages] = useState<
    {
      role: 'user' | 'assistant';
      spanishText: string;
      translatedText: string;
      diagnosticQuestion?: string;
      reflectionPrompt?: string;
      reasoningStage?: string;
      inviteExperienceReview?: boolean;
      mood?: string;
      mimicryAction?: string;
      signGloss?: SignGlossStep[];
      recommendedService?: RecommendedServicePayload;
      translationsByLang?: Record<string, string>;
    }[]
  >([
    {
      role: 'assistant',
      spanishText: `${timeGreeting}, soy Agente J2M, tu asistente 3D en línea. Aclaro tus dudas en términos muy simples, te ayudo a reflexionar sobre tu mejor decisión, concretamos y contratamos en hasta 10 idiomas simultáneos.`,
      translatedText: `${timeGreeting}, soy Agente J2M, tu asistente 3D en línea. Aclaro tus dudas en términos muy simples, te ayudo a reflexionar sobre tu mejor decisión, concretamos y contratamos en hasta 10 idiomas simultáneos.`,
      diagnosticQuestion: '¿Qué proceso, norma o meta de tecnología buscas resolver hoy en tu empresa?',
      reflectionPrompt:
        'Reflexiona: iniciar hoy con estándares ISO y trazabilidad digital protege tu operación y acelera resultados desde el primer mes.',
      reasoningStage: '1. Aclarar Dudas',
      mood: 'saludo',
      mimicryAction: 'Sonrisa cordial y saludo humano acorde al horario',
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionInst | null>(null);
  const voiceOutputRef = useRef(voiceOutputEnabled);
  const selectedLangRef = useRef(selectedLanguage);

  useEffect(() => {
    voiceOutputRef.current = voiceOutputEnabled;
  }, [voiceOutputEnabled]);

  useEffect(() => {
    selectedLangRef.current = selectedLanguage;
    // Automatically adapt greeting mood & subtitle when country or language changes
    const presetGreeting = MULTILINGUAL_MORNING_GREETINGS.find((g) => g.code === selectedLanguage.code);
    setAvatarMood('alegria');
    setMimicryAction(`¡Muy buenos días! Adaptado a ${countryPreset.countryNameEs} (${selectedLanguage.nameEs})`);
    setSignGlosses([
      { gloss: 'MUY BUENOS DÍAS', gestureType: 'saludo' },
      { gloss: selectedLanguage.code.toUpperCase(), gestureType: 'concepto' },
      { gloss: 'ALEGRÍA', gestureType: 'saludo' },
      { gloss: 'BIENVENIDO', gestureType: 'accion' },
    ]);
    if (presetGreeting) {
      setSignSubtitle(presetGreeting.phrase);
    } else {
      setSignSubtitle(`¡Muy buenos días! (${selectedLanguage.nameEs}) · ${countryPreset.countryNameEs}`);
    }
  }, [selectedLanguage, countryPreset.countryNameEs, setSignGlosses, setSignSubtitle]);

  const speakSingleMorningGreeting = async (item: {
    code: string;
    bcp47: string;
    label: string;
    phrase: string;
  }) => {
    setAvatarMood('alegria');
    setMimicryAction(`Alegría y saludo cordial en ${item.label}: "¡Muy buenos días!"`);
    setSignGlosses([
      { gloss: 'MUY BUENOS DÍAS', gestureType: 'saludo' },
      { gloss: item.label.toUpperCase(), gestureType: 'concepto' },
      { gloss: 'ALEGRÍA', gestureType: 'saludo' },
    ]);
    setSignSubtitle(item.phrase);
    await speakNaturally(item.phrase, item.label, item.bcp47);
  };

  const runMorningGreetingTour = async () => {
    if (greetingTourRunning) {
      greetingTourAbortRef.current = true;
      stopSpeaking();
      setGreetingTourRunning(false);
      return;
    }
    greetingTourAbortRef.current = false;
    setGreetingTourRunning(true);
    setAvatarMood('alegria');
    for (const item of MULTILINGUAL_MORNING_GREETINGS) {
      if (greetingTourAbortRef.current) break;
      setMessages((prev) => [
        ...prev.slice(-14),
        {
          role: 'assistant',
          spanishText: `(${item.label}) ¡Muy buenos días!`,
          translatedText: item.phrase,
          mood: 'alegria',
          mimicryAction: `Sonrisa radiante saludando en ${item.label}`,
        },
      ]);
      await speakSingleMorningGreeting(item);
      if (greetingTourAbortRef.current) break;
    }
    setGreetingTourRunning(false);
  };

  const currentSectionLabel = useMemo(() => {
    if (workspaceMode === 'portal') return `Portal Corporativo · Pestaña ${activeTab}`;
    if (workspaceMode === 'carrito-contratacion') return 'Carrito de Contratación, Cotizador y Facturación CFDI 4.0';
    if (workspaceMode === 'conferencia-elearning') return 'Estudio de Videoconferencias y Aula E-Learning';
    if (workspaceMode === 'julio-lara') return 'Sala de Realidad Virtual Ing. Julio Lara';
    if (workspaceMode === 'app-movil') return 'Aplicación Móvil Ejecutiva Android / iOS';
    return 'Consola Ejecutiva de Administración';
  }, [workspaceMode, activeTab]);

  const filteredLanguages = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return WORLD_LANGUAGES_200.slice(0, 60);
    return WORLD_LANGUAGES_200.filter(
      (l) =>
        l.nameEs.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [langSearch]);

  const activeSessionLanguageObjects = useMemo(() => {
    return session10LangCodes
      .map((code) => WORLD_LANGUAGES_200.find((l) => l.code === code))
      .filter((l): l is NonNullable<typeof l> => Boolean(l));
  }, [session10LangCodes]);

  // --- Real-Time Authoritative Multi-User WebSocket Connection for Agente J2M ---
  useEffect(() => {
    let closedByCleanup = false;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      if (closedByCleanup) return;
      setWsConnected(true);
      ws.send(
        JSON.stringify({
          type: 'g2m:join',
          roomId,
          userName: participantName,
          langCode: selectedLangRef.current.code,
          langName: selectedLangRef.current.nameEs,
          dialect: selectedDialect,
        })
      );
    };

    ws.onmessage = (ev) => {
      try {
        const pkt = JSON.parse(ev.data);
        if (pkt.type === 'g2m:state' && pkt.roomId === roomId) {
          if (Array.isArray(pkt.participants)) setRoomParticipants(pkt.participants);
          if (Array.isArray(pkt.messages)) setRoomMessages(pkt.messages);
        } else if (pkt.type === 'g2m:broadcast' && pkt.roomId === roomId) {
          if (Array.isArray(pkt.participants)) setRoomParticipants(pkt.participants);
          const entries: G2MRoomMessage[] = [pkt.userEntry, pkt.botEntry].filter(Boolean);
          setRoomMessages((prev) => {
            const ids = new Set(prev.map((m) => m.id));
            const next = [...prev];
            for (const entry of entries) {
              if (!ids.has(entry.id)) next.push(entry);
            }
            return next.slice(-50);
          });

          const botEntry = pkt.botEntry as G2MRoomMessage | undefined;
          if (botEntry) {
            if (botEntry.mood) setAvatarMood(botEntry.mood as AvatarMood);
            if (botEntry.mimicryAction) setMimicryAction(botEntry.mimicryAction);
            if (Array.isArray(botEntry.signLanguageGloss) && botEntry.signLanguageGloss.length > 0) {
              setSignGlosses(botEntry.signLanguageGloss);
            }
            const curLang = selectedLangRef.current;
            const localizedText =
              botEntry.translationsByLang?.[curLang.code] || botEntry.originalText;
            setSignSubtitle(localizedText);

            // If broadcast was initiated by another remote participant or Admin Studio, reflect & speak naturally in local language
            if (lastLocalBotIdRef.current !== botEntry.originalText && voiceOutputRef.current) {
              void speakNaturally(localizedText, curLang.nameEs, curLang.bcp47);
            }
          }
        }
      } catch {
        // ignore non-JSON frames
      }
    };

    ws.onclose = () => {
      setWsConnected(false);
    };

    return () => {
      closedByCleanup = true;
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'g2m:leave' }));
        ws.close();
      }
      wsRef.current = null;
    };
  }, [roomId]);

  // Sync participant's active language / name in the WebSocket room on change
  useEffect(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'g2m:update_lang',
          userName: participantName,
          langCode: selectedLanguage.code,
          langName: selectedLanguage.nameEs,
          dialect: selectedDialect,
        })
      );
    }
  }, [participantName, selectedLanguage.code, selectedLanguage.nameEs, selectedDialect]);

  useEffect(() => {
    return () => {
      if (sampleRafRef.current) cancelAnimationFrame(sampleRafRef.current);
      if (sampleAudioCtxRef.current) void sampleAudioCtxRef.current.close().catch(() => {});
    };
  }, []);

  const handleContractService = (rec: RecommendedServicePayload) => {
    if (!rec.service) return;
    setUxServiceName(rec.service);
    if (onAddCartItem) {
      onAddCartItem({
        division: rec.division,
        service: rec.service,
        unitPriceMxn: Math.max(1000, Number(rec.priceMxn) || 15000),
        quantity: 1,
      });
      setAvatarMood('cotizando');
      setMimicryAction('Ademán cordial confirmando servicio añadido al carrito');
      setShowExperienceForm(true);
      if (onOpenCart) onOpenCart();
    } else {
      onOpenFullVR({
        division: rec.division,
        service: rec.service,
        priceMxn: Math.max(1000, Number(rec.priceMxn) || 15000),
      });
    }
  };

  const handleSubmitJ2MExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uxOrgName.trim() || !uxPersonName.trim() || !uxQuote.trim() || submittingUx) return;
    setSubmittingUx(true);
    setUxSubmittedMsg(null);
    try {
      const res = await fetch('/api/public/j2m-experience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationName: uxOrgName,
          spokespersonName: uxPersonName,
          serviceUsed: uxServiceName,
          liveVoiceQuote: uxQuote,
          responseScore: uxResponseScore,
          serviceQualityScore: uxQualityScore,
          userExperienceScore: uxScore,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        setUxSubmittedMsg(
          '¡Gracias! Tu experiencia viva voz ya quedó publicada y visible en la pestaña Alianzas.'
        );
        setUxQuote('');
        setAvatarMood('alegria');
        setMimicryAction('Agradecimiento cordial por compartir tu experiencia en Alianzas');
      } else {
        setUxSubmittedMsg(d.error || 'No se pudo guardar tu experiencia.');
      }
    } finally {
      setSubmittingUx(false);
    }
  };

  const sendToOmnipresentVoiceBot = async (overrideText?: string) => {
    const spokenText = (overrideText ?? inputText).trim();
    if (!spokenText || loading) return;

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.role === 'user' ? m.spanishText : m.translatedText,
    }));

    setMessages((prev) => [
      ...prev,
      { role: 'user', spanishText: spokenText, translatedText: spokenText },
    ]);
    if (!overrideText) setInputText('');
    setLoading(true);
    setAvatarMood('explicando');

    try {
      const sessionLangsPayload = multiSessionEnabled
        ? activeSessionLanguageObjects.map((l) => ({ code: l.code, name: l.nameEs }))
        : [];

      const res = await fetch('/api/ai/omnipresent-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spokenText,
          targetLanguage: `${selectedLanguage.nameEs} (${selectedLanguage.nativeName})`,
          targetLangCode: selectedLanguage.code,
          country: countryPreset.countryNameEs,
          dialect: selectedDialect,
          currentSection: currentSectionLabel,
          timeGreeting: getTimeGreeting(),
          history: historyPayload,
          includeAudio: voiceOutputEnabled,
          roomId,
          participantName,
          sessionLanguages: sessionLangsPayload,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const targetText = data.replyInTargetLanguage || data.replySpanish || '';
        const glosses: SignGlossStep[] = Array.isArray(data.signLanguageGloss)
          ? data.signLanguageGloss
          : [];
        const mood: AvatarMood = data.mood || 'explicando';
        const mimic: string =
          data.mimicryAction || 'Explicación cordial con postura abierta y sonrisa clara';

        lastLocalBotIdRef.current = data.replySpanish || '';
        setAvatarMood(mood);
        setMimicryAction(mimic);

        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            spanishText: data.replySpanish || targetText,
            translatedText: targetText,
            diagnosticQuestion: data.diagnosticQuestion,
            reflectionPrompt: data.reflectionPrompt,
            reasoningStage: data.reasoningStage,
            inviteExperienceReview: Boolean(data.inviteExperienceReview),
            mood,
            mimicryAction: mimic,
            signGloss: glosses,
            recommendedService: data.recommendedService,
            translationsByLang: data.translationsByLang,
          },
        ]);
        if (data.inviteExperienceReview) {
          setShowExperienceForm(true);
        }
        if (data.recommendedService?.service) {
          setUxServiceName(data.recommendedService.service);
        }

        if (glosses.length > 0) setSignGlosses(glosses);
        setSignSubtitle(targetText);

        if (voiceOutputEnabled && targetText) {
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
            if (!played) {
              await speakNaturally(targetText);
            }
          } else {
            await speakNaturally(targetText);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInst;
      webkitSpeechRecognition?: new () => SpeechRecognitionInst;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setOpen(true);
      setCalibrationStatus(
        'Dictado directo no disponible en este navegador; escribe tu mensaje para oír la respuesta en voz natural.'
      );
      return;
    }

    const rec = new Rec();
    rec.lang = selectedLanguage.bcp47 || 'es-MX';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (ev) => {
      const t = ev.results?.[0]?.[0]?.transcript?.trim();
      if (t) {
        setOpen(true);
        void sendToOmnipresentVoiceBot(t);
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setAvatarMood('escuchando');
    setIsListening(true);
    rec.start();
  };

  const handleQuickTranslate = async () => {
    if (!quickTransText.trim() || quickTransLoading) return;
    setQuickTransLoading(true);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: quickTransText,
          sourceLanguage: 'Español / Detección Automática',
          targetLanguage: `${selectedLanguage.nameEs} (${selectedDialect})`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.translatedText) {
        setQuickTransOutput(data.translatedText);
        if (Array.isArray(data.signLanguageGloss)) setSignGlosses(data.signLanguageGloss);
        setSignSubtitle(data.translatedText);
        if (voiceOutputEnabled) {
          await speakNaturally(data.translatedText);
        }
      }
    } finally {
      setQuickTransLoading(false);
    }
  };

  // --- User Voice Sample Recording & Pitch/Timbre Calibration ---
  const startVoiceSampleCapture = async () => {
    setCalibrationStatus('');
    pitchMeasurementsRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor();
      sampleAudioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);

      const floatBuf = new Float32Array(analyser.fftSize);
      const byteBuf = new Uint8Array(analyser.frequencyBinCount);

      const monitor = () => {
        analyser.getFloatTimeDomainData(floatBuf);
        analyser.getByteFrequencyData(byteBuf);
        let sum = 0;
        for (let i = 0; i < byteBuf.length; i++) sum += byteBuf[i];
        setLiveMicLevel(Math.min(100, Math.round((sum / byteBuf.length / 128) * 100)));

        const hz = estimatePitchHz(floatBuf, ctx.sampleRate);
        if (hz > 0) {
          pitchMeasurementsRef.current.push(hz);
          setLivePitchHz(hz);
        }
        sampleRafRef.current = requestAnimationFrame(monitor);
      };
      monitor();

      const chunks: Blob[] = [];
      const mr = new MediaRecorder(stream);
      sampleRecorderRef.current = mr;
      sampleStartTimeRef.current = Date.now();
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mr.onstop = async () => {
        if (sampleRafRef.current) cancelAnimationFrame(sampleRafRef.current);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
        setLiveMicLevel(0);

        const elapsedSec = Math.max(1.5, (Date.now() - sampleStartTimeRef.current) / 1000);
        const promptWordCount = CALIBRATION_PROMPTS[sampleIdx].split(/\s+/).length;
        const measuredWpm = Math.max(95, Math.min(200, Math.round((promptWordCount / elapsedSec) * 60)));

        const pitches = pitchMeasurementsRef.current;
        const avgPitch =
          pitches.length > 0 ? Math.round(pitches.reduce((a, b) => a + b, 0) / pitches.length) : 138;

        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          const base64 = dataUrl.split(',')[1] || undefined;
          setCalibratingAI(true);
          try {
            const nextCount = capturedSamplesCount + 1;
            const res = await fetch('/api/ai/voice-profile/calibrate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                speakerName: speakerNameInput,
                measuredPitchHz: avgPitch,
                measuredWpm,
                samplesCount: nextCount,
                audioBase64: base64,
                mimeType: blob.type || 'audio/webm',
              }),
            });
            const data = await res.json();
            if (res.ok && data.profile) {
              setCalibratedProfile(data.profile);
              setCapturedSamplesCount(nextCount);
              setSampleIdx((i) => (i + 1) % CALIBRATION_PROMPTS.length);
              setCalibrationStatus(
                `Muestra #${nextCount} grabada y analizada (${avgPitch} Hz · ${data.profile.timbreLabel}). Agente J2M hablará con tu timbre natural.`
              );
            } else {
              setCalibrationStatus(data.error || 'Error analizando la muestra de voz.');
            }
          } finally {
            setCalibratingAI(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mr.start();
      setRecordingSample(true);
    } catch {
      setRecordingSample(false);
      setCalibrationStatus('Permite el acceso al micrófono para grabar tu muestra de voz para Agente J2M.');
    }
  };

  const stopVoiceSampleCapture = () => {
    if (sampleRecorderRef.current && sampleRecorderRef.current.state !== 'inactive') {
      sampleRecorderRef.current.stop();
    }
    setRecordingSample(false);
  };

  const latestBotRoomMessage = useMemo(() => {
    for (let i = roomMessages.length - 1; i >= 0; i--) {
      if (roomMessages[i].isBot) return roomMessages[i];
    }
    return null;
  }, [roomMessages]);

  return (
    <>
      {/* Optional Always-Visible Docked Sign Language & Mimicry Box (Bottom-Left) */}
      {showGlobalSignBox && (
        <div className="fixed bottom-5 left-5 z-40 w-[320px] sm:w-[375px] shadow-2xl border border-sky-400/60 bg-[#061226]">
          <div className="px-3 py-1.5 bg-[#00223E] flex items-center justify-between text-[10px] text-sky-200 border-b border-sky-400/30">
            <span className="font-bold">Agente J2M · Recuadro Inclusivo (Señas + Mímica)</span>
            <button
              type="button"
              onClick={() => setShowGlobalSignBox(false)}
              className="text-slate-300 hover:text-white inline-flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Cerrar
            </button>
          </div>
          <SignLanguageInterpreterBox
            glosses={signGlosses}
            subtitleText={signSubtitle}
            targetLanguageName={selectedLanguage.nameEs}
            isSpeaking={isBotSpeaking}
            mood={avatarMood}
            mimicryAction={mimicryAction}
            compact
          />
        </div>
      )}

      {/* Always-Online Agente J2M 3D Voice Companion Dock (Bottom-Right) */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
        {open && (
          <div className="mb-3 w-[360px] sm:w-[460px] max-h-[84vh] flex flex-col border border-sky-400/50 bg-[#040E21] text-white shadow-2xl overflow-hidden">
            {/* Companion Top Header */}
            <div className="px-4 py-3 bg-[#00355F] border-b border-sky-400/30 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-500/20 border border-emerald-400 text-emerald-300 shrink-0">
                    J2M EN LÍNEA
                  </span>
                  <p className="text-xs font-bold tracking-tight truncate">
                    Agente J2M · Asistente 3D En Línea
                  </p>
                </div>
                <p className="text-[10px] text-sky-200 truncate mt-0.5">
                  {timeGreeting} · {countryPreset.countryNameEs} · {selectedLanguage.nameEs}
                  {calibratedProfile?.useUserVoiceClone ? ` · Voz: ${calibratedProfile.timbreLabel}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isBotSpeaking) stopSpeaking();
                    setVoiceOutputEnabled((v) => !v);
                  }}
                  title={voiceOutputEnabled ? 'Silenciar voz natural' : 'Activar voz natural'}
                  className="p-1.5 text-sky-200 hover:bg-white/10"
                >
                  {voiceOutputEnabled ? (
                    <Volume2 className="w-4 h-4 text-emerald-300" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-400" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGlobalSignBox((v) => !v)}
                  title="Fijar Recuadro de Señas y Mímica en pantalla"
                  className={`p-1.5 ${showGlobalSignBox ? 'bg-amber-400 text-[#040E21]' : 'text-sky-200 hover:bg-white/10'}`}
                >
                  <Pin className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Minimizar asistente Agente J2M"
                  className="p-1.5 text-slate-300 hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 5 Sub-Tabs */}
            <div className="grid grid-cols-5 bg-[#07152E] border-b border-sky-400/20 text-[10px] font-bold">
              {[
                { id: 'voz3d' as const, label: 'Agente J2M' },
                { id: 'sala10' as const, label: '10 Idiomas' },
                { id: 'idiomas' as const, label: '215+ País' },
                { id: 'timbre' as const, label: 'Tu Voz' },
                { id: 'senas' as const, label: 'Señas/Mímica' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPanelTab(tab.id)}
                  className={`py-2 px-1 border-b-2 transition-colors truncate ${
                    panelTab === tab.id
                      ? 'border-sky-400 bg-[#00355F] text-white'
                      : 'border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Panel Body */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* TAB 1: AGENTE J2M 3D ANIMATED CEO AVATAR + CONGRUENT BODY/FACIAL MOTION + 6-STAGE FLOW */}
              {panelTab === 'voz3d' && (
                <>
                  <div className="relative">
                    <Chatbot3DAvatar
                      speakingAmplitude={speakingAmplitude}
                      isSpeaking={isBotSpeaking}
                      isListening={isListening}
                      mood={isListening ? 'escuchando' : avatarMood}
                      size="stage"
                    />
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                      <span className="px-2 py-0.5 bg-[#07152E] border border-sky-400/40 text-sky-200 font-semibold">
                        Agente J2M · Rostro 3D: {isListening ? 'Escuchando' : isBotSpeaking ? 'Hablando' : avatarMood.toUpperCase()}
                      </span>
                      <span className="px-2 py-0.5 bg-[#07152E] border border-emerald-400/40 text-emerald-200 font-medium truncate max-w-[245px]">
                        {mimicryAction}
                      </span>
                    </div>
                  </div>

                  {/* Joyful Multilingual "Muy Buenos Días" Strip (Adapts to Country & 10 Languages) */}
                  <div className="p-2 bg-[#07152E] border border-amber-400/40 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-amber-300">
                        Saludo Alegre &ldquo;¡Muy Buenos Días!&rdquo; Multilingüe
                      </span>
                      <button
                        type="button"
                        onClick={() => void runMorningGreetingTour()}
                        className={`px-2 py-0.5 text-[10px] font-bold ${
                          greetingTourRunning
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-400 text-[#040E21] hover:bg-amber-300'
                        }`}
                      >
                        {greetingTourRunning ? 'Detener Saludos' : 'Decir en 10 Idiomas'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {MULTILINGUAL_MORNING_GREETINGS.map((g) => (
                        <button
                          key={g.code}
                          type="button"
                          onClick={() => void speakSingleMorningGreeting(g)}
                          className={`px-1.5 py-0.5 text-[9px] font-semibold border transition-colors ${
                            selectedLanguage.code === g.code
                              ? 'bg-[#0066CC] border-sky-300 text-white'
                              : 'bg-[#040E21] border-slate-700 text-slate-200 hover:border-amber-300'
                          }`}
                          title={g.phrase}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick Simple-Terms & Contracting Actions */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void sendToOmnipresentVoiceBot(
                          `${timeGreeting}, salúdame con mucha alegría como Agente J2M y preséntame en términos muy simples los servicios de JJM.`
                        )
                      }
                      className="px-2 py-1.5 text-[10px] font-semibold bg-[#0066CC] hover:bg-sky-500 text-white text-center"
                    >
                      Saludar y Servicios
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void sendToOmnipresentVoiceBot(
                          `Explícame en términos muy simples lo que estoy viendo en ${currentSectionLabel}`
                        )
                      }
                      className="px-2 py-1.5 text-[10px] font-semibold bg-[#0A2547] hover:bg-[#123766] border border-sky-400/40 text-white text-center"
                    >
                      Explicar Simple
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onOpenFullVR();
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[10px] font-semibold bg-white text-[#00355F] hover:bg-slate-100"
                    >
                      <Glasses className="w-3 h-3" /> Sala RV
                    </button>
                  </div>

                  {/* Chat Feed with 6-Stage Reasoning + 1-Click Service Hiring + UX to Alianzas */}
                  <div className="h-52 overflow-y-auto space-y-2 p-2.5 bg-[#020814] border border-sky-900/50 text-xs">
                    {messages.map((m, i) => (
                      <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[95%] px-3 py-2 space-y-1.5 ${
                            m.role === 'user'
                              ? 'bg-[#00355F] text-white border border-sky-400/40'
                              : 'bg-[#0A1D3B] text-slate-100 border border-sky-500/30'
                          }`}
                        >
                          {m.role === 'assistant' && m.reasoningStage && (
                            <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold bg-[#00355F] border border-sky-400/40 text-sky-200">
                              Etapa: {m.reasoningStage}
                            </span>
                          )}
                          <p>{m.translatedText}</p>
                          {m.role === 'assistant' && m.spanishText !== m.translatedText && (
                            <p className="text-[10px] text-sky-300 border-t border-white/10 pt-1">
                              ES: {m.spanishText}
                            </p>
                          )}
                          {m.role === 'assistant' && m.diagnosticQuestion && (
                            <button
                              type="button"
                              onClick={() => setInputText(`Sobre tu pregunta "${m.diagnosticQuestion}": `)}
                              className="w-full text-left p-1.5 bg-[#040E21] border border-amber-400/40 text-[10px] text-amber-200 hover:border-amber-300"
                            >
                              <strong>Cuestionamiento:</strong> {m.diagnosticQuestion}
                            </button>
                          )}
                          {m.role === 'assistant' && m.reflectionPrompt && (
                            <div className="p-1.5 bg-[#040E21] border border-sky-400/30 text-[10px] text-sky-200">
                              <strong>Reflexión:</strong> {m.reflectionPrompt}
                            </div>
                          )}
                          {m.role === 'assistant' && m.recommendedService?.hasRecommendation && (
                            <div className="p-2 bg-[#040E21] border border-emerald-400/50 space-y-1">
                              <p className="text-[10px] font-bold text-emerald-300">
                                Concretización · {m.recommendedService.service}
                              </p>
                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className="font-mono-tabular text-white">
                                  ${Number(m.recommendedService.priceMxn || 15000).toLocaleString('es-MX')} MXN
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleContractService(m.recommendedService!)}
                                  className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                                >
                                  <ShoppingCart className="w-3 h-3" />
                                  Contratar
                                </button>
                              </div>
                            </div>
                          )}
                          {m.role === 'assistant' && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() => void speakNaturally(m.translatedText)}
                                className="inline-flex items-center gap-1 text-[10px] text-emerald-300 hover:underline"
                              >
                                <Volume2 className="w-3 h-3" /> Escuchar voz humana natural
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowExperienceForm((v) => !v)}
                                className="text-[10px] text-amber-300 hover:underline font-semibold"
                              >
                                {showExperienceForm ? 'Ocultar Experiencia' : 'Experiencia -> Alianzas'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {loading && (
                      <p className="text-[11px] text-sky-300">
                        Agente J2M razonando y respondiendo en {selectedLanguage.nameEs} y canales activos...
                      </p>
                    )}
                  </div>

                  {/* Stage 6: Viva-Voz Client Experience Submission (Reflected Immediately in Alianzas Tab) */}
                  {showExperienceForm && (
                    <form
                      onSubmit={handleSubmitJ2MExperience}
                      className="p-2.5 bg-[#07152E] border border-emerald-400/50 space-y-2 text-[11px]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-300">
                          6. Tu Experiencia de Usuario (Visible en Alianzas)
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowExperienceForm(false)}
                          className="text-[10px] text-slate-400 hover:text-white"
                        >
                          Cerrar
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          required
                          value={uxOrgName}
                          onChange={(e) => setUxOrgName(e.target.value)}
                          placeholder="Tu empresa u organización"
                          className="px-2 py-1 bg-[#040E21] border border-slate-700 text-white"
                        />
                        <input
                          type="text"
                          required
                          value={uxPersonName}
                          onChange={(e) => setUxPersonName(e.target.value)}
                          placeholder="Tu nombre y cargo"
                          className="px-2 py-1 bg-[#040E21] border border-slate-700 text-white"
                        />
                      </div>
                      <input
                        type="text"
                        value={uxServiceName}
                        onChange={(e) => setUxServiceName(e.target.value)}
                        placeholder="Servicio o proyecto contratado"
                        className="w-full px-2 py-1 bg-[#040E21] border border-slate-700 text-white"
                      />
                      <textarea
                        rows={2}
                        required
                        value={uxQuote}
                        onChange={(e) => setUxQuote(e.target.value)}
                        placeholder="Cuéntanos de viva voz tu experiencia, beneficios y nivel de respuesta con JJM..."
                        className="w-full px-2 py-1 bg-[#040E21] border border-slate-700 text-white"
                      />
                      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                        <label className="block text-slate-300">
                          Respuesta ({uxResponseScore}%)
                          <input
                            type="number"
                            min={70}
                            max={100}
                            value={uxResponseScore}
                            onChange={(e) => setUxResponseScore(Number(e.target.value))}
                            className="w-full mt-0.5 px-1.5 py-0.5 bg-[#040E21] border border-slate-700 text-white"
                          />
                        </label>
                        <label className="block text-slate-300">
                          Calidad (1-5)
                          <input
                            type="number"
                            step="0.1"
                            min={1}
                            max={5}
                            value={uxQualityScore}
                            onChange={(e) => setUxQualityScore(Number(e.target.value))}
                            className="w-full mt-0.5 px-1.5 py-0.5 bg-[#040E21] border border-slate-700 text-white"
                          />
                        </label>
                        <label className="block text-slate-300">
                          UX (1-5)
                          <input
                            type="number"
                            step="0.1"
                            min={1}
                            max={5}
                            value={uxScore}
                            onChange={(e) => setUxScore(Number(e.target.value))}
                            className="w-full mt-0.5 px-1.5 py-0.5 bg-[#040E21] border border-slate-700 text-white"
                          />
                        </label>
                      </div>
                      <button
                        type="submit"
                        disabled={submittingUx}
                        className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                      >
                        {submittingUx ? 'Publicando en Alianzas...' : 'Publicar Mi Experiencia en Alianzas'}
                      </button>
                      {uxSubmittedMsg && (
                        <p className="text-[10px] text-emerald-300 font-semibold">{uxSubmittedMsg}</p>
                      )}
                    </form>
                  )}

                  {/* Embedded Sign Language + Facial/Bodily Mimicry Accessibility Box */}
                  <SignLanguageInterpreterBox
                    glosses={signGlosses}
                    subtitleText={signSubtitle}
                    targetLanguageName={selectedLanguage.nameEs}
                    isSpeaking={isBotSpeaking}
                    mood={avatarMood}
                    mimicryAction={mimicryAction}
                    compact
                  />
                </>
              )}

              {/* TAB 2: MULTI-USER WEBSOCKET SESSION & 10 SIMULTANEOUS LANGUAGES */}
              {panelTab === 'sala10' && (
                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-[#07152E] border border-sky-500/30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sky-200 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-300" />
                        Sala Multiusuario en Tiempo Real
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold border ${
                          wsConnected
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-400/60'
                            : 'bg-slate-800 text-slate-300 border-slate-600'
                        }`}
                      >
                        {wsConnected ? `WebSocket Activo (${roomParticipants.length})` : 'Conectando...'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-sky-300 mb-0.5">Tu Nombre en Sala</label>
                        <input
                          type="text"
                          value={participantName}
                          onChange={(e) => setParticipantName(e.target.value)}
                          className="w-full px-2 py-1 bg-[#040E21] border border-sky-400/40 text-white text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-sky-300 mb-0.5">ID de Sala Compartida</label>
                        <input
                          type="text"
                          value={roomId}
                          onChange={(e) => setRoomId(e.target.value || 'j2m-sala-global')}
                          className="w-full px-2 py-1 bg-[#040E21] border border-sky-400/40 text-white text-[11px] font-mono-tabular"
                        />
                      </div>
                    </div>

                    {/* Active Connected Real-Time Participants */}
                    <div className="space-y-1 pt-1">
                      <p className="text-[10px] font-bold text-sky-300">
                        Participantes Conectados ({roomParticipants.length}):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {roomParticipants.map((p) => (
                          <span
                            key={p.id}
                            className="px-2 py-0.5 bg-[#040E21] border border-sky-400/40 text-[10px] text-slate-100"
                          >
                            {p.userName} · <strong className="text-emerald-300">{p.langCode.toUpperCase()}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 10 Simultaneous Language Sessions Bridge */}
                  <div className="p-3 bg-[#07152E] border border-sky-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-300">
                        Emisión Simultánea ({session10LangCodes.length} Idiomas Activos)
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[10px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={multiSessionEnabled}
                          onChange={(e) => setMultiSessionEnabled(e.target.checked)}
                        />
                        Hablar en los 10 idiomas
                      </label>
                    </div>

                    <div className="flex gap-1.5">
                      <select
                        aria-label="Añadir idioma a la sala de 10 sesiones"
                        value={addLangCode}
                        onChange={(e) => setAddLangCode(e.target.value)}
                        className="flex-1 px-2 py-1 bg-[#040E21] border border-sky-400/40 text-white text-[11px]"
                      >
                        {WORLD_LANGUAGES_200.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.nameEs} ({l.code})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!session10LangCodes.includes(addLangCode) && session10LangCodes.length < 12) {
                            setSession10LangCodes((prev) => [...prev, addLangCode]);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0066CC] text-white text-[11px] font-semibold"
                      >
                        <Plus className="w-3 h-3" /> Canal
                      </button>
                    </div>

                    {/* 10 Live Language Output Cards */}
                    <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                      {activeSessionLanguageObjects.map((lang, idx) => {
                        const liveText =
                          latestBotRoomMessage?.translationsByLang?.[lang.code] ||
                          latestBotRoomMessage?.originalText ||
                          `${timeGreeting}, Agente J2M listo para atender la sesión #${idx + 1} en ${lang.nameEs}.`;
                        return (
                          <div
                            key={lang.code}
                            className="p-2 bg-[#040E21] border border-slate-700 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold text-sky-300">
                                Sesión {idx + 1} · {lang.nameEs} ({lang.nativeName})
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSession10LangCodes((prev) => prev.filter((c) => c !== lang.code));
                                  }}
                                  className="text-[9px] text-slate-400 hover:text-rose-300 px-1"
                                  title="Quitar canal de sesión"
                                >
                                  Quitar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void speakNaturally(liveText, lang.nameEs, lang.bcp47)}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-700 hover:bg-emerald-600 text-white text-[10px] font-semibold"
                                >
                                  <Volume2 className="w-3 h-3" /> Voz
                                </button>
                              </div>
                            </div>
                            <p className="text-[11px] text-slate-100 leading-snug">{liveText}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: COUNTRY + 215+ LANGUAGES/DIALECTS + AUTO PAGE TRANSLATION */}
              {panelTab === 'idiomas' && (
                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-[#07152E] border border-sky-500/30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sky-200 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-amber-300" />
                        País y Traducción Automática
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const detected = detectCountryPresetFromBrowser();
                          setCountryByCode(detected.countryCode);
                        }}
                        className="text-[10px] px-2 py-0.5 bg-[#0066CC] text-white font-semibold"
                      >
                        Detectar País
                      </button>
                    </div>

                    <select
                      aria-label="Seleccionar país para traducción automática"
                      value={countryPreset.countryCode}
                      onChange={(e) => setCountryByCode(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-[#040E21] border border-sky-400/40 text-white"
                    >
                      {COUNTRY_LANGUAGE_PRESETS.map((c) => (
                        <option key={c.countryCode} value={c.countryCode}>
                          {c.countryNameEs} ({c.countryCode}) — {c.dialects[0]}
                        </option>
                      ))}
                    </select>

                    <div>
                      <label className="block text-[10px] text-sky-300 mb-1">Dialecto / Variante Regional</label>
                      <select
                        aria-label="Seleccionar dialecto regional"
                        value={selectedDialect}
                        onChange={(e) => setSelectedDialect(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-[#040E21] border border-sky-400/40 text-white"
                      >
                        {Array.from(new Set([...countryPreset.dialects, selectedLanguage.nativeName])).map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="flex items-center justify-between gap-2 pt-1 text-[11px] cursor-pointer">
                      <span>Traducir información en pantalla automáticamente</span>
                      <input
                        type="checkbox"
                        checked={autoTranslatePage}
                        onChange={(e) => setAutoTranslatePage(e.target.checked)}
                      />
                    </label>
                    {isTranslatingPage && (
                      <p className="text-[10px] text-amber-300">
                        Traduciendo interfaz a {selectedLanguage.nameEs}...
                      </p>
                    )}
                  </div>

                  {/* 215+ Languages Picker */}
                  <div className="p-3 bg-[#07152E] border border-sky-500/30 space-y-2">
                    <p className="font-bold text-sky-200 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-emerald-300" />
                      Selector Visual ({WORLD_LANGUAGES_200.length} Idiomas Mundiales)
                    </p>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                      <input
                        type="text"
                        value={langSearch}
                        onChange={(e) => setLangSearch(e.target.value)}
                        placeholder="Buscar idioma o dialecto (Náhuatl, Japonés, Árabe)..."
                        className="w-full pl-8 pr-2.5 py-1.5 text-[11px] bg-[#040E21] border border-sky-400/40 text-white"
                      />
                    </div>
                    <div className="max-h-32 overflow-y-auto grid grid-cols-2 gap-1 pr-1">
                      {filteredLanguages.map((lang) => (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => setLanguageByCode(lang.code)}
                          className={`text-left px-2 py-1 text-[10px] border truncate ${
                            selectedLanguage.code === lang.code
                              ? 'bg-[#0066CC] border-sky-300 text-white font-bold'
                              : 'bg-[#040E21] border-slate-700 text-slate-200 hover:border-sky-400'
                          }`}
                        >
                          {lang.nameEs} · {lang.nativeName}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Direct Text & Voice Translator */}
                  <div className="p-3 bg-[#07152E] border border-sky-500/30 space-y-2">
                    <p className="font-bold text-sky-200 flex items-center gap-1.5">
                      <Languages className="w-3.5 h-3.5" /> Traductor Directo Texto + Voz + Señas
                    </p>
                    <textarea
                      rows={2}
                      value={quickTransText}
                      onChange={(e) => setQuickTransText(e.target.value)}
                      placeholder="Escribe o pega texto para traducirlo y escucharlo..."
                      className="w-full px-2.5 py-1.5 text-[11px] bg-[#040E21] border border-sky-400/40 text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleQuickTranslate()}
                      disabled={quickTransLoading || !quickTransText.trim()}
                      className="w-full py-1.5 bg-[#0066CC] hover:bg-sky-500 text-white font-semibold text-[11px] disabled:opacity-50"
                    >
                      {quickTransLoading ? 'Traduciendo...' : `Traducir y Hablar en ${selectedLanguage.nameEs}`}
                    </button>
                    {quickTransOutput && (
                      <div className="p-2 bg-[#040E21] border border-emerald-400/40 text-emerald-200 text-[11px] space-y-1">
                        <p>{quickTransOutput}</p>
                        <button
                          type="button"
                          onClick={() => void speakNaturally(quickTransOutput)}
                          className="inline-flex items-center gap-1 text-[10px] text-amber-300 underline"
                        >
                          <Volume2 className="w-3 h-3" /> Repetir en voz humana
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: RECORD USER VOICE SAMPLES FOR PERSONALIZED TIMBRE & PITCH */}
              {panelTab === 'timbre' && (
                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-[#07152E] border border-sky-500/30 space-y-2">
                    <div className="flex items-center gap-2 text-amber-300 font-bold">
                      <AudioWaveform className="w-4 h-4" />
                      <span>Grabar Tu Voz Real para Agente J2M</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Lee en voz alta cada texto sugerido mientras grabamos tu tono fundamental (Hz), cadencia y timbre humano para que Agente J2M hable con tu propia voz sin sonar robotizada.
                    </p>

                    <input
                      type="text"
                      value={speakerNameInput}
                      onChange={(e) => setSpeakerNameInput(e.target.value)}
                      placeholder="Nombre del hablante (ej. Ing. Julio Lara)"
                      className="w-full px-2.5 py-1.5 text-[11px] bg-[#040E21] border border-sky-400/40 text-white"
                    />

                    <div className="p-2.5 bg-[#040E21] border border-sky-400/40 space-y-1.5">
                      <span className="text-[10px] font-bold text-sky-300 uppercase">
                        Texto {sampleIdx + 1} de {CALIBRATION_PROMPTS.length} — Lee en voz natural:
                      </span>
                      <p className="text-xs font-medium text-white italic">
                        &ldquo;{CALIBRATION_PROMPTS[sampleIdx]}&rdquo;
                      </p>

                      {/* Acoustic Level + Hz Pitch Meter */}
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[10px] font-mono-tabular text-sky-300">
                          <span>Nivel Micrófono: {liveMicLevel}%</span>
                          <span>Tono Fundamental: {livePitchHz > 0 ? `${livePitchHz} Hz` : '-- Hz'}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400 transition-all duration-75"
                            style={{ width: `${liveMicLevel}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {!recordingSample ? (
                        <button
                          type="button"
                          onClick={() => void startVoiceSampleCapture()}
                          disabled={calibratingAI}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                        >
                          <Mic className="w-3.5 h-3.5" />
                          {calibratingAI ? 'Analizando Voz...' : 'Grabar Leyendo Texto'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopVoiceSampleCapture}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 bg-amber-500 text-black font-bold"
                        >
                          <Square className="w-3.5 h-3.5" />
                          Detener y Guardar Voz
                        </button>
                      )}
                    </div>

                    {calibrationStatus && (
                      <p className="text-[11px] text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 p-2">
                        {calibrationStatus}
                      </p>
                    )}
                  </div>

                  {calibratedProfile && (
                    <div className="p-3 bg-[#0A1D3B] border border-emerald-400/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Perfil Vocal Activo en Agente J2M
                        </span>
                        <span className="font-mono-tabular text-[10px] text-sky-200">
                          {calibratedProfile.samplesCount} muestra(s)
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="p-2 bg-[#040E21] border border-slate-700">
                          <p className="text-[10px] text-slate-400">Timbre Detectado</p>
                          <p className="font-semibold text-white">{calibratedProfile.timbreLabel}</p>
                        </div>
                        <div className="p-2 bg-[#040E21] border border-slate-700 font-mono-tabular">
                          <p className="text-[10px] text-slate-400">Tono y Ritmo</p>
                          <p className="font-semibold text-sky-300">
                            {calibratedProfile.basePitchHz} Hz · {calibratedProfile.cadenceWpm} ppm
                          </p>
                        </div>
                      </div>
                      <label className="flex items-center justify-between text-[11px] pt-1 cursor-pointer">
                        <span>Usar mi voz grabada en los 215+ idiomas</span>
                        <input
                          type="checkbox"
                          checked={calibratedProfile.useUserVoiceClone}
                          onChange={(e) => void toggleUserVoiceClone(e.target.checked)}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          void speakNaturally(
                            `${timeGreeting}, soy Agente J2M hablando en ${selectedLanguage.nameEs} con el timbre de voz calibrado de ${calibratedProfile.speakerName}.`
                          )
                        }
                        className="w-full py-1.5 bg-[#0066CC] hover:bg-sky-500 text-white font-semibold text-[11px]"
                      >
                        Escuchar a Agente J2M con Mi Voz Ahora
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: FULL ACCESSIBILITY SIGN LANGUAGE + MIMICRY INTERPRETER */}
              {panelTab === 'senas' && (
                <div className="space-y-3">
                  <SignLanguageInterpreterBox
                    glosses={signGlosses}
                    subtitleText={signSubtitle}
                    targetLanguageName={selectedLanguage.nameEs}
                    isSpeaking={isBotSpeaking}
                    mood={avatarMood}
                    mimicryAction={mimicryAction}
                  />
                  <button
                    type="button"
                    onClick={() => setShowGlobalSignBox((v) => !v)}
                    className="w-full py-2 text-xs font-semibold bg-[#0066CC] hover:bg-sky-500 text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    {showGlobalSignBox
                      ? 'Desfijar Recuadro de Señas y Mímica'
                      : 'Fijar Señas y Mímica en Toda la Plataforma'}
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Voice & Text Bar */}
            <div className="p-3 bg-[#00223E] border-t border-sky-400/30 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleVoiceInput}
                aria-label="Hablar por micrófono a Agente J2M"
                className={`p-2 border shrink-0 ${
                  isListening
                    ? 'bg-rose-600 border-rose-400 text-white'
                    : 'bg-[#00355F] border-sky-400/50 text-sky-200 hover:text-white'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    void sendToOmnipresentVoiceBot();
                  }
                }}
                placeholder={`Preguntar a Agente J2M (${selectedLanguage.nameEs})...`}
                className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#040E21] border border-sky-400/40 text-white focus:outline-none focus:border-sky-300"
              />
              <button
                type="button"
                onClick={() => void sendToOmnipresentVoiceBot()}
                disabled={loading || !inputText.trim()}
                className="p-2 bg-[#0066CC] hover:bg-sky-500 text-white disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Always-Online Agente J2M 3D Animated Launcher Pill */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGlobalSignBox((v) => !v)}
            title="Activar/Desactivar recuadro de Señas y Mímica Inclusiva"
            className={`p-2.5 border shadow-xl transition-colors ${
              showGlobalSignBox
                ? 'bg-amber-400 text-[#040E21] border-white'
                : 'bg-[#061226] text-amber-300 border-sky-400/50 hover:bg-[#00223E]'
            }`}
          >
            <Accessibility className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={toggleVoiceInput}
            title="Hablar directamente por voz a Agente J2M"
            className={`p-2.5 border shadow-xl transition-colors ${
              isListening
                ? 'bg-rose-600 text-white border-rose-300'
                : 'bg-[#0066CC] text-white border-sky-300 hover:bg-sky-500'
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 bg-[#00223E] text-white border border-sky-400/60 shadow-2xl hover:bg-[#00355F] transition-all"
          >
            <Chatbot3DAvatar
              speakingAmplitude={speakingAmplitude}
              isSpeaking={isBotSpeaking}
              isListening={isListening}
              mood={isListening ? 'escuchando' : avatarMood}
              size="icon"
            />
            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <span className="px-1 py-0.5 text-[9px] font-bold bg-emerald-600 text-white leading-none">
                  J2M
                </span>
                <span className="text-xs font-bold leading-tight text-white">Agente J2M · 3D</span>
              </div>
              <p className="text-[10px] text-sky-200 leading-tight">
                {countryPreset.countryCode} · {selectedLanguage.nameEs.split(' ')[0]} · Voz Humana
              </p>
            </div>
          </button>
        </div>
      </div>
    </>
  );
};
