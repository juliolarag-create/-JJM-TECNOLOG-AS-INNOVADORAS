import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Bot,
  Brain,
  CheckCircle2,
  Globe,
  Languages,
  Mic,
  MicOff,
  Plus,
  Search,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { WORLD_LANGUAGES_200, type WorldLanguageItem } from '../data/worldLanguages200';
import { useLanguageCompanion } from '../context/LanguageCompanionContext';
import { SignLanguageInterpreterBox, type SignGlossStep } from './SignLanguageInterpreterBox';
import type { VoiceChatbotTurnResult, VoiceLearningRule } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceChatMessage {
  id: string;
  userText: string;
  userTextTranslated: string;
  replyInSourceLang: string;
  translatedReply: string;
  phoneticGuide: string;
  detectedTopic: string;
  sourceLangName: string;
  targetLangName: string;
  targetBcp47: string;
  newlyLearnedRule?: VoiceLearningRule | null;
  signLanguageGloss?: SignGlossStep[];
  timestamp: string;
}

interface VoiceTranslatorChatbotProps {
  sourceLangName: string;
  targetLangName: string;
  onLanguagesChange?: (sourceName: string, targetName: string) => void;
  onTranslationOutput?: (translatedText: string, signGloss: { gloss: string; gestureType: string }[]) => void;
}

export const VoiceTranslatorChatbot: React.FC<VoiceTranslatorChatbotProps> = ({
  sourceLangName,
  targetLangName,
  onLanguagesChange,
  onTranslationOutput,
}) => {
  const {
    speakNaturally,
    calibratedProfile,
    setSignGlosses,
    setSignSubtitle,
    isBotSpeaking,
  } = useLanguageCompanion();

  const [sourceCode, setSourceCode] = useState<string>('es');
  const [targetCode, setTargetCode] = useState<string>('en');
  const [sourceSearch, setSourceSearch] = useState('');
  const [targetSearch, setTargetSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('Todas');

  const [inputText, setInputText] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [turns, setTurns] = useState<VoiceChatMessage[]>([
    {
      id: 'init-turn-1',
      userText: 'Bienvenidos a la capacitación internacional de JJM Tecnologías Innovadoras.',
      userTextTranslated: 'Welcome to the international training by JJM Tecnologías Innovadoras.',
      replyInSourceLang:
        'Listo para traducir e interactuar en más de 215 idiomas con voz natural en tiempo real y autoaprendizaje continuo.',
      translatedReply:
        'Ready to translate and interact across 215+ world languages with real-time natural voice and continuous self-learning.',
      phoneticGuide: 'Rédi tu transléit and interáct acróss tu jándred fiftín guórld lángüiyes...',
      detectedTopic: 'Bienvenida Multilingüe Global',
      sourceLangName: 'Español (Latinoamérica)',
      targetLangName: 'Inglés (EE. UU. / Global)',
      targetBcp47: 'en-US',
      signLanguageGloss: [
        { gloss: 'BIENVENIDO', gestureType: 'saludo' },
        { gloss: '215 IDIOMAS', gestureType: 'tecnologia' },
        { gloss: 'VOZ NATURAL', gestureType: 'accion' },
        { gloss: 'SEÑAS LSM', gestureType: 'concepto' },
      ],
      timestamp: 'En línea',
    },
  ]);

  const [learnedRules, setLearnedRules] = useState<VoiceLearningRule[]>([]);
  const [showMemoryPanel, setShowMemoryPanel] = useState(true);
  const [teachSource, setTeachSource] = useState('');
  const [teachTranslation, setTeachTranslation] = useState('');
  const [teachNote, setTeachNote] = useState('');
  const [teachFeedback, setTeachFeedback] = useState('');
  const [teaching, setTeaching] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  const regions = useMemo(() => {
    const uniq = Array.from(new Set(WORLD_LANGUAGES_200.map((l) => l.region)));
    return ['Todas', ...uniq];
  }, []);

  const filteredSourceLangs = useMemo(() => {
    const q = sourceSearch.trim().toLowerCase();
    return WORLD_LANGUAGES_200.filter((l) => {
      const regionOk = regionFilter === 'Todas' || l.region === regionFilter || l.code === sourceCode;
      if (!regionOk) return false;
      if (!q) return true;
      return (
        l.nameEs.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q)
      );
    });
  }, [sourceSearch, regionFilter, sourceCode]);

  const filteredTargetLangs = useMemo(() => {
    const q = targetSearch.trim().toLowerCase();
    return WORLD_LANGUAGES_200.filter((l) => {
      const regionOk = regionFilter === 'Todas' || l.region === regionFilter || l.code === targetCode;
      if (!regionOk) return false;
      if (!q) return true;
      return (
        l.nameEs.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q)
      );
    });
  }, [targetSearch, regionFilter, targetCode]);

  const sourceLangObj: WorldLanguageItem =
    WORLD_LANGUAGES_200.find((l) => l.code === sourceCode) || WORLD_LANGUAGES_200[0];
  const targetLangObj: WorldLanguageItem =
    WORLD_LANGUAGES_200.find((l) => l.code === targetCode) || WORLD_LANGUAGES_200[1];

  useEffect(() => {
    if (onLanguagesChange && (sourceLangObj.nameEs !== sourceLangName || targetLangObj.nameEs !== targetLangName)) {
      onLanguagesChange(sourceLangObj.nameEs, targetLangObj.nameEs);
    }
  }, [sourceLangObj.nameEs, targetLangObj.nameEs, sourceLangName, targetLangName, onLanguagesChange]);

  const loadMemory = async () => {
    try {
      const res = await fetch('/api/ai/voice-chatbot/memory');
      const data = await res.json();
      if (Array.isArray(data.learnedRules)) {
        setLearnedRules(data.learnedRules);
      }
    } catch {
      // ignore initial transient error
    }
  };

  useEffect(() => {
    void loadMemory();
  }, []);

  const speakText = (text: string, bcp47: string, langNameOverride?: string) => {
    if (!text) return;
    void speakNaturally(text, langNameOverride || targetLangObj.nameEs, bcp47 || targetLangObj.bcp47);
  };

  const sendToVoiceChatbot = async (textOverride?: string) => {
    const spokenText = (textOverride ?? inputText).trim();
    if (!spokenText || loading) return;
    setLoading(true);
    setErrorMsg('');

    try {
      const historyPayload = turns.slice(-6).flatMap((t) => [
        { role: 'user' as const, text: t.userText },
        { role: 'assistant' as const, text: `${t.replyInSourceLang} (${t.translatedReply})` },
      ]);

      const res = await fetch('/api/ai/voice-chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spokenText,
          sourceLanguage: `${sourceLangObj.nameEs} (${sourceLangObj.nativeName})`,
          targetLanguage: `${targetLangObj.nameEs} (${targetLangObj.nativeName})`,
          history: historyPayload,
        }),
      });

      const data = (await res.json()) as VoiceChatbotTurnResult & {
        learnedRules?: VoiceLearningRule[];
        error?: string;
      };

      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo procesar el turno del Chatbot.');
        return;
      }

      if (Array.isArray(data.learnedRules)) {
        setLearnedRules(data.learnedRules);
      }

      const glossList = Array.isArray(data.signLanguageGloss) ? data.signLanguageGloss : [];

      const newTurn: VoiceChatMessage = {
        id: `turn-${Date.now()}`,
        userText: spokenText,
        userTextTranslated: data.userTextTranslated,
        replyInSourceLang: data.replyInSourceLang,
        translatedReply: data.translatedReply,
        phoneticGuide: data.phoneticGuide,
        detectedTopic: data.detectedTopic,
        sourceLangName: sourceLangObj.nameEs,
        targetLangName: targetLangObj.nameEs,
        targetBcp47: targetLangObj.bcp47,
        newlyLearnedRule: data.newlyLearnedRule,
        signLanguageGloss: glossList,
        timestamp: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
      };

      setTurns((prev) => [...prev, newTurn]);
      if (!textOverride) setInputText('');

      if (glossList.length > 0) setSignGlosses(glossList);
      setSignSubtitle(data.translatedReply || data.userTextTranslated);

      if (onTranslationOutput) {
        onTranslationOutput(data.translatedReply || data.userTextTranslated, glossList);
      }

      if (autoSpeak && data.translatedReply) {
        speakText(data.translatedReply, targetLangObj.bcp47, targetLangObj.nameEs);
      }
    } catch {
      setErrorMsg('Error de conexión con el motor de traducción y voz IA.');
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceDictation = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg('Tu navegador no soporta dictado directo por micrófono; escribe tu consulta y el chatbot responderá por voz.');
      return;
    }

    setErrorMsg('');
    const rec = new SpeechRec();
    rec.lang = sourceLangObj.bcp47 || 'es-MX';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() || '';
      if (transcript) {
        setInputText(transcript);
        void sendToVoiceChatbot(transcript);
      }
    };
    rec.onerror = () => {
      setIsListening(false);
      setErrorMsg('No se detectó audio del micrófono o se denegó el permiso.');
    };
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleTeachChatbot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teachSource.trim() || !teachTranslation.trim() || teaching) return;
    setTeaching(true);
    setTeachFeedback('');
    try {
      const res = await fetch('/api/ai/voice-chatbot/teach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceTerm: teachSource.trim(),
          preferredTranslation: teachTranslation.trim(),
          targetLanguage: targetLangObj.nameEs,
          contextNote: teachNote.trim() || `Entrenamiento en sesión (${sourceLangObj.nameEs} → ${targetLangObj.nameEs})`,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.learnedRules)) {
        setLearnedRules(data.learnedRules);
        setTeachSource('');
        setTeachTranslation('');
        setTeachNote('');
        setTeachFeedback('Regla guardada en memoria permanente del Chatbot.');
      } else {
        setTeachFeedback(data.error || 'Error guardando regla.');
      }
    } finally {
      setTeaching(false);
    }
  };

  const swapLanguages = () => {
    const prevS = sourceCode;
    setSourceCode(targetCode);
    setTargetCode(prevS);
  };

  return (
    <div className="border border-slate-200 bg-white overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 bg-[#00223E] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#0066CC] flex items-center justify-center shrink-0">
            <Languages className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight">
              Traducción Simultánea en {WORLD_LANGUAGES_200.length} Idiomas y Chatbot de Voz con Autoaprendizaje
            </h2>
            <p className="text-[11px] text-sky-200">
              Voz en tiempo real (Speech-to-Speech) · Glosario adaptativo auto-entrenado · Enlace a Lengua de Señas
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {calibratedProfile?.useUserVoiceClone && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-amber-400/20 border border-amber-300/60 text-amber-200 whitespace-nowrap shrink-0">
              Tu Timbre ({calibratedProfile.basePitchHz} Hz)
            </span>
          )}
          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap shrink-0 ${
              autoSpeak ? 'bg-emerald-700 border-emerald-500 text-white' : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {autoSpeak ? 'Voz Natural ON' : 'Voz Silenciada'}
          </button>
          <button
            type="button"
            onClick={() => setShowMemoryPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-[#00355F] border border-sky-400/40 text-sky-100 hover:bg-[#004880] whitespace-nowrap shrink-0"
          >
            <Brain className="w-3.5 h-3.5 text-amber-300" />
            Memoria Autoaprendizaje ({learnedRules.length})
          </button>
        </div>
      </div>

      {/* 215+ Languages Selector Bar */}
      <div className="p-4 bg-[#F6F7F9] border-b border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#0066CC]" />
            <span className="font-bold text-[#0F172A]">
              Catálogo Activo: <span className="font-mono-tabular text-[#0066CC]">{WORLD_LANGUAGES_200.length} idiomas</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-500 font-medium">Región:</span>
            <select
              aria-label="Filtrar idiomas por región"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="px-2.5 py-1 text-[11px] border border-slate-300 bg-white font-medium"
            >
              {regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-11 gap-2 items-end">
          {/* Source Language */}
          <div className="md:col-span-5 space-y-1">
            <label className="block text-[11px] font-bold text-[#00355F]">
              Idioma Origen ({filteredSourceLangs.length} disponibles)
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={sourceSearch}
                onChange={(e) => setSourceSearch(e.target.value)}
                placeholder="Buscar idioma origen (ej. Español, Náhuatl, Árabe)..."
                className="w-full pl-7 pr-2.5 py-1 text-[11px] border border-slate-300 bg-white"
              />
            </div>
            <select
              aria-label="Seleccionar idioma origen"
              value={sourceCode}
              onChange={(e) => setSourceCode(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 bg-white font-semibold text-[#0F172A]"
            >
              {filteredSourceLangs.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nameEs} — {lang.nativeName} ({lang.region})
                </option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <div className="md:col-span-1 flex justify-center pb-0.5">
            <button
              type="button"
              onClick={swapLanguages}
              title="Intercambiar idioma origen y destino"
              className="p-2 border border-slate-300 bg-white text-[#00355F] hover:bg-slate-100"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          {/* Target Language */}
          <div className="md:col-span-5 space-y-1">
            <label className="block text-[11px] font-bold text-[#0066CC]">
              Idioma Traducción en Tiempo Real ({filteredTargetLangs.length} disponibles)
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={targetSearch}
                onChange={(e) => setTargetSearch(e.target.value)}
                placeholder="Buscar idioma destino (ej. Japonés, Suajili, Quechua, Francés)..."
                className="w-full pl-7 pr-2.5 py-1 text-[11px] border border-slate-300 bg-white"
              />
            </div>
            <select
              aria-label="Seleccionar idioma destino"
              value={targetCode}
              onChange={(e) => setTargetCode(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-[#0066CC] bg-white font-semibold text-[#0F172A]"
            >
              {filteredTargetLangs.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nameEs} — {lang.nativeName} ({lang.region})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Split: Voice Chatbot Conversation + Self-Learning Memory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Conversation & Voice Input */}
        <div className={`${showMemoryPanel ? 'lg:col-span-7' : 'lg:col-span-12'} flex flex-col`}>
          <div className="h-72 overflow-y-auto p-4 space-y-3 bg-white">
            {turns.map((turn) => (
              <div key={turn.id} className="space-y-2 border-b border-slate-100 pb-3 last:border-b-0">
                {/* User Message + Live Subtitle */}
                <div className="bg-slate-50 border border-slate-200 p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span className="font-bold text-[#00355F]">Ponente / Usuario ({turn.sourceLangName})</span>
                    <span className="font-mono-tabular">{turn.timestamp}</span>
                  </div>
                  <p className="text-[#0F172A] font-medium">{turn.userText}</p>
                  <p className="text-[11px] text-[#0066CC] border-t border-slate-200 pt-1">
                    <strong>Traducción ({turn.targetLangName}):</strong> {turn.userTextTranslated}
                  </p>
                </div>

                {/* Chatbot Reply + Real-Time Translation + Self-Learning Alert */}
                <div className="bg-[#0B162C] text-white p-3 text-xs space-y-1.5 border-l-4 border-sky-400">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
                      <Bot className="w-3.5 h-3.5" />
                      Chatbot Voz IA · {turn.detectedTopic}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakText(turn.translatedReply, turn.targetBcp47, turn.targetLangName)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-[#0066CC] text-white hover:bg-sky-500"
                    >
                      <Volume2 className="w-3 h-3" />
                      Escuchar Voz Natural
                    </button>
                  </div>
                  <p className="text-slate-100">{turn.replyInSourceLang}</p>
                  <div className="p-2 bg-slate-900/90 border border-sky-400/30 space-y-0.5">
                    <p className="text-sky-200 font-semibold">
                      [{turn.targetLangName}]: {turn.translatedReply}
                    </p>
                    {turn.phoneticGuide && (
                      <p className="text-[10px] text-slate-400 font-mono-tabular">
                        Fonética: {turn.phoneticGuide}
                      </p>
                    )}
                  </div>

                  {turn.newlyLearnedRule && (
                    <div className="flex items-center gap-1.5 text-[11px] bg-emerald-900/60 border border-emerald-400/50 text-emerald-200 px-2 py-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>
                        Autoaprendizaje activado: guardó &ldquo;{turn.newlyLearnedRule.sourceTerm}&rdquo; → &ldquo;
                        {turn.newlyLearnedRule.preferredTranslation}&rdquo;
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Voice + Text Composer */}
          <div className="p-3.5 bg-slate-50 border-t border-slate-200 space-y-2">
            {errorMsg && (
              <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1.5">
                {errorMsg}
              </p>
            )}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <button
                type="button"
                onClick={toggleVoiceDictation}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  isListening
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-[#00355F] text-white hover:bg-[#00223E]'
                }`}
              >
                {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {isListening ? 'Detener Dictado' : 'Hablar por Voz'}
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void sendToVoiceChatbot();
                }}
                placeholder={`Escribe o dicta en ${sourceLangObj.nameEs} para traducir a ${targetLangObj.nameEs}...`}
                className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-300 bg-white"
              />

              <button
                type="button"
                onClick={() => void sendToVoiceChatbot()}
                disabled={loading || !inputText.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0066CC] text-white hover:bg-[#0052A3] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                {loading ? 'Traduciendo...' : 'Traducir y Responder'}
              </button>
            </div>

            {/* Embedded Sign Language Interpreter Frame Inside Translation Box */}
            <SignLanguageInterpreterBox
              glosses={turns[turns.length - 1]?.signLanguageGloss || []}
              subtitleText={turns[turns.length - 1]?.translatedReply || ''}
              targetLanguageName={targetLangObj.nameEs}
              isSpeaking={isBotSpeaking}
              compact
            />
          </div>
        </div>

        {/* Self-Learning Knowledge & Training Panel */}
        {showMemoryPanel && (
          <div className="lg:col-span-5 p-4 bg-[#F8FAFC] space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#00355F]" />
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Glosario de Autoaprendizaje IA
                </h3>
              </div>
              <span className="text-[10px] font-mono-tabular px-2 py-0.5 bg-sky-100 text-[#00355F] font-bold">
                {learnedRules.length} reglas
              </span>
            </div>

            <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
              {learnedRules.map((rule) => (
                <div key={rule.id} className="p-2.5 bg-white border border-slate-200 text-[11px] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F172A] truncate">
                      {rule.sourceTerm} → <span className="text-[#0066CC]">{rule.preferredTranslation}</span>
                    </span>
                    <span className="font-mono-tabular text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-700 shrink-0">
                      Usos: {rule.usageCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>{rule.targetLanguage}</span>
                    <span
                      className={`font-semibold ${
                        rule.origin === 'Auto-Aprendizaje IA' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {rule.origin}
                    </span>
                  </div>
                  {rule.contextNote && <p className="text-[10px] text-slate-600">{rule.contextNote}</p>}
                </div>
              ))}
            </div>

            {/* Teach / Correct Chatbot Form */}
            <form onSubmit={handleTeachChatbot} className="p-3 bg-white border border-slate-200 space-y-2 text-xs">
              <p className="text-[11px] font-bold text-[#00355F] flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" />
                Entrenar o Corregir Regla al Chatbot ({targetLangObj.nameEs})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <input
                  type="text"
                  required
                  value={teachSource}
                  onChange={(e) => setTeachSource(e.target.value)}
                  placeholder="Término origen (ej. CFDI 4.0)"
                  className="px-2.5 py-1.5 text-[11px] border border-slate-300"
                />
                <input
                  type="text"
                  required
                  value={teachTranslation}
                  onChange={(e) => setTeachTranslation(e.target.value)}
                  placeholder="Traducción preferida"
                  className="px-2.5 py-1.5 text-[11px] border border-slate-300"
                />
              </div>
              <input
                type="text"
                value={teachNote}
                onChange={(e) => setTeachNote(e.target.value)}
                placeholder="Contexto técnico opcional (ej. Facturación SAT)"
                className="w-full px-2.5 py-1.5 text-[11px] border border-slate-300"
              />
              <button
                type="submit"
                disabled={teaching}
                className="w-full py-1.5 text-[11px] font-semibold bg-[#00355F] text-white hover:bg-[#00223E] disabled:opacity-50"
              >
                {teaching ? 'Guardando...' : 'Guardar en Memoria de Autoaprendizaje'}
              </button>
              {teachFeedback && (
                <p className="text-[11px] text-emerald-700 flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {teachFeedback}
                </p>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
