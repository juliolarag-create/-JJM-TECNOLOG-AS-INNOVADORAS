import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Search,
  MapPin,
  Phone,
  Mail,
  Shield,
  Send,
  ThumbsUp,
  Share2,
  MessageSquare,
  CheckCircle2,
  Building2,
  Handshake,
  ChevronDown,
  ChevronUp,
  Lock,
  ExternalLink,
  Navigation,
  Glasses,
  Video,
  Smartphone,
  ShoppingCart,
} from 'lucide-react';
import {
  ALLIANCE_IMPACT_IMAGE_URL,
  DUALITY_CYBER_URL,
  DUALITY_GLOBAL_KNOWLEDGE_URL,
  DUALITY_HERO_URL,
  DUALITY_HUMAN_TECH_URL,
  ELEARNING_STUDIO_URL,
  JJM_MARK_URL,
  JULIO_LARA_AVATAR_URL,
  VR_SHOWROOM_IMAGE_URL,
  companyIdentity,
  corporateDivisions,
} from '../data/jjmCatalog';
import type { CartLineItem, ContactSubmission, PublicPost, PublicTab } from '../types';

interface PublicPortalProps {
  activeTab: PublicTab;
  onSelectTab: (tab: PublicTab) => void;
  onOpenJulioLara: (service?: { division: string; service: string; priceMxn: number }) => void;
  onOpenConference: () => void;
  onOpenMobileApp: () => void;
  onOpenCart: () => void;
  onAddCartItem: (item: Omit<CartLineItem, 'id'>) => void;
  cartCount: number;
}

const PUBLIC_SOCIAL_LINKS = [
  { name: 'Facebook', url: 'https://facebook.com', handle: '/JJMTecnologiasInnovadoras' },
  { name: 'LinkedIn', url: 'https://linkedin.com', handle: '/company/jjm-tecnologias' },
  { name: 'YouTube', url: 'https://youtube.com', handle: '@JJMTecnologias' },
  { name: 'Instagram', url: 'https://instagram.com', handle: '@jjm.tecnologias' },
  { name: 'TikTok', url: 'https://tiktok.com', handle: '@jjmtecnologias' },
  { name: 'X (Twitter)', url: 'https://x.com', handle: '@JJMInnovacion' },
  { name: 'WhatsApp Business', url: 'https://wa.me/525544753194', handle: '+52 55 4475 3194' },
];

export const PublicPortal: React.FC<PublicPortalProps> = ({
  activeTab,
  onSelectTab,
  onOpenJulioLara,
  onOpenConference,
  onOpenMobileApp,
  onOpenCart,
  onAddCartItem,
  cartCount,
}) => {
  const [identitySection, setIdentitySection] = useState<'mision' | 'principios' | 'calidad'>('mision');
  const [serviceSearch, setServiceSearch] = useState('');
  const [expandedDivId, setExpandedDivId] = useState<string>('div-1');
  const [publications, setPublications] = useState<PublicPost[]>([]);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const [contactMode, setContactMode] = useState<'contacto' | 'buzon'>('contacto');
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [submittingContact, setSubmittingContact] = useState(false);
  const [contactResult, setContactResult] = useState<ContactSubmission | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);
  const [lookupEmail, setLookupEmail] = useState('');
  const [conversations, setConversations] = useState<ContactSubmission[]>([]);
  const [loadingConv, setLoadingConv] = useState(false);
  const [mapFocus, setMapFocus] = useState<'cdmx' | 'edomex'>('cdmx');

  const [allianceOrg, setAllianceOrg] = useState('');
  const [allianceEmail, setAllianceEmail] = useState('');
  const [allianceMsg, setAllianceMsg] = useState('');
  const [allianceSent, setAllianceSent] = useState(false);

  useEffect(() => {
    fetch('/api/public/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: `/${activeTab}` }),
    }).catch(() => {});
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'publicaciones') {
      fetch('/api/public/publications')
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.publications)) setPublications(d.publications);
        })
        .catch(() => {});
    }
  }, [activeTab]);

  const handlePublicInteract = async (postId: string, action: 'like' | 'share' | 'comment') => {
    const text = commentDrafts[postId]?.trim();
    if (action === 'comment' && !text) return;

    const res = await fetch(`/api/public/publications/${postId}/interact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, text }),
    });
    const data = await res.json();
    if (res.ok && data.publication) {
      setPublications((prev) => prev.map((p) => (p.id === postId ? data.publication : p)));
      if (action === 'comment') {
        setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      }
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setSubmittingContact(true);
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: contactMode === 'buzon' ? 'queja' : 'contacto',
          name: formName,
          email: formEmail,
          phone: formPhone,
          organization: formOrg,
          message: formMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo enviar el mensaje.');
      setContactResult(data.submission);
      setLookupEmail(formEmail);
      setConversations((prev) => [data.submission, ...prev]);
      setFormMessage('');
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Error de envío.');
    } finally {
      setSubmittingContact(false);
    }
  };

  const handleLookupHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupEmail.trim()) return;
    setLoadingConv(true);
    try {
      const res = await fetch(`/api/public/conversations?email=${encodeURIComponent(lookupEmail.trim())}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.conversations)) {
        setConversations(data.conversations);
      }
    } finally {
      setLoadingConv(false);
    }
  };

  const handleAllianceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allianceOrg.trim() || !allianceEmail.trim() || !allianceMsg.trim()) return;
    const res = await fetch('/api/public/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'alianza',
        name: allianceOrg,
        email: allianceEmail,
        organization: allianceOrg,
        message: allianceMsg,
      }),
    });
    if (res.ok) {
      setAllianceSent(true);
      setAllianceOrg('');
      setAllianceEmail('');
      setAllianceMsg('');
    }
  };

  const filteredDivisions = corporateDivisions.filter((div) => {
    const q = serviceSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      div.title.toLowerCase().includes(q) ||
      div.shortDesc.toLowerCase().includes(q) ||
      div.subgroups.some(
        (sg) =>
          sg.title.toLowerCase().includes(q) ||
          sg.items.some((it) => it.toLowerCase().includes(q))
      )
    );
  });

  return (
    <div className="bg-white text-[#111827] pb-20">
      {/* Institutional Interactive Workspace Bar — Goldman Midnight Navy */}
      <div className="bg-[#00355F] text-white border-b border-[#1A4A73]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-[#A7C6ED]">
            <span className="font-semibold text-white">Ecosistema Interactivo JJM</span>
            <span aria-hidden="true">·</span>
            <span>Inteligencia Global y Decisiones en Tiempo Real</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold bg-white text-[#00355F] hover:bg-[#E6EEF6] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-[#00355F]" />
              Carrito y Cotizador ({cartCount})
            </button>
            <button
              type="button"
              onClick={() => onOpenJulioLara()}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold bg-[#7399C6]/25 border border-[#A7C6ED]/50 text-white hover:bg-[#7399C6]/40 transition-colors whitespace-nowrap shrink-0"
            >
              <Glasses className="w-3.5 h-3.5 text-[#A7C6ED]" />
              Sala IA y RV · Ing. Julio Lara
            </button>
            <button
              type="button"
              onClick={onOpenConference}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-[#1A4A73] bg-[#06243F] text-[#E2E8F0] hover:text-white hover:border-[#7399C6] transition-colors whitespace-nowrap shrink-0"
            >
              <Video className="w-3.5 h-3.5 text-[#A7C6ED]" />
              Videoconferencia 100K & E-Learning
            </button>
            <button
              type="button"
              onClick={onOpenMobileApp}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-[#1A4A73] bg-[#06243F] text-[#E2E8F0] hover:text-white hover:border-[#7399C6] transition-colors whitespace-nowrap shrink-0"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#A7C6ED]" />
              App Móvil Android / iOS
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: QUIENES SOMOS — GOLDMAN SACHS EDITORIAL ARCHITECTURE */}
      {activeTab === 'quienes-somos' && (
        <div className="space-y-16">
          {/* Full-Bleed Midnight Navy Hero with Duality Architectural Photography */}
          <section className="relative bg-[#00223E] text-white overflow-hidden border-b border-[#1A4A73]">
            <div className="absolute inset-0">
              <img
                src={DUALITY_HERO_URL}
                alt="Dualidad entre visión ejecutiva humana y precisión algorítmica"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-40"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#00223E] via-[#00355F]/85 to-[#00223E]/55" />
            </div>

            <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
                {/* Left 7 Cols: Editorial Broadsheet Lead */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-7 flex flex-col justify-between space-y-8"
                >
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center gap-3 text-xs tracking-wide text-[#A7C6ED]">
                      <span>Perspectiva Institucional</span>
                      <span aria-hidden="true">·</span>
                      <span>Empresa 100% Mexicana</span>
                      <span aria-hidden="true">·</span>
                      <span>Transformación Global</span>
                    </div>
                    <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] font-medium tracking-tight leading-[1.08] text-balance text-white">
                      Donde la Visión Humana y la Precisión Digital Definen el Futuro
                    </h1>
                    <p className="text-base sm:text-lg text-[#E2E8F0] leading-relaxed max-w-2xl">
                      {companyIdentity.overview}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenJulioLara()}
                      className="inline-flex items-center gap-3 px-6 py-3.5 text-sm font-semibold bg-white text-[#00355F] hover:bg-[#E6EEF6] transition-colors whitespace-nowrap shrink-0"
                    >
                      Consultar con Ing. Julio Lara en IA y RV
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTab('productos-servicios')}
                      className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold border border-[#7399C6] text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                    >
                      Explorar 14 Divisiones
                    </button>
                  </div>
                </motion.div>

                {/* Right 5 Cols: Transparent Brand Lockup (ZERO WHITE BOX) + Ing. Julio Lara Executive Brief */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-5 flex flex-col justify-between border border-[#7399C6]/40 bg-[#001B33]/85 backdrop-blur-md p-7 space-y-6"
                >
                  <div className="flex items-center gap-5 pb-6 border-b border-[#7399C6]/30">
                    <img
                      src={JJM_MARK_URL}
                      alt="Logotipo JJM Tecnologías Innovadoras sin fondo"
                      referrerPolicy="no-referrer"
                      className="h-24 w-auto object-contain bg-transparent shrink-0"
                    />
                    <div>
                      <p className="font-editorial text-xl font-semibold text-white leading-snug">
                        {companyIdentity.legalName}
                      </p>
                      <p className="text-xs text-[#A7C6ED] mt-1.5">
                        Innovación · Tecnología · Transformación Digital
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={JULIO_LARA_AVATAR_URL}
                        alt="Ing. Julio Lara"
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 object-cover border border-[#7399C6]/60 shrink-0"
                      />
                      <div>
                        <p className="text-[11px] font-medium text-[#A7C6ED]">
                          Dirección Digitalizada IA y Realidad Virtual
                        </p>
                        <p className="font-editorial text-lg font-semibold text-white">Ing. Julio Lara</p>
                        <p className="text-xs text-[#CBD5E1]">Diagnóstico ejecutivo por voz, texto y ROI</p>
                      </div>
                    </div>
                    <p className="font-editorial italic text-sm text-[#E2E8F0] leading-relaxed">
                      «La tecnología sin criterio estratégico es ruido; con propósito humano, se convierte en ventaja competitiva duradera.»
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenJulioLara()}
                    className="w-full py-3 px-4 text-xs font-semibold bg-[#7399C6]/25 border border-[#A7C6ED]/60 text-white hover:bg-[#7399C6] hover:text-[#00223E] transition-colors flex items-center justify-between"
                  >
                    <span>Ingresar a la Sala de Realidad Virtual</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              </div>
            </div>
          </section>

          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
            {/* Institutional Quantitative Strip — Hairline Divided */}
            <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#DCE2E8] divide-y lg:divide-y-0 lg:divide-x divide-[#DCE2E8]">
              <div className="py-7 lg:pr-8">
                <p className="font-editorial text-4xl font-semibold text-[#00355F] tabular-nums">14</p>
                <p className="text-xs text-[#4B5563] mt-2 leading-relaxed">
                  Divisiones Especializadas de Consultoría, Ingeniería y Licenciamiento Corporativo
                </p>
              </div>
              <div className="py-7 lg:px-8">
                <p className="font-editorial text-4xl font-semibold text-[#00355F] tabular-nums">100,000</p>
                <p className="text-xs text-[#4B5563] mt-2 leading-relaxed">
                  Asistentes Simultáneos en Videoconferencia con Emisión Automática de Constancias
                </p>
              </div>
              <div className="py-7 lg:px-8">
                <p className="font-editorial text-4xl font-semibold text-[#00355F] tabular-nums">CMMI 5</p>
                <p className="text-xs text-[#4B5563] mt-2 leading-relaxed">
                  Madurez de Capacidades y Certificación ISO 9000 · 14000 · 45000 · 27002
                </p>
              </div>
              <div className="py-7 lg:pl-8">
                <p className="font-editorial text-4xl font-semibold text-[#00355F] tabular-nums">24/7</p>
                <p className="text-xs text-[#4B5563] mt-2 leading-relaxed">
                  Traducción IA Multilingüe en Voz, Texto y Lenguaje de Señas en Tiempo Real
                </p>
              </div>
            </section>

            {/* Goldman Sachs Insights Grid — Duality Storytelling & Photography */}
            <section className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCE2E8] pb-4">
                <div>
                  <p className="text-xs font-medium text-[#00355F]">Perspectivas y Dualidad Tecnológica</p>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#111827] tracking-tight mt-1">
                    Equilibrio entre Rigor Técnico e Impacto Humano
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('productos-servicios')}
                  className="text-xs font-semibold text-[#00355F] hover:underline whitespace-nowrap shrink-0"
                >
                  Explorar las 14 divisiones →
                </button>
              </div>

              {/* Lead Asymmetric Duality Feature (Human Empathy + Algorithmic Engineering) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#DCE2E8] bg-[#F6F7F9]">
                <div className="lg:col-span-7 relative min-h-[320px] lg:min-h-[420px] overflow-hidden">
                  <img
                    src={DUALITY_HUMAN_TECH_URL}
                    alt="Dualidad entre inteligencia artificial y dirección humana"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between bg-white space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-xs text-[#4B5563]">
                      <span className="font-semibold text-[#00355F]">Informe Estratégico</span>
                      <span aria-hidden="true">·</span>
                      <span>Fábrica de Software e I+D</span>
                    </div>
                    <h3 className="font-editorial text-2xl sm:text-3xl font-medium text-[#111827] leading-snug">
                      La Dualidad del Progreso: Software de Alta Precisión al Servicio de las Personas
                    </h3>
                    <p className="text-sm text-[#4B5563] leading-relaxed">
                      Cada línea de código, automatización RPA y modelo predictivo diseñado en nuestras divisiones de Ingeniería a la Medida e I+D Global responde a una premisa doble: maximizar la rentabilidad operativa y elevar el bienestar humano bajo estándares NOM-035 y causas sociales prioritarias.
                    </p>
                  </div>
                  <div className="pt-4 border-t border-[#DCE2E8] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onOpenJulioLara({ division: 'ix. Soluciones Tecnológicas a la Medida', service: 'Arquitectura Full-Stack e Inteligencia Artificial', priceMxn: 75000 })}
                      className="inline-flex items-center gap-2 text-xs font-semibold text-[#00355F] hover:underline"
                    >
                      Evaluar proyecto con Ing. Julio Lara
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Secondary Dual-Image Institutional Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <article className="border border-[#DCE2E8] bg-white flex flex-col">
                  <div className="h-64 overflow-hidden border-b border-[#DCE2E8]">
                    <img
                      src={DUALITY_CYBER_URL}
                      alt="Dualidad entre agilidad digital y blindaje cibernético"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-7 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs text-[#4B5563]">
                        <span className="font-semibold text-[#00355F]">Ciberseguridad y Auditoría</span>
                        <span aria-hidden="true">·</span>
                        <span>Divisiones vi y vii</span>
                      </div>
                      <h3 className="font-editorial text-2xl font-medium text-[#111827] leading-snug">
                        Velocidad sin Vulnerabilidad: Blindaje SOC 24/7 y Pentesting Adversario
                      </h3>
                      <p className="text-sm text-[#4B5563] leading-relaxed">
                        Acelerar la nube exige la contraparte exacta: ejercicios Red/Blue/Purple Team, auditoría de infraestructura SCADA/OT y cumplimiento estricto ISO 27002, GDPR, HIPAA y PCI-DSS.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTab('productos-servicios')}
                      className="inline-flex items-center gap-2 text-xs font-semibold text-[#00355F] hover:underline self-start"
                    >
                      Consultar alcances de ciberseguridad
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>

                <article className="border border-[#DCE2E8] bg-white flex flex-col">
                  <div className="h-64 overflow-hidden border-b border-[#DCE2E8]">
                    <img
                      src={DUALITY_GLOBAL_KNOWLEDGE_URL}
                      alt="Dualidad entre talento local y aulas globales sin fronteras"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-7 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs text-[#4B5563]">
                        <span className="font-semibold text-[#00355F]">Auditorio Digital y Certificación</span>
                        <span aria-hidden="true">·</span>
                        <span>Hasta 100,000 Asistentes</span>
                      </div>
                      <h3 className="font-editorial text-2xl font-medium text-[#111827] leading-snug">
                        Talento Local, Conocimiento Sin Fronteras en Voz, Texto y Lenguaje de Señas
                      </h3>
                      <p className="text-sm text-[#4B5563] leading-relaxed">
                        Nuestra plataforma multisesión integra pizarrón digital colaborativo, calculadora científica guiada por voz e interpretación inclusiva en tiempo real para cualquier idioma y dispositivo móvil.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-5">
                      <button
                        type="button"
                        onClick={onOpenConference}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[#00355F] hover:underline"
                      >
                        Abrir Auditorio y E-Learning
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={onOpenMobileApp}
                        className="inline-flex items-center gap-2 text-xs font-medium text-[#4B5563] hover:text-[#00355F]"
                      >
                        Explorar App Móvil
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            </section>

            {/* Institutional Pull Quote — Goldman Annual Letter Styling */}
            <section className="py-10 border-y border-[#DCE2E8] text-center max-w-4xl mx-auto space-y-4">
              <p className="font-editorial italic text-2xl sm:text-3xl text-[#00355F] leading-relaxed text-balance">
                «Transformar organizaciones exige unir la solidez normativa de la ingeniería mundial con la sensibilidad humana de quien comprende cada realidad local.»
              </p>
              <p className="text-xs font-medium text-[#4B5563]">
                Carta Institucional · {companyIdentity.legalName}
              </p>
            </section>

            {/* Interactive Identity & Quality Governance */}
            <section className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCE2E8] pb-4">
                <div>
                  <p className="text-xs font-medium text-[#00355F]">Gobierno Corporativo</p>
                  <h2 className="font-editorial text-3xl font-medium text-[#111827] tracking-tight mt-1">
                    Identidad Institucional y Marco de Calidad
                  </h2>
                </div>
                <div className="flex items-center border border-[#DCE2E8] bg-[#F6F7F9] p-1 shrink-0">
                  {[
                    { id: 'mision', label: 'Misión y Visión' },
                    { id: 'principios', label: '10 Principios y Valores' },
                    { id: 'calidad', label: 'Políticas de Calidad' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setIdentitySection(tab.id as typeof identitySection)}
                      className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        identitySection === tab.id
                          ? 'bg-[#00355F] text-white'
                          : 'text-[#4B5563] hover:text-[#00355F]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {identitySection === 'mision' && (
                <div className="grid grid-cols-1 md:grid-cols-2 border border-[#DCE2E8]">
                  <div className="p-8 sm:p-10 bg-white space-y-4 border-b md:border-b-0 md:border-r border-[#DCE2E8]">
                    <p className="text-xs font-semibold text-[#00355F]">01 · Propósito Estratégico</p>
                    <h3 className="font-editorial text-2xl font-medium text-[#111827]">Misión</h3>
                    <p className="text-sm text-[#374151] leading-relaxed first-letter:text-5xl first-letter:font-editorial first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[#00355F]">
                      {companyIdentity.mission}
                    </p>
                  </div>
                  <div className="p-8 sm:p-10 bg-[#00355F] text-white space-y-4">
                    <p className="text-xs font-semibold text-[#A7C6ED]">02 · Horizonte Global</p>
                    <h3 className="font-editorial text-2xl font-medium text-white">Visión</h3>
                    <p className="text-sm text-[#E2E8F0] leading-relaxed first-letter:text-5xl first-letter:font-editorial first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[#A7C6ED]">
                      {companyIdentity.vision}
                    </p>
                  </div>
                </div>
              )}

              {identitySection === 'principios' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="border border-[#DCE2E8] bg-white p-7 space-y-4">
                    <h3 className="font-editorial text-xl font-medium text-[#00355F] border-b border-[#DCE2E8] pb-3">
                      Diez Principios Rectores
                    </h3>
                    <div className="divide-y divide-[#E5E7EB]">
                      {companyIdentity.principles.map((p, idx) => (
                        <div key={p.title} className="py-3 flex items-baseline gap-4">
                          <span className="text-xs font-mono-tabular font-semibold text-[#00355F] w-6 shrink-0">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <div>
                            <span className="text-sm font-semibold text-[#111827]">{p.title}: </span>
                            <span className="text-xs text-[#4B5563]">{p.desc}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="border border-[#DCE2E8] bg-[#F6F7F9] p-7 space-y-4">
                    <h3 className="font-editorial text-xl font-medium text-[#00355F] border-b border-[#DCE2E8] pb-3">
                      Diez Valores Corporativos
                    </h3>
                    <div className="divide-y divide-[#DCE2E8]">
                      {companyIdentity.values.map((v, idx) => (
                        <div key={v.title} className="py-3 flex items-baseline gap-4">
                          <span className="text-xs font-mono-tabular font-semibold text-[#00355F] w-6 shrink-0">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <div>
                            <span className="text-sm font-semibold text-[#111827]">{v.title}: </span>
                            <span className="text-xs text-[#4B5563]">{v.desc}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {identitySection === 'calidad' && (
                <div className="border border-[#DCE2E8] bg-white p-8 space-y-6">
                  <p className="text-sm text-[#4B5563] max-w-3xl leading-relaxed">
                    En {companyIdentity.legalName} implementamos un sistema de gestión de calidad basado en la mejora continua, la satisfacción del cliente y el cumplimiento estricto de los requisitos legales y normativos aplicables.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#DCE2E8]">
                    {companyIdentity.qualityPolicies.map((pol, idx) => (
                      <div
                        key={pol.title}
                        className="p-6 border-r border-b border-[#DCE2E8] bg-white space-y-2"
                      >
                        <p className="text-xs font-mono-tabular font-semibold text-[#00355F]">
                          0{idx + 1}. Pilar de Calidad
                        </p>
                        <h4 className="font-editorial text-lg font-medium text-[#111827]">{pol.title}</h4>
                        <p className="text-xs text-[#4B5563] leading-relaxed">{pol.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTOS Y SERVICIOS — INSTITUTIONAL CAPABILITIES */}
      {activeTab === 'productos-servicios' && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#DCE2E8] bg-[#00355F] text-white">
            <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#A7C6ED]">
                  Áreas de Práctica · 14 Divisiones Especializadas
                </p>
                <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight leading-tight">
                  Ingeniería, Certificación y Consultoría para Escalar Decisiones Globales
                </h1>
                <p className="text-sm text-[#E2E8F0] leading-relaxed max-w-2xl">
                  Filtre por norma, tecnología o especialidad e inicie su configuración de proyecto y facturación directa en la Sala Virtual con el Ing. Julio Lara.
                </p>
              </div>
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#A7C6ED] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                  placeholder="Buscar ISO, CMMI, SAP, hardware, NOM-035..."
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-[#7399C6]/50 bg-[#00223E] text-white placeholder:text-[#94A3B8] focus:outline-none focus:border-white"
                />
              </div>
            </div>
            <div className="lg:col-span-5 relative min-h-[240px]">
              <img
                src={VR_SHOWROOM_IMAGE_URL}
                alt="Arquitectura de Soluciones Tecnológicas JJM"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-transparent to-[#00355F]/65" />
            </div>
          </div>

          <div className="border-t border-[#DCE2E8] divide-y divide-[#DCE2E8]">
            {filteredDivisions.map((div) => {
              const isOpen = expandedDivId === div.id || serviceSearch.trim().length > 0;
              return (
                <div key={div.id} className="bg-white transition-colors hover:bg-[#F9FAFB]">
                  <div className="py-6 px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                        <span className="font-mono-tabular font-semibold text-[#00355F]">
                          División {div.roman}.
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{div.sectorFocus}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{div.deliveryWindow}</span>
                      </div>
                      <h2 className="font-editorial text-xl sm:text-2xl font-medium text-[#111827]">
                        {div.title}
                      </h2>
                      <p className="text-sm text-[#4B5563] max-w-3xl">{div.shortDesc}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="text-right mr-3">
                        <p className="text-[11px] text-[#4B5563]">Inversión base</p>
                        <p className="text-base font-bold font-mono-tabular text-[#00355F]">
                          ${div.startingPriceMxn.toLocaleString('es-MX')} MXN
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAddCartItem({
                            division: `${div.roman}. ${div.title}`,
                            service: div.subgroups[0].items[0],
                            unitPriceMxn: div.startingPriceMxn,
                            quantity: 1,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border border-[#00355F] text-[#00355F] hover:bg-[#F6F7F9] whitespace-nowrap shrink-0"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        + Al Carrito
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenJulioLara({
                            division: `${div.roman}. ${div.title}`,
                            service: div.subgroups[0].items[0],
                            priceMxn: div.startingPriceMxn,
                          })
                        }
                        className="px-4 py-2.5 text-xs font-semibold bg-[#00355F] text-white hover:bg-[#06243F] whitespace-nowrap shrink-0"
                      >
                        Contratar en IA / RV
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedDivId(isOpen ? '' : div.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border border-[#DCE2E8] bg-white text-[#111827] hover:border-[#00355F] whitespace-nowrap shrink-0"
                      >
                        {isOpen ? 'Ocultar detalle' : 'Ver alcances'}
                        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="px-4 sm:px-6 pb-8 pt-4 border-t border-[#E5E7EB] bg-[#F6F7F9] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {div.subgroups.map((sg) => (
                        <div key={sg.title} className="space-y-2.5">
                          <h3 className="text-xs font-bold text-[#00355F]">{sg.title}</h3>
                          <ul className="space-y-1.5 text-xs text-[#374151]">
                            {sg.items.map((it) => (
                              <li key={it} className="flex items-start gap-2">
                                <span className="text-[#00355F] font-bold">·</span>
                                <span>{it}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: ALIANZAS — DUALITY IMPACT & PARTNERSHIPS */}
      {activeTab === 'alianzas' && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12 pt-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#DCE2E8] bg-[#00355F] text-white">
            <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-between space-y-4">
              <p className="text-xs font-medium text-[#A7C6ED]">
                Red Global · Alianzas Estratégicas y Propósito Social
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight leading-tight">
                Poder Tecnológico y Compromiso Social en Una Sola Alianza
              </h1>
              <p className="text-sm text-[#E2E8F0] leading-relaxed">
                Unimos infraestructura de fabricantes globales, universidades y gobiernos con programas reales de inclusión para Personas con Discapacidad, Adultos Mayores y Niños en Etapa Terminal.
              </p>
            </div>
            <div className="lg:col-span-6 relative min-h-[260px]">
              <img
                src={ALLIANCE_IMPACT_IMAGE_URL}
                alt="Alianzas Estratégicas Globales JJM"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border border-[#DCE2E8] divide-y md:divide-y-0 md:divide-x divide-[#DCE2E8]">
            <div className="p-8 bg-white space-y-3">
              <Handshake className="w-6 h-6 text-[#00355F]" />
              <h2 className="font-editorial text-xl font-medium text-[#111827]">
                Alianzas Tecnológicas y Licenciamiento
              </h2>
              <p className="text-xs text-[#4B5563] leading-relaxed">
                Partnerships autorizados para distribución, arquitectura nube y soporte oficial de Microsoft, SAP, Adobe, AWS, Azure, Google Cloud, VMware, Kaspersky, UiPath y Autodesk.
              </p>
            </div>
            <div className="p-8 bg-white space-y-3">
              <Building2 className="w-6 h-6 text-[#00355F]" />
              <h2 className="font-editorial text-xl font-medium text-[#111827]">
                Universidades, Cámaras y Gobierno
              </h2>
              <p className="text-xs text-[#4B5563] leading-relaxed">
                Programas conjuntos de Incubadoras ITN, investigación aplicada (I+D), certificación ISO/CMMI/PMI, auditorías GRP y formación ejecutiva en aulas e-learning multi-idioma.
              </p>
            </div>
            <div className="p-8 bg-[#00355F] text-white space-y-3">
              <Shield className="w-6 h-6 text-[#A7C6ED]" />
              <h2 className="font-editorial text-xl font-medium">
                Fundaciones y Tecnología con Causa
              </h2>
              <p className="text-xs text-[#E2E8F0] leading-relaxed">
                Compromiso prioritario mediante productos y servicios con causa orientados a Personas con Discapacidad, Adultos Mayores y Niños en Etapa Terminal.
              </p>
            </div>
          </div>

          <div className="border border-[#DCE2E8] bg-[#F6F7F9] p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold text-[#00355F]">Mesa de Alianzas</p>
              <h3 className="font-editorial text-2xl font-medium text-[#111827]">
                Proponga una Alianza Institucional
              </h3>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Si representa a una empresa, universidad, cámara de comercio o fundación social, registre su iniciativa para evaluarla con nuestra dirección general.
              </p>
            </div>
            <form onSubmit={handleAllianceSubmit} className="lg:col-span-7 space-y-3 bg-white p-6 border border-[#DCE2E8]">
              {allianceSent && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Propuesta de alianza recibida y canalizada a Dirección Estratégica JJM.
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={allianceOrg}
                  onChange={(e) => setAllianceOrg(e.target.value)}
                  placeholder="Nombre de institución o empresa"
                  className="px-3.5 py-2.5 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                />
                <input
                  type="email"
                  required
                  value={allianceEmail}
                  onChange={(e) => setAllianceEmail(e.target.value)}
                  placeholder="Correo de contacto institucional"
                  className="px-3.5 py-2.5 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                />
              </div>
              <textarea
                rows={3}
                required
                value={allianceMsg}
                onChange={(e) => setAllianceMsg(e.target.value)}
                placeholder="Describa el alcance de la alianza, convenio académico o programa con causa..."
                className="w-full px-3.5 py-2.5 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold bg-[#00355F] text-white hover:bg-[#06243F]"
              >
                Enviar Propuesta de Alianza
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 4: PUBLICACIONES — GOLDMAN INSIGHTS BROADSHEET (PUBLIC VIEW ONLY) */}
      {activeTab === 'publicaciones' && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE2E8] pb-6">
            <div>
              <p className="text-xs font-medium text-[#00355F]">
                Briefings · Comunicados y Tecnología con Causa
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#111827] tracking-tight mt-1">
                Publicaciones Oficiales e Insights JJM
              </h1>
              <p className="text-sm text-[#4B5563] mt-1">
                Investigación ejecutiva, convocatorias de innovación y comunicados institucionales para nuestra comunidad global.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#4B5563]">
              {PUBLIC_SOCIAL_LINKS.slice(0, 4).map((s) => (
                <a
                  key={s.name}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#00355F] font-medium"
                >
                  {s.name}
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {publications.map((post, idx) => (
              <article
                key={post.id}
                className={`border border-[#DCE2E8] bg-white flex flex-col justify-between ${
                  idx === 0 ? 'lg:col-span-2 grid grid-cols-1 lg:grid-cols-12' : 'p-7 space-y-5'
                }`}
              >
                {idx === 0 && (
                  <div className="lg:col-span-5 min-h-[260px] border-b lg:border-b-0 lg:border-r border-[#DCE2E8] overflow-hidden">
                    <img
                      src={ELEARNING_STUDIO_URL}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className={idx === 0 ? 'lg:col-span-7 p-7 sm:p-8 flex flex-col justify-between space-y-5' : 'space-y-5'}>
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                      <span className="font-semibold text-[#00355F]">{post.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.causeTag}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{post.publishedAt}</span>
                    </div>
                    <h2
                      className={`font-editorial ${
                        idx === 0 ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                      } font-medium text-[#111827] leading-snug`}
                    >
                      {post.title}
                    </h2>
                    <p className="text-sm font-medium text-[#374151]">{post.summary}</p>
                    <p className="text-sm text-[#4B5563] leading-relaxed">{post.content}</p>
                    <div className="flex flex-wrap gap-2 text-xs font-medium text-[#00355F]">
                      {post.hashtags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E5E7EB] space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#4B5563]">
                      <span>{post.author}</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handlePublicInteract(post.id, 'like')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#DCE2E8] hover:border-[#00355F] hover:text-[#00355F] font-mono-tabular"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          {post.publicLikes}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handlePublicInteract(post.id, 'share')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#DCE2E8] hover:border-[#00355F] hover:text-[#00355F] font-mono-tabular"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          {post.publicShares}
                        </button>
                      </div>
                    </div>

                    {post.publicComments.length > 0 && (
                      <div className="space-y-2">
                        {post.publicComments.slice(0, 2).map((c) => (
                          <div key={c.id} className="p-3 bg-[#F6F7F9] border border-[#E5E7EB] text-xs">
                            <span className="font-semibold text-[#111827]">{c.author}: </span>
                            <span className="text-[#4B5563]">{c.text}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        placeholder="Escriba una opinión o comentario público..."
                        className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                      />
                      <button
                        type="button"
                        onClick={() => void handlePublicInteract(post.id, 'comment')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#00355F] text-white hover:bg-[#06243F]"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Comentar
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: CONTÁCTANOS */}
      {activeTab === 'contactanos' && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE2E8] pb-6">
            <div>
              <p className="text-xs font-medium text-[#00355F]">
                Atención Ejecutiva Encriptada · Seguimiento con Inteligencia Artificial
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#111827] tracking-tight mt-1">
                Contáctanos, Ubicación en Tiempo Real y Buzón de Quejas
              </h1>
            </div>
            <div className="flex items-center border border-[#DCE2E8] bg-[#F6F7F9] p-1 shrink-0">
              <button
                type="button"
                onClick={() => setContactMode('contacto')}
                className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  contactMode === 'contacto' ? 'bg-[#00355F] text-white' : 'text-[#4B5563]'
                }`}
              >
                Formulario de Contacto
              </button>
              <button
                type="button"
                onClick={() => setContactMode('buzon')}
                className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  contactMode === 'buzon' ? 'bg-[#00355F] text-white' : 'text-[#4B5563]'
                }`}
              >
                Buzón de Quejas y Sugerencias
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 border border-[#DCE2E8] bg-white p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-[#DCE2E8] pb-4">
                <div>
                  <h2 className="font-editorial text-xl font-medium text-[#111827]">
                    {contactMode === 'buzon'
                      ? 'Buzón de Quejas y Sugerencias'
                      : 'Formulario de Contacto Corporativo'}
                  </h2>
                  <p className="text-xs text-[#4B5563] mt-0.5">
                    Confirmación inmediata, categorización IA y respuesta automática personalizada
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <Lock className="w-3.5 h-3.5" />
                  Cifrado Activo
                </span>
              </div>

              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">Nombre completo</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Nombre y apellidos"
                      className="w-full px-3 py-2.5 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">Correo electrónico</label>
                    <input
                      type="email"
                      required
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="correo@empresa.com"
                      className="w-full px-3 py-2.5 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">Número de teléfono</label>
                    <input
                      type="tel"
                      required
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="+52 55 0000 0000"
                      className="w-full px-3 py-2.5 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">Organización (Opcional)</label>
                    <input
                      type="text"
                      value={formOrg}
                      onChange={(e) => setFormOrg(e.target.value)}
                      placeholder="Empresa o Institución"
                      className="w-full px-3 py-2.5 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    {contactMode === 'buzon' ? 'Detalle de su queja o sugerencia' : 'Mensaje o requerimiento'}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder="Describa su solicitud para que nuestra IA la canalice en tiempo real..."
                    className="w-full px-3 py-2.5 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                  />
                </div>

                {contactError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {contactError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingContact}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold bg-[#00355F] text-white hover:bg-[#06243F] disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingContact ? 'Analizando y enviando...' : 'Enviar Mensaje Seguro'}
                </button>
              </form>

              {contactResult && (
                <div className="p-4 border border-emerald-200 bg-emerald-50 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Confirmación de Envío · Ticket {contactResult.id}
                    </span>
                    <span className="font-mono-tabular">{contactResult.aiPriority}</span>
                  </div>
                  <p className="text-xs text-emerald-900">
                    Área asignada por IA: <strong>{contactResult.aiCategory}</strong>
                  </p>
                  <div className="p-3 bg-white border border-emerald-100 text-xs text-[#374151]">
                    <p className="font-semibold text-[#00355F] mb-1">Respuesta Automática Personalizada:</p>
                    <p>{contactResult.autoReply}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="border border-[#DCE2E8] bg-white overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#DCE2E8] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#00355F]" />
                    <h2 className="text-sm font-bold text-[#111827]">Ubicación en Tiempo Real</h2>
                  </div>
                  <div className="flex items-center border border-[#DCE2E8] bg-[#F6F7F9] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setMapFocus('cdmx')}
                      className={`px-2.5 py-1 ${mapFocus === 'cdmx' ? 'bg-[#00355F] text-white font-semibold' : 'text-[#4B5563]'}`}
                    >
                      Sede CDMX
                    </button>
                    <button
                      type="button"
                      onClick={() => setMapFocus('edomex')}
                      className={`px-2.5 py-1 ${mapFocus === 'edomex' ? 'bg-[#00355F] text-white font-semibold' : 'text-[#4B5563]'}`}
                    >
                      Centro EdoMex
                    </button>
                  </div>
                </div>

                <div className="relative h-64 bg-[#00223E] text-white p-5 flex flex-col justify-between">
                  <svg viewBox="0 0 600 240" className="absolute inset-0 w-full h-full opacity-45">
                    <defs>
                      <pattern id="grid2" width="30" height="30" patternUnits="userSpaceOnUse">
                        <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1A4A73" strokeWidth="1" />
                      </pattern>
                    </defs>
                    <rect width="600" height="240" fill="url(#grid2)" />
                    <path d="M40 180 Q 180 80 300 120 T 560 70" fill="none" stroke="#A7C6ED" strokeWidth="2" strokeDasharray="5 4" />
                    <circle cx={mapFocus === 'cdmx' ? 300 : 210} cy={mapFocus === 'cdmx' ? 120 : 95} r="32" fill="#7399C6" fillOpacity="0.25" stroke="#A7C6ED" />
                    <circle cx={mapFocus === 'cdmx' ? 300 : 210} cy={mapFocus === 'cdmx' ? 120 : 95} r="6" fill="#FFFFFF" />
                  </svg>
                  <div className="relative z-10 flex justify-between items-start text-xs font-mono-tabular text-[#A7C6ED]">
                    <span>
                      {mapFocus === 'cdmx' ? '19.4326° N, 99.1332° W · Ciudad de México' : '19.4969° N, 99.2391° W · Estado de México'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Navigation className="w-3.5 h-3.5" />
                      GPS Activo
                    </span>
                  </div>
                  <div className="relative z-10 bg-[#001B33]/90 backdrop-blur p-4 border border-[#7399C6]/40 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs space-y-0.5">
                      <p className="font-bold text-white">{companyIdentity.legalName}</p>
                      <p className="text-[#E2E8F0] flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#A7C6ED]" />
                        +52 55 4475 3194
                      </p>
                      <p className="text-[#E2E8F0] flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#A7C6ED]" />
                        contacto@jjmtecnologias.com.mx
                      </p>
                    </div>
                    <a
                      href={
                        mapFocus === 'cdmx'
                          ? 'https://maps.google.com/?q=19.4326,-99.1332'
                          : 'https://maps.google.com/?q=19.4969,-99.2391'
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 text-xs font-semibold bg-white text-[#00355F] hover:bg-[#E6EEF6]"
                    >
                      Abrir Ruta GPS
                    </a>
                  </div>
                </div>
              </div>

              <div className="border border-[#DCE2E8] bg-white p-6 space-y-3">
                <h3 className="text-sm font-bold text-[#111827]">Enlaces Directos a Redes Sociales</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  {PUBLIC_SOCIAL_LINKS.map((s) => (
                    <a
                      key={s.name}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2.5 border border-[#DCE2E8] hover:border-[#00355F] transition-colors block"
                    >
                      <p className="font-semibold text-[#111827]">{s.name}</p>
                      <p className="text-[11px] text-[#4B5563] truncate">{s.handle}</p>
                    </a>
                  ))}
                </div>
              </div>

              <div className="border border-[#DCE2E8] bg-white p-6 space-y-3">
                <h3 className="text-sm font-bold text-[#111827]">Historial de Conversaciones</h3>
                <form onSubmit={handleLookupHistory} className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={lookupEmail}
                    onChange={(e) => setLookupEmail(e.target.value)}
                    placeholder="Ingrese su correo para consultar seguimiento..."
                    className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                  />
                  <button
                    type="submit"
                    disabled={loadingConv}
                    className="px-4 py-2 text-xs font-semibold bg-[#00355F] text-white whitespace-nowrap shrink-0"
                  >
                    {loadingConv ? 'Buscando...' : 'Consultar Historial'}
                  </button>
                </form>
                {conversations.length > 0 && (
                  <div className="space-y-2 pt-2 max-h-56 overflow-y-auto">
                    {conversations.map((c) => (
                      <div key={c.id} className="p-3 border border-[#DCE2E8] bg-[#F6F7F9] text-xs space-y-1">
                        <div className="flex justify-between text-[#4B5563]">
                          <span className="font-semibold text-[#00355F]">{c.id} · {c.aiCategory}</span>
                          <span className="font-mono-tabular">{c.createdAt}</span>
                        </div>
                        <p className="text-[#111827]">{c.message}</p>
                        <p className="text-[#4B5563] italic">IA: {c.autoReply}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
