import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Glasses,
  CreditCard,
  CheckCircle2,
  Plus,
  Trash2,
  ArrowRight,
  Compass,
  Building2,
  Sliders,
} from 'lucide-react';
import {
  JULIO_LARA_AVATAR_URL,
  JULIO_VR_HOLOGRAM_URL,
  VR_SHOWROOM_IMAGE_URL,
  corporateDivisions,
  paymentSchemes,
} from '../data/jjmCatalog';
import { useLanguageCompanion } from '../context/LanguageCompanionContext';
import type { ServiceOrder } from '../types';

interface JulioLaraProps {
  preselectedService?: { division: string; service: string; priceMxn: number } | null;
  onOrderCreated?: (order: ServiceOrder) => void;
}

interface ChatItem {
  role: 'user' | 'assistant';
  text: string;
  recommendations?: { division: string; service: string; estimatedPriceMxn: number }[];
}

const VR_STAGES = [
  {
    id: 'diagnostico',
    label: '01. Diagnóstico Espacial',
    angle: -16,
    backdrop: JULIO_VR_HOLOGRAM_URL,
    desc: 'Evaluación ejecutiva de metas operativas, brechas normativas y oportunidades de transformación.',
  },
  {
    id: 'arquitectura',
    label: '02. Arquitectura de Solución',
    angle: 0,
    backdrop: VR_SHOWROOM_IMAGE_URL,
    desc: 'Visualización inmersiva de las 14 divisiones JJM, normas ISO/CMMI y fábrica de software.',
  },
  {
    id: 'impacto',
    label: '03. Simulación de ROI',
    angle: 14,
    backdrop: JULIO_VR_HOLOGRAM_URL,
    desc: 'Proyección financiera en tiempo real de eficiencia operativa y retorno de inversión.',
  },
  {
    id: 'facturacion',
    label: '04. Cierre y Facturación',
    angle: 24,
    backdrop: VR_SHOWROOM_IMAGE_URL,
    desc: 'Configuración de esquema de cobro flexible y emisión instantánea de folio corporativo.',
  },
];

export const JulioLaraAssistantView: React.FC<JulioLaraProps> = ({
  preselectedService,
  onOrderCreated,
}) => {
  const [vrStageIdx, setVrStageIdx] = useState(0);
  const [vrTilt, setVrTilt] = useState({ x: 0, y: 0 });
  const [vrImmersive, setVrImmersive] = useState(true);
  const [voiceOutput, setVoiceOutput] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Interactive ROI Simulator inside VR Stage 3
  const [teamSize, setTeamSize] = useState(120);

  const [messages, setMessages] = useState<ChatItem[]>([
    {
      role: 'assistant',
      text: 'Bienvenido a la Sala Ejecutiva de Realidad Virtual de JJM Tecnologías Innovadoras. Soy el Ing. Julio Lara. Puede hablarme por voz o escribir su meta empresarial —certificaciones ISO/CMMI, ciberseguridad, fábrica de software, licencias o evaluaciones NOM-035— y estructuraremos su solución, proyección de ROI y esquema de pago al instante.',
    },
  ]);

  const [cart, setCart] = useState<{ division: string; service: string; priceMxn: number }[]>(
    preselectedService ? [preselectedService] : []
  );
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [company, setCompany] = useState('');
  const [selectedScheme, setSelectedScheme] = useState(paymentSchemes[0]);
  const [orderResult, setOrderResult] = useState<ServiceOrder | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const { speakNaturally, stopSpeaking } = useLanguageCompanion();

  useEffect(() => {
    if (preselectedService) {
      setCart((prev) => {
        if (prev.some((i) => i.service === preselectedService.service)) return prev;
        return [...prev, preselectedService];
      });
      setVrStageIdx(1);
    }
  }, [preselectedService]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speakText = (text: string) => {
    if (!voiceOutput) return;
    setIsSpeaking(true);
    void speakNaturally(text).finally(() => setIsSpeaking(false));
  };

  const handleSend = async (overrideText?: string) => {
    const query = (overrideText ?? input).trim();
    if (!query || loading) return;
    setErrorMsg(null);
    const nextHistory = [...messages, { role: 'user' as const, text: query }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/julio-lara', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          vrStage: VR_STAGES[vrStageIdx].label,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo consultar al asistente.');
      }
      const replyText = String(data.reply || 'Permítame orientarle con nuestras 14 divisiones.');
      const recs = Array.isArray(data.recommendedServices) ? data.recommendedServices : [];
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: replyText, recommendations: recs },
      ]);
      speakText(replyText);

      if (typeof data.nextVrStage === 'string') {
        const idx = VR_STAGES.findIndex(
          (s) =>
            data.nextVrStage.toLowerCase().includes(s.id) ||
            s.label.toLowerCase().includes(data.nextVrStage.toLowerCase())
        );
        if (idx >= 0) setVrStageIdx(idx);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error de conexión con el asistente.');
    } finally {
      setLoading(false);
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMsg('El dictado por voz requiere un navegador compatible con Web Speech API (Chrome/Edge).');
      return;
    }

    const recognition = new SpeechRecognition() as {
      lang: string;
      interimResults: boolean;
      onstart: () => void;
      onend: () => void;
      onerror: () => void;
      onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
      start: () => void;
    };
    recognition.lang = 'es-MX';
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput(transcript);
        void handleSend(transcript);
      }
    };
    recognition.start();
  };

  const addToCart = (division: string, service: string, priceMxn: number) => {
    setCart((prev) => [...prev, { division, service, priceMxn }]);
    setVrStageIdx(3);
  };

  const removeFromCart = (idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  const totalMxn = cart.reduce((acc, item) => acc + item.priceMxn, 0);
  const projectedAnnualSavings = Math.round(Math.max(totalMxn, 45000) * 2.85 + teamSize * 1450);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || !clientName.trim() || !clientEmail.trim()) {
      setErrorMsg('Agregue al menos un servicio e ingrese su nombre y correo corporativo.');
      return;
    }
    setSubmittingOrder(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/public/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName,
          clientEmail,
          company,
          paymentScheme: selectedScheme,
          items: cart,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al emitir la orden.');
      setOrderResult(data.order);
      onOrderCreated?.(data.order);
      speakText(`Su orden corporativa con folio ${data.order.folio} ha sido generada exitosamente.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al procesar contratación.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div className="bg-[#001B33] text-white min-h-screen pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Executive Cinematic Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-[#1A4A73] pb-6"
        >
          <div className="flex items-center gap-5">
            <div className="relative shrink-0 bg-white border border-[#7399C6]/70 shadow-lg p-1">
              <img
                src={JULIO_LARA_AVATAR_URL}
                alt="Ing. Julio Lara — Imagen Plana Dirección Digitalizada IA y RV"
                referrerPolicy="no-referrer"
                className="w-20 h-24 object-contain"
              />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#A7C6ED] tracking-wide">
                Asistente Digitalizado IA · Entorno Inmersivo de Realidad Virtual
              </p>
              <h1 className="font-editorial text-2xl sm:text-4xl font-medium text-white tracking-tight text-balance">
                Ing. Julio Lara — Consultoría Espacial y Contratación
              </h1>
              <p className="text-sm text-[#CBD5E1] mt-1 max-w-2xl">
                Guía intuitiva por voz, texto y navegación 3D/RV para diseñar su arquitectura tecnológica y cerrar su orden con total claridad.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Live Audio Waveform Indicator */}
            <div className="flex items-center gap-2 px-3.5 py-2 bg-[#00223E] border border-[#1A4A73]">
              <div className="flex items-end gap-0.5 h-4">
                {[0.4, 0.85, 0.55, 1, 0.65, 0.9, 0.45].map((h, i) => (
                  <span
                    key={i}
                    className={`w-0.5 bg-[#A7C6ED] transition-all duration-200 ${
                      isSpeaking || isListening ? 'animate-pulse' : 'opacity-40'
                    }`}
                    style={{
                      height: `${(isSpeaking || isListening ? h : 0.25) * 16}px`,
                    }}
                  />
                ))}
              </div>
              <span className="text-[11px] font-mono-tabular text-[#CBD5E1]">
                {isListening ? 'Escuchando voz' : isSpeaking ? 'Reproduciendo voz' : 'Voz lista'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setVrImmersive((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                vrImmersive
                  ? 'bg-[#00355F] text-white border-[#A7C6ED]'
                  : 'bg-[#00223E] text-[#CBD5E1] border-[#1A4A73] hover:text-white'
              }`}
            >
              <Glasses className="w-4 h-4" />
              {vrImmersive ? 'Modo RV 3D Activo' : 'Activar RV 3D'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (voiceOutput) stopSpeaking();
                setVoiceOutput((v) => !v);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#1A4A73] bg-[#00223E] text-[#E2E8F0] hover:border-[#A7C6ED] whitespace-nowrap shrink-0"
            >
              {voiceOutput ? <Volume2 className="w-4 h-4 text-[#A7C6ED]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              {voiceOutput ? 'Voz Activa' : 'Silencio'}
            </button>
          </div>
        </motion.div>

        {/* Main Grid: VR Spatial Command + AI Conversation + Executive Checkout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Interactive 3D/VR Spatial Briefing + AI Chat */}
          <div className="lg:col-span-7 space-y-6">
            <div
              className="relative overflow-hidden border border-[#1A4A73] bg-[#00223E]"
              onMouseMove={(e) => {
                if (!vrImmersive) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
                const ny = ((e.clientY - rect.top) / rect.height - 0.5) * -9;
                setVrTilt({ x: ny, y: nx });
              }}
              onMouseLeave={() => setVrTilt({ x: 0, y: 0 })}
            >
              <div className="relative h-80 sm:h-[340px] overflow-hidden">
                <img
                  src={VR_STAGES[vrStageIdx].backdrop}
                  alt="Sala Inmersiva de Realidad Virtual JJM"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-55 transition-transform duration-300 ease-out"
                  style={{
                    transform: vrImmersive
                      ? `perspective(1000px) rotateX(${vrTilt.x}deg) rotateY(${vrTilt.y + VR_STAGES[vrStageIdx].angle * 0.25}deg) scale(1.07)`
                      : 'none',
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#001B33] via-[#00223E]/55 to-transparent" />

                <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-between">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-sky-300 font-mono-tabular">
                        <Compass className="w-4 h-4" />
                        <span>SALA ESPACIAL RV · {VR_STAGES[vrStageIdx].label}</span>
                      </div>
                      <span className="inline-block text-[11px] text-slate-300 font-mono-tabular">
                        ENTORNO RV 360° · RETRATO PLANO DE DIRECCIÓN DIGITALIZADA
                      </span>
                    </div>

                    {/* Explicit Flat 2D Portrait of Ing. Julio Lara inside Digitalized Direction & VR */}
                    <div className="flex items-center gap-2.5 bg-[#001B33]/90 border border-[#7399C6]/70 px-2.5 py-2 shrink-0">
                      <img
                        src={JULIO_LARA_AVATAR_URL}
                        alt="Ing. Julio Lara — Retrato Plano"
                        referrerPolicy="no-referrer"
                        className="w-12 h-16 object-contain bg-white p-0.5 border border-[#A7C6ED]/60 shrink-0"
                      />
                      <div className="text-left">
                        <p className="text-[11px] font-bold text-white leading-tight">Ing. Julio Lara</p>
                        <p className="text-[10px] text-[#A7C6ED] leading-tight">Dirección Digitalizada</p>
                        <p className="text-[9px] text-emerald-300 font-mono-tabular mt-0.5">Vista Plana 2D</p>
                      </div>
                    </div>
                  </div>

                  {/* Stage-dependent VR Overlay */}
                  {vrStageIdx === 2 ? (
                    <div className="p-4 rounded-xl bg-[#07101F]/90 backdrop-blur-md border border-sky-400/30 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                          <Sliders className="w-4 h-4" />
                          Simulador Interactivo de Impacto y ROI Anual
                        </div>
                        <span className="text-xs font-mono-tabular text-white">
                          Colaboradores: {teamSize}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={1000}
                        step={10}
                        value={teamSize}
                        onChange={(e) => setTeamSize(Number(e.target.value))}
                        aria-label="Tamaño de equipo para proyección ROI"
                        className="w-full accent-[#0077FF]"
                      />
                      <div className="grid grid-cols-3 gap-3 text-xs pt-1">
                        <div>
                          <p className="text-slate-400">Ahorro Proyectado</p>
                          <p className="text-base font-bold font-mono-tabular text-emerald-400">
                            ${projectedAnnualSavings.toLocaleString('es-MX')} MXN
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Reducción de Riesgos</p>
                          <p className="text-base font-bold font-mono-tabular text-sky-300">-68.4%</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Retorno Estimado</p>
                          <p className="text-base font-bold font-mono-tabular text-white">4.2 meses</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-200 max-w-xl">
                        {VR_STAGES[vrStageIdx].desc}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {corporateDivisions.slice(vrStageIdx * 3, vrStageIdx * 3 + 4).map((div) => (
                          <button
                            key={div.id}
                            type="button"
                            onClick={() =>
                              addToCart(div.title, div.subgroups[0].items[0], div.startingPriceMxn)
                            }
                            className="text-left p-3 rounded-xl bg-[#07101F]/80 backdrop-blur-md border border-white/15 hover:bg-[#0066CC]/85 hover:border-sky-300 transition-all"
                          >
                            <p className="text-[11px] font-mono-tabular text-sky-300">Div. {div.roman}.</p>
                            <p className="text-xs font-semibold text-white line-clamp-2 mt-0.5">{div.title}</p>
                            <p className="text-[11px] font-mono-tabular text-slate-200 mt-1">
                              ${div.startingPriceMxn.toLocaleString('es-MX')}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* VR Stage Navigation */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-slate-800 bg-[#07101F]">
                {VR_STAGES.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setVrStageIdx(idx)}
                    className={`px-3 py-3 text-left text-xs transition-colors border-r border-slate-800 last:border-r-0 ${
                      vrStageIdx === idx
                        ? 'bg-[#0066CC]/30 text-white font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <div className="truncate">{st.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* AI Conversation Console */}
            <div className="rounded-2xl border border-slate-800 bg-[#0B162C] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800 bg-[#081122] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <img
                    src={JULIO_LARA_AVATAR_URL}
                    alt="Ing. Julio Lara"
                    referrerPolicy="no-referrer"
                    className="w-10 h-12 object-contain bg-white p-0.5 border border-sky-400/50 shrink-0"
                  />
                  <div>
                    <h2 className="text-sm font-bold text-white">Diálogo Ejecutivo IA — Ing. Julio Lara</h2>
                    <p className="text-xs text-slate-400">Recomendación personalizada, arquitectura y presupuesto inmediato</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {['ISO 27002 y Pentesting', 'Fábrica de Software', 'Evaluación NOM-035'].map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => void handleSend(`Necesito asesoría ejecutiva sobre ${quick}`)}
                      className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-700 bg-[#0B162C] text-slate-200 hover:border-sky-400 hover:text-white whitespace-nowrap shrink-0"
                    >
                      {quick}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-80 overflow-y-auto p-5 space-y-4 bg-[#07101F]">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#0066CC] text-white'
                          : 'bg-[#0E1C38] border border-slate-800 text-slate-100'
                      }`}
                    >
                      {msg.text}
                    </div>
                    {msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="mt-2.5 w-full max-w-[88%] space-y-2">
                        {msg.recommendations.map((rec, rIdx) => (
                          <div
                            key={rIdx}
                            className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-sky-500/40 bg-[#0B1E3D]"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-sky-300 truncate">{rec.division}</p>
                              <p className="text-sm font-semibold text-white truncate">{rec.service}</p>
                              <p className="text-xs font-mono-tabular text-slate-300 mt-0.5">
                                Inversión estimada: ${Number(rec.estimatedPriceMxn).toLocaleString('es-MX')} MXN
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                addToCart(rec.division, rec.service, Number(rec.estimatedPriceMxn) || 25000)
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0066CC] text-white hover:bg-[#0052A3] whitespace-nowrap shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Agregar
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {loading && (
                  <div className="text-xs text-sky-300">
                    Ing. Julio Lara está estructurando su propuesta...
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {errorMsg && (
                <div className="px-5 py-2 bg-rose-950/70 border-t border-rose-800 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}

              <div className="p-4 border-t border-slate-800 bg-[#081122] flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={startVoiceInput}
                  title="Hablar por micrófono"
                  className={`p-2.5 rounded-xl border transition-colors shrink-0 ${
                    isListening
                      ? 'bg-rose-600 text-white border-rose-500'
                      : 'bg-[#0B162C] text-slate-200 border-slate-700 hover:border-sky-400'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSend();
                  }}
                  placeholder="Escriba o dicte su necesidad tecnológica, certificación o equipo..."
                  className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-700 bg-[#07101F] text-white focus:outline-none focus:ring-2 focus:ring-[#0066CC]"
                />
                <button
                  type="button"
                  onClick={() => void handleSend()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#0066CC] text-white hover:bg-[#0052A3] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  Consultar
                </button>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Executive Selection & Multi-Scheme Billing */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0B162C] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-bold text-white">Concretización y Facturación Ejecutiva</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Amplia variedad de esquemas de pago y emisión inmediata de folio
                </p>
              </div>
              <CreditCard className="w-5 h-5 text-sky-400" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Agregar solución de las 14 divisiones JJM
              </label>
              <select
                aria-label="Seleccionar división corporativa"
                onChange={(e) => {
                  const found = corporateDivisions.find((d) => d.id === e.target.value);
                  if (found) {
                    addToCart(
                      `${found.roman}. ${found.title}`,
                      found.subgroups[0].items[0],
                      found.startingPriceMxn
                    );
                    e.target.value = '';
                  }
                }}
                defaultValue=""
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-700 bg-[#07101F] text-slate-100"
              >
                <option value="" disabled>
                  + Seleccionar división corporativa...
                </option>
                {corporateDivisions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.roman}. {d.title} (${d.startingPriceMxn.toLocaleString('es-MX')} MXN)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-700 text-center text-xs text-slate-400">
                  Consulte al Ing. Julio Lara o seleccione una división para estructurar su orden de contratación.
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-slate-800 bg-[#07101F]"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-sky-300 truncate">{item.division}</p>
                      <p className="text-xs font-semibold text-white">{item.service}</p>
                      <p className="text-xs font-mono-tabular text-slate-300 mt-1">
                        ${item.priceMxn.toLocaleString('es-MX')} MXN
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(idx)}
                      aria-label="Quitar servicio"
                      className="p-1 text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between py-3.5 border-y border-slate-800">
              <span className="text-xs font-medium text-slate-300">Total Estimado (IVA no incluido)</span>
              <span className="text-2xl font-bold font-mono-tabular text-white">
                ${totalMxn.toLocaleString('es-MX')} MXN
              </span>
            </div>

            {orderResult ? (
              <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/50 space-y-2">
                <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  Orden de Contratación Emitida
                </div>
                <p className="text-xs text-emerald-100">
                  Folio: <span className="font-mono-tabular font-bold">{orderResult.folio}</span>
                </p>
                <p className="text-xs text-emerald-200">Esquema: {orderResult.paymentScheme}</p>
                <p className="text-xs text-emerald-200">
                  Total: <span className="font-mono-tabular font-semibold">${orderResult.totalMxn.toLocaleString('es-MX')} MXN</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOrderResult(null);
                    setCart([]);
                  }}
                  className="mt-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  Nueva Contratación
                </button>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Esquema de Pago y Cobro
                  </label>
                  <select
                    value={selectedScheme}
                    onChange={(e) => setSelectedScheme(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-700 bg-[#07101F] text-white"
                  >
                    {paymentSchemes.map((sch) => (
                      <option key={sch} value={sch}>
                        {sch}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Nombre del titular"
                    className="px-3 py-2.5 text-xs rounded-xl border border-slate-700 bg-[#07101F] text-white"
                  />
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="Correo corporativo"
                    className="px-3 py-2.5 text-xs rounded-xl border border-slate-700 bg-[#07101F] text-white"
                  />
                </div>
                <div className="relative">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Empresa, Institución o Razón Social (Opcional)"
                    className="w-full pl-8 pr-3 py-2.5 text-xs rounded-xl border border-slate-700 bg-[#07101F] text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingOrder || cart.length === 0}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold rounded-xl bg-[#0066CC] text-white hover:bg-[#0052A3] disabled:opacity-50 transition-colors"
                >
                  {submittingOrder ? 'Generando Folio...' : 'Contratar y Emitir Orden de Facturación'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
