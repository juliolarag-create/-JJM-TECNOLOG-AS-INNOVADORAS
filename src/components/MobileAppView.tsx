import React, { useEffect, useState } from 'react';
import {
  Smartphone,
  ShieldCheck,
  MapPin,
  MessageSquare,
  Send,
  History,
  CheckCircle2,
  Cpu,
  Zap,
  Globe,
} from 'lucide-react';
import { JJM_MARK_URL } from '../data/jjmCatalog';
import type { ContactSubmission, SelfOptimizationRule } from '../types';

const MOBILE_NON_FUNCTIONAL = [
  { title: '1. Seguridad', desc: 'Cifrado extremo a extremo TLS 1.3 en formularios y sesiones.' },
  { title: '2. Disponibilidad', desc: 'Arquitectura redundante activa 24/7 con inactividad mínima.' },
  { title: '3. Usabilidad', desc: 'Controles táctiles ≥44px con guía intuitiva paso a paso.' },
  { title: '4. Rendimiento', desc: 'Carga instantánea y envío asíncrono de mensajes sin latencia.' },
  { title: '5. Compatibilidad', desc: 'Nativo para Android, iOS (Apple), HarmonyOS y PWA.' },
  { title: '6. Accesibilidad', desc: 'Lector de pantalla, alto contraste WCAG AA y lengua de señas.' },
  { title: '7. Escalabilidad', desc: 'Balanceo automático ante picos de usuarios y mensajes.' },
  { title: '8. Mantenimiento', desc: 'Despliegue continuo OTA gobernado por IA autoaprendiente.' },
];

export const MobileAppView: React.FC = () => {
  const [osTarget, setOsTarget] = useState<'ios' | 'android' | 'cross'>('ios');
  const [mobileScreen, setMobileScreen] = useState<'contacto' | 'mapa' | 'buzon' | 'historial'>('contacto');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [submission, setSubmission] = useState<ContactSubmission | null>(null);
  const [historyList, setHistoryList] = useState<ContactSubmission[]>([]);
  const [optimizations, setOptimizations] = useState<SelfOptimizationRule[]>([]);

  useEffect(() => {
    fetch('/api/public/optimizations')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.rules)) setOptimizations(d.rules);
      })
      .catch(() => {});
  }, []);

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSending(true);
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: mobileScreen === 'buzon' ? 'queja' : 'contacto',
          name,
          email,
          phone,
          organization: `App Móvil (${osTarget.toUpperCase()})`,
          message,
        }),
      });
      const data = await res.json();
      if (res.ok && data.submission) {
        setSubmission(data.submission);
        setHistoryList((prev) => [data.submission, ...prev]);
        setMessage('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-[#0066CC]">
            Ecosistema Móvil Multiplataforma · Android · iOS (Apple) · PWA
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Aplicación Móvil Ejecutiva JJM y Autoaprendizaje IA
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Cumplimiento íntegro de los 8 requerimientos funcionales y 8 no funcionales móviles con sincronización directa al servidor.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg shrink-0">
          {[
            { id: 'ios', label: 'iOS (Apple)' },
            { id: 'android', label: 'Android' },
            { id: 'cross', label: 'Multiplataforma' },
          ].map((os) => (
            <button
              key={os.id}
              type="button"
              onClick={() => setOsTarget(os.id as 'ios' | 'android' | 'cross')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                osTarget === os.id
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {os.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 5 Cols: Interactive Smartphone Companion */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-[360px] rounded-[2.25rem] border-[8px] border-[#0B162C] bg-white shadow-xl overflow-hidden">
            {/* Mobile Top Chrome */}
            <div className="bg-[#0B162C] text-white px-5 pt-4 pb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img
                  src={JJM_MARK_URL}
                  alt="JJM"
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 object-contain bg-transparent"
                />
                <span className="text-xs font-semibold">JJM Mobile · {osTarget === 'ios' ? 'iOS' : osTarget === 'android' ? 'Android' : 'Universal'}</span>
              </div>
              <span className="text-[10px] font-mono-tabular text-sky-300">TLS 1.3</span>
            </div>

            {/* Mobile Viewport */}
            <div className="p-4 h-[460px] overflow-y-auto bg-[#F4F7FA] space-y-3">
              {mobileScreen === 'contacto' || mobileScreen === 'buzon' ? (
                <form onSubmit={handleMobileSubmit} className="space-y-3">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <p className="text-xs font-bold text-[#0F172A]">
                      {mobileScreen === 'buzon'
                        ? 'Buzón Móvil de Quejas y Sugerencias'
                        : 'Contacto Directo con Seguimiento IA'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Confirmación inmediata, respuesta automática y cifrado de datos.
                    </p>
                  </div>

                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nombre completo"
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Correo electrónico"
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Teléfono (+52)"
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white"
                  />
                  <textarea
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      mobileScreen === 'buzon'
                        ? 'Describa su queja o sugerencia...'
                        : '¿En qué solución tecnológica podemos ayudarle?'
                    }
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white"
                  />
                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0066CC] text-white text-xs font-semibold hover:bg-[#0052A3] disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {sending ? 'Encriptando y enviando...' : 'Enviar Mensaje Seguro'}
                  </button>

                  {submission && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4" />
                        Confirmado · {submission.id}
                      </div>
                      <p className="text-[11px] text-emerald-900">
                        Categoría IA: {submission.aiCategory}
                      </p>
                      <p className="text-[11px] text-slate-700 bg-white p-2 rounded-lg border border-emerald-100">
                        {submission.autoReply}
                      </p>
                    </div>
                  )}
                </form>
              ) : mobileScreen === 'mapa' ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <p className="text-xs font-bold text-[#0F172A]">Ubicación en Tiempo Real</p>
                    <p className="text-[11px] text-slate-500">
                      JJM Tecnologías Innovadoras, S.A. de C.V. · CDMX / Área Metropolitana
                    </p>
                  </div>
                  <div className="relative h-56 rounded-xl bg-[#0B162C] overflow-hidden border border-slate-300 p-4 flex flex-col justify-between text-white">
                    <svg viewBox="0 0 300 180" className="absolute inset-0 w-full h-full opacity-35">
                      <path d="M0 40 H300 M0 90 H300 M0 140 H300 M60 0 V180 M150 0 V180 M240 0 V180" stroke="#38BDF8" strokeWidth="0.7" />
                      <circle cx="150" cy="90" r="34" fill="none" stroke="#38BDF8" strokeWidth="1" />
                    </svg>
                    <div className="relative z-10 text-[11px] font-mono-tabular text-sky-300">
                      GPS ACTIVO · 19.4326° N, 99.1332° W
                    </div>
                    <div className="relative z-10 flex items-center gap-2 bg-white/10 backdrop-blur p-2.5 rounded-lg border border-white/20">
                      <MapPin className="w-4 h-4 text-sky-300 shrink-0" />
                      <div className="text-[11px]">
                        <p className="font-semibold">Sede Corporativa JJM</p>
                        <p className="text-slate-300">Tel: +52 55 4475 3194 · Atención 24/7</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <p className="text-xs font-bold text-[#0F172A]">Historial de Conversaciones Móviles</p>
                    <p className="text-[11px] text-slate-500">Seguimiento en tiempo real con IA</p>
                  </div>
                  {historyList.length === 0 ? (
                    <div className="p-5 rounded-xl bg-white border border-slate-200 text-center text-xs text-slate-500">
                      Envíe una consulta desde la pestaña Contacto o Buzón para visualizar su historial aquí.
                    </div>
                  ) : (
                    historyList.map((item) => (
                      <div key={item.id} className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span className="font-semibold text-[#0066CC]">{item.aiCategory}</span>
                          <span className="font-mono-tabular">{item.createdAt}</span>
                        </div>
                        <p className="text-xs font-medium text-[#0F172A]">{item.message}</p>
                        <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg">{item.autoReply}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Bottom Mobile Navigation (>= 44px touch targets) */}
            <div className="grid grid-cols-4 border-t border-slate-200 bg-white">
              {[
                { id: 'contacto', label: 'Contacto', icon: Smartphone },
                { id: 'mapa', label: 'Mapa', icon: MapPin },
                { id: 'buzon', label: 'Buzón', icon: MessageSquare },
                { id: 'historial', label: 'Historial', icon: History },
              ].map((nav) => {
                const Icon = nav.icon;
                const active = mobileScreen === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setMobileScreen(nav.id as typeof mobileScreen)}
                    className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                      active ? 'text-[#0066CC]' : 'text-slate-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {nav.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Non-Functional Guarantees + Live AI Auto-Learning Improvements */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <ShieldCheck className="w-5 h-5 text-[#0066CC]" />
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  Arquitectura de Requerimientos No Funcionales (Web, Android e iOS)
                </h2>
                <p className="text-xs text-slate-500">
                  Estándares operativos certificados para operación móvil continua
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MOBILE_NON_FUNCTIONAL.map((item) => (
                <div key={item.title} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                  <p className="text-xs font-bold text-[#0F172A]">{item.title}</p>
                  <p className="text-xs text-slate-600 mt-1">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Active Self-Learning Optimizations */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-[#0066CC]" />
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Mejoras Aplicadas en Vivo por la IA de Autoaprendizaje
                  </h2>
                  <p className="text-xs text-slate-500">
                    Actualización automática de funcionalidades y no funcionalidades en Web y Móvil
                  </p>
                </div>
              </div>
              <Globe className="w-4 h-4 text-slate-400" />
            </div>

            <div className="space-y-3">
              {optimizations.map((opt) => (
                <div key={opt.id} className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0066CC]">
                      {opt.target} · {opt.category}
                    </span>
                    <span className="font-mono-tabular font-semibold text-emerald-700 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" />
                      {opt.impactScore}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#0F172A]">{opt.criterion}</p>
                  <p className="text-xs text-slate-600">{opt.improvement}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
