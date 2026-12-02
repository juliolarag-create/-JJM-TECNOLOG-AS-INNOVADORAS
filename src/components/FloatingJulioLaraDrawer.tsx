import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Send, X, Glasses, ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { JULIO_LARA_AVATAR_URL } from '../data/jjmCatalog';
import { useLanguageCompanion } from '../context/LanguageCompanionContext';
import type { PublicTab } from '../types';

interface FloatingJulioLaraDrawerProps {
  activeTab: PublicTab;
  onOpenFullVR: (service?: { division: string; service: string; priceMxn: number }) => void;
}

const CONTEXT_SUGGESTIONS: Record<PublicTab, string[]> = {
  'quienes-somos': ['¿Qué certificaciones ISO maneja JJM?', 'Quiero conocer su metodología de transformación'],
  'productos-servicios': ['Cotizar Fábrica de Software a la medida', 'Necesito Pentesting y cumplimiento ISO 27001'],
  alianzas: ['¿Cómo formalizar una alianza institucional?', 'Programas de tecnología con causa social'],
  publicaciones: ['¿Cómo implementar CMMI Nivel 5?', 'Información sobre Incubadoras ITN'],
  contactanos: ['Agendar demostración ejecutiva hoy', 'Esquemas de financiamiento corporativo'],
};

export const FloatingJulioLaraDrawer: React.FC<FloatingJulioLaraDrawerProps> = ({
  activeTab,
  onOpenFullVR,
}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<
    {
      role: 'user' | 'assistant';
      text: string;
      recs?: { division: string; service: string; estimatedPriceMxn: number }[];
    }[]
  >([
    {
      role: 'assistant',
      text: 'Soy el Ing. Julio Lara. ¿Qué objetivo estratégico desea concretar hoy? Puedo guiarle por voz o texto y preparar su cotización al instante.',
    },
  ]);

  const { speakNaturally, stopSpeaking } = useLanguageCompanion();

  const speak = (txt: string) => {
    if (!voiceEnabled) return;
    void speakNaturally(txt);
  };

  const sendMessage = async (override?: string) => {
    const query = (override ?? input).trim();
    if (!query || loading) return;
    const next = [...messages, { role: 'user' as const, text: query }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/ai/julio-lara', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          history: next.map((m) => ({ role: m.role, text: m.text })),
          vrStage: `Consulta contextual en pestaña ${activeTab}`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.reply) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: data.reply, recs: data.recommendedServices || [] },
        ]);
        speak(data.reply);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: data.error || 'No se pudo procesar la consulta en este momento.' },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVoice = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition() as {
      lang: string;
      onstart: () => void;
      onend: () => void;
      onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
      start: () => void;
    };
    rec.lang = 'es-MX';
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript;
      if (t) void sendMessage(t);
    };
    rec.start();
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mb-3 w-[340px] sm:w-[390px] border border-[#7399C6]/50 bg-[#00223E] text-white shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-[#00355F] border-b border-[#1A4A73] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={JULIO_LARA_AVATAR_URL}
                  alt="Ing. Julio Lara"
                  referrerPolicy="no-referrer"
                  className="w-11 h-12 object-contain bg-white border border-[#A7C6ED]/60 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-editorial text-sm font-semibold text-white truncate">
                    Ing. Julio Lara · Guía IA
                  </p>
                  <p className="text-[11px] text-[#A7C6ED] truncate">Asesoría Ejecutiva Voz y RV</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (voiceEnabled) stopSpeaking();
                    setVoiceEnabled((v) => !v);
                  }}
                  aria-label="Alternar voz audible"
                  className="p-1.5 text-[#CBD5E1] hover:bg-white/10"
                >
                  {voiceEnabled ? <Volume2 className="w-4 h-4 text-[#A7C6ED]" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar asistente"
                  className="p-1.5 text-[#CBD5E1] hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="h-64 overflow-y-auto p-4 space-y-3 bg-[#001B33]">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[90%] px-3.5 py-2.5 text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#00355F] border border-[#7399C6]/40 text-white'
                        : 'bg-[#06243F] border border-[#1A4A73] text-[#F1F5F9]'
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.recs && m.recs.length > 0 && (
                    <div className="mt-2 w-[90%] space-y-1.5">
                      {m.recs.map((r, rIdx) => (
                        <button
                          key={rIdx}
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            onOpenFullVR({
                              division: r.division,
                              service: r.service,
                              priceMxn: Number(r.estimatedPriceMxn) || 25000,
                            });
                          }}
                          className="w-full text-left p-2.5 bg-[#00355F] border border-[#A7C6ED]/50 hover:border-white transition-colors flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-white truncate">{r.service}</p>
                            <p className="text-[10px] font-mono-tabular text-[#A7C6ED]">
                              ${Number(r.estimatedPriceMxn).toLocaleString('es-MX')} MXN · Ir a Sala RV
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#A7C6ED] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="text-[11px] text-[#A7C6ED]">Ing. Julio Lara analizando...</div>
              )}
            </div>

            {/* Contextual Quick Prompts */}
            <div className="px-3 py-2 bg-[#00223E] border-t border-[#1A4A73] flex flex-wrap gap-1.5">
              {CONTEXT_SUGGESTIONS[activeTab].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void sendMessage(s)}
                  className="text-[10px] px-2.5 py-1 bg-[#00355F] border border-[#1A4A73] text-[#E2E8F0] hover:border-[#A7C6ED] hover:text-white transition-colors truncate max-w-full"
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Input & Full VR CTA */}
            <div className="p-3 bg-[#00223E] border-t border-[#1A4A73] space-y-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleVoice}
                  aria-label="Dictar por voz"
                  className={`p-2 border shrink-0 ${
                    listening
                      ? 'bg-rose-600 border-rose-500 text-white'
                      : 'bg-[#001B33] border-[#1A4A73] text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void sendMessage();
                  }}
                  placeholder="Escriba su consulta..."
                  className="flex-1 px-3 py-2 text-xs border border-[#1A4A73] bg-[#001B33] text-white focus:outline-none focus:border-[#A7C6ED]"
                />
                <button
                  type="button"
                  onClick={() => void sendMessage()}
                  disabled={loading}
                  aria-label="Enviar consulta"
                  className="p-2 bg-[#7399C6] text-[#00223E] font-semibold hover:bg-[#A7C6ED] shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenFullVR();
                }}
                className="w-full py-2 px-3 bg-white text-[#00355F] hover:bg-[#E6EEF6] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Glasses className="w-4 h-4" />
                Entrar a Sala Completa de Realidad Virtual y Cobro
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Institutional Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group flex items-center gap-3 pl-2 pr-4 py-2 bg-[#00355F] text-white border border-[#7399C6]/60 shadow-xl hover:bg-[#06243F] transition-all"
      >
        <img
          src={JULIO_LARA_AVATAR_URL}
          alt="Asistente IA Ing. Julio Lara"
          referrerPolicy="no-referrer"
          className="w-9 h-11 object-contain bg-white p-0.5 border border-[#A7C6ED]/70 shrink-0"
        />
        <div className="text-left">
          <p className="font-editorial text-xs font-semibold leading-tight text-white">Ing. Julio Lara</p>
          <p className="text-[10px] text-[#A7C6ED] leading-tight">Guía IA · Voz y RV</p>
        </div>
      </button>
    </div>
  );
};
