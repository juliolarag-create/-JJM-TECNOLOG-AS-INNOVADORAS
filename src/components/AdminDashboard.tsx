import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  Send,
  Globe,
  BarChart3,
  Cpu,
  Lock,
  Sparkles,
  LogOut,
  MapPin,
  Inbox,
  CheckCircle2,
  AlertTriangle,
  Activity,
  ToggleLeft,
  ToggleRight,
  Users,
  Briefcase,
  Building2,
  Shield,
  Package,
  Video,
  GraduationCap,
  FileCheck2,
  Layers,
  AudioWaveform,
} from 'lucide-react';
import { AdminAuthGate } from './AdminAuthGate';
import {
  AdminAlliancesPanel,
  AdminConsultantsPanel,
  AdminInternalStaffPanel,
  AdminManagedServicesPanel,
  AdminRolesPanel,
  ScopedUserExclusiveProfileView,
} from './AdminGovernancePanels';
import {
  AdminExpedientesPanel,
  AdminPmbok8RiskPanel,
} from './AdminComplianceAndPmbokPanel';
import { AdminJ2MVoiceStudio } from './AdminJ2MVoiceStudio';
import type { DirectSessionLink } from './ConferenceAndElearning';
import {
  JJM_MARK_URL,
  JJM_SOCIAL_REFERENCE_URL,
  analyticalToolsConnectors,
  comparisonPeriods,
  strategic16MetricsSummary,
} from '../data/jjmCatalog';
import type {
  AdminRoleProfile,
  AlliancePartnerCompany,
  CertificateRecord,
  ContactSubmission,
  ExternalConsultant,
  InternalStaffMember,
  ManagedServiceRecord,
  Pmbok8RiskItem,
  PublicPost,
  SelfOptimizationRule,
  ServiceOrder,
  SocialCategoryGroup,
  TraceabilityEvent,
  WebAnalyticsState,
} from '../types';

interface AdminDashboardProps {
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  onExitAdmin: () => void;
  onLaunchDirectSession?: (link: DirectSessionLink) => void;
}

type AdminSection =
  | 'consultores-externos'
  | 'roles-perfiles'
  | 'personal-interno'
  | 'alianzas-empresas'
  | 'expedientes-cumplimiento'
  | 'matriz-riesgos-pmbok8'
  | 'productos-servicios-admin'
  | 'ecosistema-33'
  | 'trazabilidad-geo'
  | 'metricas-una-hoja'
  | 'reportes-web-buzon'
  | 'autoaprendizaje-ia'
  | 'agente-j2m-voz';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminToken,
  onSetAdminToken,
  onExitAdmin,
  onLaunchDirectSession,
}) => {
  // Dashboard data & role scoping
  const [sessionRole, setSessionRole] = useState<'admin' | 'consultant' | 'internal'>('admin');
  const [myConsultantProfile, setMyConsultantProfile] = useState<ExternalConsultant | null>(null);
  const [myInternalProfile, setMyInternalProfile] = useState<InternalStaffMember | null>(null);

  const [activeSection, setActiveSection] = useState<AdminSection>('consultores-externos');
  const [socialCategories, setSocialCategories] = useState<SocialCategoryGroup[]>([]);
  const [traceability, setTraceability] = useState<TraceabilityEvent[]>([]);
  const [webAnalytics, setWebAnalytics] = useState<WebAnalyticsState | null>(null);
  const [contacts, setContacts] = useState<ContactSubmission[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [optimizationRules, setOptimizationRules] = useState<SelfOptimizationRule[]>([]);
  const [publicPosts, setPublicPosts] = useState<PublicPost[]>([]);
  const [roles, setRoles] = useState<AdminRoleProfile[]>([]);
  const [externalConsultants, setExternalConsultants] = useState<ExternalConsultant[]>([]);
  const [internalStaff, setInternalStaff] = useState<InternalStaffMember[]>([]);
  const [allianceCompanies, setAllianceCompanies] = useState<AlliancePartnerCompany[]>([]);
  const [managedServices, setManagedServices] = useState<ManagedServiceRecord[]>([]);
  const [pmbok8Risks, setPmbok8Risks] = useState<Pmbok8RiskItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Period comparison & interactive controls
  const [periodKey, setPeriodKey] = useState<string>('mensual');
  const [selectedGeoIdx, setSelectedGeoIdx] = useState(0);
  const [showRefBlueprint, setShowRefBlueprint] = useState(false);

  // Publisher (Block Privado -> Publico)
  const [pubTitle, setPubTitle] = useState('');
  const [pubSummary, setPubSummary] = useState('');
  const [pubContent, setPubContent] = useState('');
  const [pubCategory, setPubCategory] = useState('Transformación Digital');
  const [pubHashtags, setPubHashtags] = useState('#JJMInnovacion #TecnologiaConCausa');
  const [publishing, setPublishing] = useState(false);
  const [pubFeedback, setPubFeedback] = useState<string | null>(null);

  // Gemini AI Executive Insights & Self-Learning
  const [aiInsights, setAiInsights] = useState<{
    executiveSummary: string;
    insights: { title: string; area: string; recommendation: string; projectedImpact: string }[];
  } | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [optFocus, setOptFocus] = useState<'Web' | 'Android' | 'iOS' | 'Multiplataforma'>('Multiplataforma');
  const [optTelemetry, setOptTelemetry] = useState('');
  const [runningOpt, setRunningOpt] = useState(false);

  const fetchDashboard = useCallback(async (token: string) => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSetAdminToken(null);
        return;
      }
      const d = await res.json();
      setSessionRole(d.sessionRole || 'admin');
      setMyConsultantProfile(d.myConsultantProfile || null);
      setMyInternalProfile(d.myInternalProfile || null);
      setSocialCategories(d.socialCategories || []);
      setTraceability(d.traceability || []);
      setWebAnalytics(d.webAnalytics || null);
      setContacts(d.contacts || []);
      setOrders(d.orders || []);
      setCertificates(d.certificates || []);
      setOptimizationRules(d.optimizationRules || []);
      setPublicPosts(d.publicPosts || []);
      setRoles(d.roles || []);
      setExternalConsultants(d.externalConsultants || []);
      setInternalStaff(d.internalStaff || []);
      setAllianceCompanies(d.allianceCompanies || []);
      setManagedServices(d.managedServices || []);
      setPmbok8Risks(d.pmbok8Risks || []);
    } finally {
      setLoadingData(false);
    }
  }, [onSetAdminToken]);

  useEffect(() => {
    if (adminToken) {
      void fetchDashboard(adminToken);
    }
  }, [adminToken, fetchDashboard]);

  // Real-time WebSocket listener for Admin telemetry
  useEffect(() => {
    if (!adminToken) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'join', room: 'admin-telemetry', userName: 'Admin', adminToken }));
    };
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (
          msg.type === 'social:impact' ||
          msg.type === 'contact:new' ||
          msg.type === 'order:new' ||
          msg.type === 'alliance:updated'
        ) {
          void fetchDashboard(adminToken);
        }
      } catch {
        // ignore
      }
    };
    return () => ws.close();
  }, [adminToken, fetchDashboard]);

  const handlePublishToEcosystem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !pubTitle.trim() || !pubContent.trim()) return;
    setPublishing(true);
    setPubFeedback(null);
    try {
      const res = await fetch('/api/admin/publications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: pubTitle,
          summary: pubSummary,
          content: pubContent,
          category: pubCategory,
          hashtags: pubHashtags.split(/\s+/).filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al publicar.');
      setPubTitle('');
      setPubSummary('');
      setPubContent('');
      setPubFeedback(
        `Publicación ${data.publication.id} visible al público y propagada en tiempo real a las 33 redes sociales.`
      );
      await fetchDashboard(adminToken);
    } finally {
      setPublishing(false);
    }
  };

  const handleSyncNetworks = async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/social/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const d = await res.json();
      setSocialCategories(d.socialCategories);
      setTraceability(d.traceability);
    }
  };

  const handleGenerateInsights = async () => {
    if (!adminToken) return;
    setLoadingInsights(true);
    try {
      const res = await fetch('/api/admin/ai/insights', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const d = await res.json();
      if (res.ok) setAiInsights(d);
    } finally {
      setLoadingInsights(false);
    }
  };

  const handleRunSelfOptimization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setRunningOpt(true);
    try {
      const res = await fetch('/api/admin/ai/self-optimize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ platformFocus: optFocus, observedMetric: optTelemetry }),
      });
      const d = await res.json();
      if (res.ok && Array.isArray(d.rules)) {
        setOptimizationRules(d.rules);
        setOptTelemetry('');
      }
    } finally {
      setRunningOpt(false);
    }
  };

  const toggleOptimizationRule = async (id: string, applied: boolean) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/optimizations/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ applied }),
    });
    if (res.ok) {
      const d = await res.json();
      setOptimizationRules(d.rules);
    }
  };

  // --- Enhanced Multi-Factor & Recovery Auth Gate ---
  if (!adminToken) {
    return <AdminAuthGate onAuthenticated={(tok) => onSetAdminToken(tok)} onExitAdmin={onExitAdmin} />;
  }

  // --- Scoped Exclusive Profile Gate (Consultant or Internal Staff sees ONLY their profile) ---
  if (sessionRole === 'consultant' || sessionRole === 'internal') {
    return (
      <ScopedUserExclusiveProfileView
        consultant={myConsultantProfile}
        internalStaff={myInternalProfile}
        onLaunchDirectSession={onLaunchDirectSession}
        onLogout={() => {
          onSetAdminToken(null);
          onExitAdmin();
        }}
      />
    );
  }

  const latestTrace = traceability[0];
  const periodInfo = comparisonPeriods[periodKey] || comparisonPeriods.mensual;
  const activeGeoPoint = latestTrace?.geoBreakdown?.[selectedGeoIdx] || latestTrace?.geoBreakdown?.[0];

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 pb-16">
      {/* Admin Executive Top Bar */}
      <div className="border-b border-slate-800 bg-[#0B162C]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={JJM_MARK_URL}
              alt="JJM Admin"
              referrerPolicy="no-referrer"
              className="h-11 w-auto object-contain bg-transparent"
            />
            <div>
              <div className="flex items-center gap-2 text-xs text-sky-300 font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>Consola Confidencial Exclusiva de Dirección · JJM Ecosistema Social 360°</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                Centro de Comando Ejecutivo, 33 Redes Sociales y Autoaprendizaje IA
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Periodo comparativo"
              value={periodKey}
              onChange={(e) => setPeriodKey(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-700 bg-[#07101F] text-slate-200"
            >
              {Object.entries(comparisonPeriods).map(([k, v]) => (
                <option key={k} value={k}>
                  Periodo: {v.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleSyncNetworks()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0066CC] text-white hover:bg-[#0052A3] whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              Sincronizar 33 Redes
            </button>
            <button
              type="button"
              onClick={() => {
                onSetAdminToken(null);
                onExitAdmin();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:text-white whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Cerrar Sesión
            </button>
          </div>
        </div>
      </div>

      {/* Main Executive Left-Sidebar + Distributed Right Workspace */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex flex-col lg:flex-row gap-6 items-start">
        {/* LEFT SIDEBAR MENU */}
        <aside className="w-full lg:w-72 shrink-0 border border-slate-800 bg-[#0B162C] p-4 space-y-5 lg:sticky lg:top-24">
          <div className="space-y-1.5">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-widest text-[#A7C6ED]">
              Gobernanza, Roles y Talento
            </p>
            {[
              { id: 'consultores-externos', label: 'Consultores Externos y Contratos', icon: Users },
              { id: 'roles-perfiles', label: 'Perfiles y Roles de Acceso', icon: Shield },
              { id: 'personal-interno', label: 'Personal Interno y Proyectos', icon: Briefcase },
              { id: 'alianzas-empresas', label: 'Alianzas, Logros y Expedientes', icon: Building2 },
              { id: 'expedientes-cumplimiento', label: 'Expedientes 360° y Validación', icon: FileCheck2 },
              { id: 'matriz-riesgos-pmbok8', label: 'Matriz de Riesgos PMBOK v8', icon: Layers },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id as AdminSection)}
                  className={`w-full px-3 py-2.5 text-left text-xs font-semibold flex items-center gap-2.5 border transition-colors ${
                    active
                      ? 'bg-[#00355F] text-white border-[#7399C6]'
                      : 'bg-transparent text-slate-300 border-transparent hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#A7C6ED]' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-1.5">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-widest text-[#A7C6ED]">
              Catálogo, Publicaciones y 33 Redes
            </p>
            {[
              { id: 'productos-servicios-admin', label: 'Productos y Servicios (14 Div.)', icon: Package },
              { id: 'ecosistema-33', label: 'Publicaciones y 33 Redes', icon: Globe },
              { id: 'trazabilidad-geo', label: 'Trazabilidad y Georreferencia', icon: MapPin },
              { id: 'metricas-una-hoja', label: '16 Métricas, KPIs y Herram.', icon: BarChart3 },
              { id: 'reportes-web-buzon', label: 'Analítica Web, Buzón y Órdenes', icon: Inbox },
              { id: 'autoaprendizaje-ia', label: 'IA Autoaprendizaje Web / Móvil', icon: Cpu },
              { id: 'agente-j2m-voz', label: 'Agente J2M · Voz y Autorrazonamiento', icon: AudioWaveform },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id as AdminSection)}
                  className={`w-full px-3 py-2.5 text-left text-xs font-semibold flex items-center gap-2.5 border transition-colors ${
                    active
                      ? 'bg-[#00355F] text-white border-[#7399C6]'
                      : 'bg-transparent text-slate-300 border-transparent hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#A7C6ED]' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {onLaunchDirectSession && (
            <div className="border-t border-slate-800 pt-4 space-y-2">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                Comunicación Directa en Sala
              </p>
              <button
                type="button"
                onClick={() =>
                  onLaunchDirectSession({
                    mode: 'conferencia',
                    recipientName: 'Mesa Directiva / Consultores / Alianzas',
                    recipientRole: 'Sala Ejecutiva JJM',
                    topic: 'Coordinación Operativa y Seguimiento de Proyectos',
                  })
                }
                className="w-full px-3 py-2 bg-[#081122] border border-slate-700 hover:border-[#7399C6] text-xs font-semibold text-white flex items-center gap-2"
              >
                <Video className="w-4 h-4 text-[#A7C6ED]" />
                Abrir Videoconferencia
              </button>
              <button
                type="button"
                onClick={() =>
                  onLaunchDirectSession({
                    mode: 'elearning',
                    recipientName: 'Aula E-Learning Corporativa',
                    recipientRole: 'Capacitación y Pizarra Interactiva',
                    topic: 'Certificaciones y Talleres en Tiempo Real',
                  })
                }
                className="w-full px-3 py-2 bg-[#081122] border border-slate-700 hover:border-emerald-500 text-xs font-semibold text-white flex items-center gap-2"
              >
                <GraduationCap className="w-4 h-4 text-emerald-400" />
                Abrir Aula E-Learning
              </button>
            </div>
          )}
        </aside>

        {/* RIGHT DISTRIBUTED WORKSPACE */}
        <div className="flex-1 min-w-0 space-y-6">
          {activeSection === 'roles-perfiles' && (
            <AdminRolesPanel
              adminToken={adminToken}
              roles={roles}
              onRefresh={() => fetchDashboard(adminToken)}
            />
          )}

          {activeSection === 'consultores-externos' && (
            <AdminConsultantsPanel
              adminToken={adminToken}
              roles={roles}
              externalConsultants={externalConsultants}
              internalStaff={internalStaff}
              allianceCompanies={allianceCompanies}
              managedServices={managedServices}
              onRefreshDashboard={() => fetchDashboard(adminToken)}
              onLaunchDirectSession={onLaunchDirectSession}
            />
          )}

          {activeSection === 'personal-interno' && (
            <AdminInternalStaffPanel
              adminToken={adminToken}
              roles={roles}
              externalConsultants={externalConsultants}
              internalStaff={internalStaff}
              allianceCompanies={allianceCompanies}
              managedServices={managedServices}
              onRefreshDashboard={() => fetchDashboard(adminToken)}
              onLaunchDirectSession={onLaunchDirectSession}
            />
          )}

          {activeSection === 'alianzas-empresas' && (
            <AdminAlliancesPanel
              adminToken={adminToken}
              roles={roles}
              externalConsultants={externalConsultants}
              internalStaff={internalStaff}
              allianceCompanies={allianceCompanies}
              managedServices={managedServices}
              onRefreshDashboard={() => fetchDashboard(adminToken)}
              onLaunchDirectSession={onLaunchDirectSession}
            />
          )}

          {activeSection === 'expedientes-cumplimiento' && (
            <AdminExpedientesPanel
              adminToken={adminToken}
              externalConsultants={externalConsultants}
              internalStaff={internalStaff}
              allianceCompanies={allianceCompanies}
              pmbok8Risks={pmbok8Risks}
              onRefreshDashboard={() => fetchDashboard(adminToken)}
              onLaunchDirectSession={onLaunchDirectSession}
            />
          )}

          {activeSection === 'matriz-riesgos-pmbok8' && (
            <AdminPmbok8RiskPanel
              adminToken={adminToken}
              pmbok8Risks={pmbok8Risks}
              externalConsultants={externalConsultants}
              internalStaff={internalStaff}
              allianceCompanies={allianceCompanies}
              onRefreshDashboard={() => fetchDashboard(adminToken)}
            />
          )}

          {activeSection === 'productos-servicios-admin' && (
            <AdminManagedServicesPanel
              adminToken={adminToken}
              managedServices={managedServices}
              onRefresh={() => fetchDashboard(adminToken)}
            />
          )}

          {activeSection === 'agente-j2m-voz' && (
            <AdminJ2MVoiceStudio adminToken={adminToken} />
          )}

        {/* SECTION 1: 33 REDES SOCIALES (EXACT 8-CATEGORY DESIGN) + PRIVATE PUBLISHER */}
        {activeSection === 'ecosistema-33' && (
          <div className="space-y-6">
            {/* Publicador Privado -> Publico */}
            <div className="rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-white">
                    Publicador Corporativo Multired (Block Privado → Vista Pública Limpia)
                  </h2>
                  <p className="text-xs text-slate-400">
                    El público verá únicamente el artículo en «Publicaciones»; internamente el impacto y trazabilidad se reflejarán en tiempo real en las 33 redes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRefBlueprint((v) => !v)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-sky-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {showRefBlueprint ? 'Ocultar Lámina Modelo' : 'Ver Lámina Modelo 33 Redes'}
                </button>
              </div>

              {showRefBlueprint && (
                <div className="rounded-xl overflow-hidden border border-slate-700 bg-white p-2">
                  <img
                    src={JJM_SOCIAL_REFERENCE_URL}
                    alt="Modelo Referencia 33 Redes Sociales JJM"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto rounded-lg"
                  />
                </div>
              )}

              <form onSubmit={handlePublishToEcosystem} className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <input
                  type="text"
                  required
                  value={pubTitle}
                  onChange={(e) => setPubTitle(e.target.value)}
                  placeholder="Título ejecutivo de la publicación..."
                  className="lg:col-span-4 px-3 py-2 text-xs rounded-lg border border-slate-700 bg-[#07101F] text-white"
                />
                <input
                  type="text"
                  value={pubCategory}
                  onChange={(e) => setPubCategory(e.target.value)}
                  placeholder="Categoría (ej. Ciberseguridad)"
                  className="lg:col-span-2 px-3 py-2 text-xs rounded-lg border border-slate-700 bg-[#07101F] text-white"
                />
                <input
                  type="text"
                  value={pubHashtags}
                  onChange={(e) => setPubHashtags(e.target.value)}
                  placeholder="#JJMInnovacion #CMMI5"
                  className="lg:col-span-3 px-3 py-2 text-xs rounded-lg border border-slate-700 bg-[#07101F] text-white"
                />
                <input
                  type="text"
                  value={pubSummary}
                  onChange={(e) => setPubSummary(e.target.value)}
                  placeholder="Resumen corto para vista pública"
                  className="lg:col-span-3 px-3 py-2 text-xs rounded-lg border border-slate-700 bg-[#07101F] text-white"
                />
                <textarea
                  rows={2}
                  required
                  value={pubContent}
                  onChange={(e) => setPubContent(e.target.value)}
                  placeholder="Contenido completo visible al público general..."
                  className="lg:col-span-10 px-3 py-2 text-xs rounded-lg border border-slate-700 bg-[#07101F] text-white"
                />
                <button
                  type="submit"
                  disabled={publishing}
                  className="lg:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0066CC] text-white hover:bg-[#0052A3] disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {publishing ? 'Publicando...' : 'Publicar y Medir 33 Redes'}
                </button>
              </form>

              {pubFeedback && (
                <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {pubFeedback}
                </div>
              )}
            </div>

            {/* 8-Category Executive Matrix (Exact match to attached image layout) */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {socialCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-xl border border-slate-800 bg-[#0B162C] overflow-hidden flex flex-col"
                >
                  {/* Category Header */}
                  <div
                    className="px-4 py-3 border-b border-slate-800 flex items-start justify-between gap-2"
                    style={{ backgroundColor: `${cat.accentColor}1A` }}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="text-xs font-mono-tabular font-bold px-1.5 py-0.5 rounded text-white"
                          style={{ backgroundColor: cat.accentColor }}
                        >
                          {cat.number}
                        </span>
                        <h3 className="text-sm font-bold text-white tracking-tight">{cat.title}</h3>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1">
                        {cat.platformsCountLabel} · {cat.subtitle}
                      </p>
                    </div>
                  </div>

                  {/* Platforms List */}
                  <div className="p-3 space-y-2.5 flex-1">
                    {cat.platforms.map((plat) => (
                      <div
                        key={plat.id}
                        className="p-2.5 rounded-lg border border-slate-800 bg-[#081122] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{plat.name}</span>
                          <span className="text-[11px] font-mono-tabular text-sky-300">
                            ERR {plat.engagementRate.toFixed(1)}%
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-x-2 gap-y-1.5">
                          {plat.metrics.map((m) => (
                            <div key={m.label}>
                              <p className="text-[10px] text-slate-400 truncate">{m.label}</p>
                              <p className="text-xs font-bold font-mono-tabular text-slate-100">
                                {m.value}
                              </p>
                            </div>
                          ))}
                        </div>
                        {plat.statusNote && (
                          <p className="text-[10px] text-amber-300 pt-1 border-t border-slate-800/80">
                            {plat.statusNote}
                          </p>
                        )}
                      </div>
                    ))}
                    {cat.footerNote && (
                      <div className="p-2 rounded-md bg-slate-900/90 border border-slate-800 text-[10px] text-slate-300">
                        {cat.footerNote}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Traceability & Strategic Measurement Strip (Exact match to image footer) */}
            {latestTrace && (
              <div className="rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      TRAZABILIDAD EN TIEMPO REAL · {latestTrace.publicationId}
                    </h3>
                    <p className="text-xs text-slate-400">{latestTrace.publicationTitle}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular">
                    <span>Proyecto: <strong className="text-sky-300">{latestTrace.projectCode}</strong></span>
                    <span>ID externo: <strong className="text-sky-300">{latestTrace.externalId}</strong></span>
                    <span>Estado: <strong className="text-emerald-400">{latestTrace.publishedCount} publicados</strong> / {latestTrace.pendingCount} pend.</span>
                    <span>Última sinc.: <strong className="text-white">{latestTrace.lastSync}</strong></span>
                    <span>Conectores: <strong className="text-sky-300">{latestTrace.connectorsEvaluated}</strong></span>
                    <span>Respuestas IA/Hum: <strong className="text-white">{latestTrace.aiResponses} / {latestTrace.humanResponses}</strong></span>
                    <span>Prospectos CRM: <strong className="text-emerald-400">{latestTrace.crmProspects}</strong></span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#081122] border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-slate-400">Tasa de Interacción (Facebook)</p>
                      <p className="text-2xl font-bold font-mono-tabular text-sky-300 mt-1">6.5%</p>
                      <p className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                        = (4,820 + 326 + 184) / 82,000 × 100
                      </p>
                    </div>
                    <svg viewBox="0 0 44 44" className="w-12 h-12 shrink-0">
                      <circle cx="22" cy="22" r="18" fill="none" stroke="#1E293B" strokeWidth="4" />
                      <circle
                        cx="22"
                        cy="22"
                        r="18"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="4"
                        strokeDasharray="113.1"
                        strokeDashoffset="86"
                        strokeLinecap="round"
                        transform="rotate(-90 22 22)"
                      />
                    </svg>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#081122] border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-slate-400">Sentimiento Global (1,000 com.)</p>
                      <p className="text-sm font-mono-tabular text-emerald-400 mt-1">760 positivos (76.0%)</p>
                      <p className="text-xs font-mono-tabular text-sky-300">180 neutrales (18.0%) · 60 neg. (6.0%)</p>
                    </div>
                    <svg viewBox="0 0 44 44" className="w-12 h-12 shrink-0">
                      <circle cx="22" cy="22" r="16" fill="none" stroke="#F43F5E" strokeWidth="6" />
                      <circle
                        cx="22"
                        cy="22"
                        r="16"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="6"
                        strokeDasharray="100.5"
                        strokeDashoffset="76.4"
                        transform="rotate(-90 22 22)"
                      />
                      <circle
                        cx="22"
                        cy="22"
                        r="16"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="6"
                        strokeDasharray="100.5"
                        strokeDashoffset="24.1"
                        transform="rotate(-25 22 22)"
                      />
                    </svg>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#081122] border border-slate-800 space-y-1.5">
                    <p className="text-slate-400">Sentimiento Positivo por Región</p>
                    <div className="space-y-1 text-[11px] font-mono-tabular">
                      <div className="flex justify-between text-slate-200">
                        <span>CDMX (n=500)</span>
                        <span className="text-emerald-400">82%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-emerald-400 rounded-full" style={{ width: '82%' }} />
                      </div>
                      <div className="flex justify-between text-slate-200 pt-0.5">
                        <span>EdoMex (n=400) · Jalisco (n=300)</span>
                        <span className="text-sky-300">78% · 74%</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#081122] border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-slate-400">Conversión CRM</p>
                      <p className="text-2xl font-bold font-mono-tabular text-emerald-400 mt-1">4.2%</p>
                      <p className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                        = 42 / 1,000 sesiones UTM
                      </p>
                    </div>
                    <svg viewBox="0 0 44 36" className="w-12 h-10 shrink-0">
                      <polyline
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points="2,30 12,24 22,26 32,12 42,6"
                      />
                      <circle cx="42" cy="6" r="3" fill="#34D399" />
                    </svg>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION 2: TRAZABILIDAD Y GEORREFERENCIACIÓN POR RED Y USUARIO */}
        {activeSection === 'trazabilidad-geo' && latestTrace && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Interactive Geo-Referenced Map */}
              <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <Globe className="w-4 h-4 text-sky-400" />
                      Georreferenciación en Tiempo Real por Red Social y Usuario
                    </h2>
                    <p className="text-xs text-slate-400">
                      Seleccione un nodo regional para inspeccionar segmento, edad, ingresos, hábitos, profesión y causa social.
                    </p>
                  </div>
                </div>

                <div className="relative h-80 rounded-xl bg-[#07101F] border border-slate-800 overflow-hidden">
                  <svg viewBox="0 0 800 360" className="w-full h-full">
                    <defs>
                      <pattern id="admgrid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1E293B" strokeWidth="1" />
                      </pattern>
                    </defs>
                    <rect width="800" height="360" fill="url(#admgrid)" />
                    {/* Stylized continents silhouette */}
                    <path d="M90 90 Q170 60 240 120 T290 250 Q210 280 150 200 Z" fill="#112240" stroke="#1E3A5F" />
                    <path d="M370 70 Q470 50 540 130 T510 260 Q410 240 380 150 Z" fill="#112240" stroke="#1E3A5F" />
                    <path d="M580 80 Q690 70 740 170 T660 270 Q590 220 580 80 Z" fill="#112240" stroke="#1E3A5F" />

                    {/* Plot Geo Points */}
                    {latestTrace.geoBreakdown.map((pt, idx) => {
                      const cx = ((pt.lng + 180) / 360) * 760 + 20;
                      const cy = ((90 - pt.lat) / 180) * 320 + 20;
                      const isSel = selectedGeoIdx === idx;
                      return (
                        <g
                          key={pt.region}
                          className="cursor-pointer"
                          onClick={() => setSelectedGeoIdx(idx)}
                        >
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isSel ? 22 : 14}
                            fill="#0077FF"
                            fillOpacity={isSel ? 0.35 : 0.18}
                            stroke="#38BDF8"
                            strokeWidth={isSel ? 2 : 1}
                          />
                          <circle cx={cx} cy={cy} r={5} fill={isSel ? '#FFFFFF' : '#38BDF8'} />
                          <text
                            x={cx + 10}
                            y={cy + 4}
                            fill="#E2E8F0"
                            fontSize="11"
                            fontFamily="monospace"
                          >
                            {pt.region} ({pt.users})
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Selected Node Demographic & PDF Parameters */}
                {activeGeoPoint && (
                  <div className="p-4 rounded-xl border border-sky-800/60 bg-[#081122] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <p className="text-slate-400">Región / Red</p>
                      <p className="font-bold text-white mt-0.5">
                        {activeGeoPoint.region} · {activeGeoPoint.network}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Tipo de Audiencia</p>
                      <p className="font-bold text-sky-300 mt-0.5">{activeGeoPoint.segment}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Edad y Profesión</p>
                      <p className="font-semibold text-white mt-0.5">
                        {activeGeoPoint.ageRange} · {activeGeoPoint.profession}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Proyección de Ingresos</p>
                      <p className="font-semibold text-emerald-400 mt-0.5">{activeGeoPoint.incomeTier}</p>
                    </div>
                    <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-800 flex flex-wrap justify-between gap-2">
                      <span className="text-slate-300">
                        Afinidad con Causa: <strong className="text-white">{activeGeoPoint.causeAffinity}</strong>
                      </span>
                      <span className="font-mono-tabular text-sky-300">
                        Sentimiento Positivo: {activeGeoPoint.positivePct}% · Usuarios Trazados: {activeGeoPoint.users}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Right 5 Cols: Traceability Log Table */}
              <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-sky-400" />
                  Bitácora de Trazabilidad por Publicación
                </h3>
                <div className="space-y-3 max-h-[460px] overflow-y-auto">
                  {traceability.map((tr) => (
                    <div key={tr.id} className="p-3.5 rounded-lg border border-slate-800 bg-[#081122] space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular font-bold text-sky-300">
                          {tr.publicationId} · {tr.externalId}
                        </span>
                        <span className="font-mono-tabular text-slate-400">{tr.date}</span>
                      </div>
                      <p className="font-semibold text-white">{tr.publicationTitle}</p>
                      <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-tabular pt-1">
                        <div>Publicados: <strong className="text-emerald-400">{tr.publishedCount}</strong></div>
                        <div>Errores/Reint: <strong className="text-amber-300">{tr.errors}/{tr.retries}</strong></div>
                        <div>Prospectos: <strong className="text-sky-300">{tr.crmProspects}</strong></div>
                        <div>Resp. IA: <strong className="text-white">{tr.aiResponses}</strong></div>
                        <div>Resp. Hum: <strong className="text-white">{tr.humanResponses}</strong></div>
                        <div>SLA IA: <strong className="text-emerald-400">{tr.avgAiResponseSec}s</strong></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 3: 16 MÉTRICAS ESTRATÉGICAS + 20 KPIs + 10+ HERRAMIENTAS ("UNA SOLA HOJA") */}
        {activeSection === 'metricas-una-hoja' && (
          <div className="space-y-6">
            {/* AI Executive Insights Banner */}
            <div className="rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-sky-400" />
                    Interpretación Ejecutiva de Resultados en Una Sola Hoja ({periodInfo.label})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Consolidado de 16 métricas PDF, fórmulas ERR/CTR/CPC/CPM, comparativas temporales y análisis IA sin costo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleGenerateInsights()}
                  disabled={loadingInsights}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0066CC] text-white hover:bg-[#0052A3] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {loadingInsights ? 'Analizando métricas con IA...' : 'Generar Insights Estratégicos con IA'}
                </button>
              </div>

              {aiInsights && (
                <div className="space-y-3 pt-2">
                  <div className="p-3.5 rounded-lg bg-[#081122] border border-sky-800/60 text-xs text-slate-200 leading-relaxed">
                    <strong className="text-sky-300">Resumen Ejecutivo IA: </strong>
                    {aiInsights.executiveSummary}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {aiInsights.insights.map((ins, i) => (
                      <div key={i} className="p-3.5 rounded-lg border border-slate-800 bg-[#081122] space-y-1.5 text-xs">
                        <p className="text-[11px] font-semibold text-sky-300">{ins.area}</p>
                        <p className="font-bold text-white">{ins.title}</p>
                        <p className="text-slate-300">{ins.recommendation}</p>
                        <p className="font-mono-tabular text-emerald-400 pt-1">{ins.projectedImpact}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Visual Analytics Trio: Buyer Journey Funnel + Social Reach Bar Chart + Global Sentiment Donut */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 1. El Recorrido del Comprador (SVG Conversion Funnel - PDF p. 30) */}
              <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">El Recorrido del Comprador</h3>
                    <p className="text-[11px] text-slate-400">
                      Embudo de conversión omnicanal · Comparativa {periodInfo.label}
                    </p>
                  </div>
                  <span className="text-xs font-mono-tabular text-emerald-400 font-semibold">4.2% UTM</span>
                </div>

                <div className="space-y-2.5 pt-1">
                  {[
                    {
                      stage: '01 · Conciencia y Descubrimiento',
                      sub: 'Alcance en 33 redes sociales + Impresiones',
                      count: Math.round(296000 * periodInfo.reachMult).toLocaleString('es-MX'),
                      widthPct: 100,
                      color: 'from-[#0052A3] to-[#0077FF]',
                    },
                    {
                      stage: '02 · Participación e Interacción',
                      sub: 'ERR global 8.39% · Comentarios y Guardados',
                      count: Math.round(24840 * periodInfo.reachMult).toLocaleString('es-MX'),
                      widthPct: 76,
                      color: 'from-[#0077FF] to-[#0284C7]',
                    },
                    {
                      stage: '03 · Consideración y Prospectos CRM',
                      sub: 'Respuestas IA 18s + Clics calificados',
                      count: Math.round(1248 * periodInfo.convMult).toLocaleString('es-MX'),
                      widthPct: 54,
                      color: 'from-[#0284C7] to-[#0EA5E9]',
                    },
                    {
                      stage: '04 · Objetivo General (Conversión)',
                      sub: 'Contratos B2B/Gobierno y E-Learning',
                      count: Math.round(412 * periodInfo.convMult).toLocaleString('es-MX'),
                      widthPct: 36,
                      color: 'from-[#059669] to-[#10B981]',
                    },
                  ].map((step) => (
                    <div key={step.stage} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200">{step.stage}</span>
                        <span className="font-mono-tabular font-bold text-white">{step.count}</span>
                      </div>
                      <div className="w-full h-7 rounded-lg bg-[#07101F] border border-slate-800/80 flex items-center justify-center p-1">
                        <div
                          className={`h-full rounded bg-gradient-to-r ${step.color} flex items-center justify-center transition-all`}
                          style={{ width: `${step.widthPct}%` }}
                        >
                          <span className="text-[10px] font-medium text-white/95 truncate px-2">
                            {step.sub}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. SVG Horizontal Bar Chart: Impacto por Categoría del Ecosistema 33 Redes */}
              <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white">Alcance por Categoría Social</h3>
                  <p className="text-[11px] text-slate-400">
                    Distribución proporcional sin duplicación entre canales
                  </p>
                </div>

                <div className="space-y-3 pt-1 text-xs">
                  {[
                    { name: '02 Fotos y Videos (5 redes)', value: 179400, pct: 94, rate: '9.4% ERR' },
                    { name: '01 Empresas y Negocios (6 redes)', value: 136000, pct: 74, rate: '6.8% ERR' },
                    { name: '03 Estilo de Vida (5 redes)', value: 112000, pct: 61, rate: '7.2% ERR' },
                    { name: '07 Internacionales (5 redes)', value: 168200, pct: 88, rate: '6.1% ERR' },
                    { name: '04 Comunidad (4 redes)', value: 40500, pct: 32, rate: '11.2% ERR' },
                    { name: '05 Mensajería Directa (4 redes)', value: 13800, pct: 18, rate: '94% SLA' },
                  ].map((cat) => (
                    <div key={cat.name} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-200 font-medium truncate">{cat.name}</span>
                        <span className="font-mono-tabular text-sky-300 shrink-0 ml-2">
                          {Math.round(cat.value * periodInfo.reachMult).toLocaleString('es-MX')} · {cat.rate}
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#07101F] border border-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0066CC] via-[#0099FF] to-[#38BDF8]"
                          style={{ width: `${cat.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. SVG Donut Chart: Sentimiento Global y Calidad de Voz */}
              <div className="lg:col-span-3 rounded-xl border border-slate-800 bg-[#0B162C] p-5 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white">Sentimiento de Marca</h3>
                  <p className="text-[11px] text-slate-400">Escucha social IA en 1,000 muestras</p>
                </div>

                <div className="flex items-center justify-center py-2">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                      <circle cx="60" cy="60" r="46" fill="none" stroke="#1E293B" strokeWidth="14" />
                      {/* 76% Positivo -> circumference = 289.03; 76% = 219.66 */}
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="14"
                        strokeDasharray="219.66 289.03"
                        strokeDashoffset="0"
                      />
                      {/* 18% Neutral -> 52.03 */}
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="14"
                        strokeDasharray="52.03 289.03"
                        strokeDashoffset="-219.66"
                      />
                      {/* 6% Negativo -> 17.34 */}
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke="#F43F5E"
                        strokeWidth="14"
                        strokeDasharray="17.34 289.03"
                        strokeDashoffset="-271.69"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-2xl font-extrabold font-mono-tabular text-white">76%</span>
                      <span className="text-[10px] text-emerald-400 font-semibold">Positivo</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs font-mono-tabular">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                      Positivos
                    </span>
                    <span className="text-emerald-400 font-semibold">760 (76.0%)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
                      Neutrales
                    </span>
                    <span className="text-sky-300 font-semibold">180 (18.0%)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                      Negativos
                    </span>
                    <span className="text-rose-400 font-semibold">60 (6.0%)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 16 Strategic Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {strategic16MetricsSummary.map((m) => (
                <div key={m.id} className="p-4 rounded-xl border border-slate-800 bg-[#0B162C] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-tabular text-sky-400 font-semibold">Métrica {String(m.id).padStart(2, '0')}</span>
                    <span className="font-mono-tabular text-emerald-400">{m.delta}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{m.name}</h3>
                  <p className="text-xl font-bold font-mono-tabular text-white">{m.value}</p>
                  <p className="text-[11px] text-slate-400">{m.formula}</p>
                  <p className="text-[11px] text-sky-300 pt-1 border-t border-slate-800">{m.alert}</p>
                </div>
              ))}
            </div>

            {/* 11 Analytical Platform Connectors & SLA Employee Response */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-sky-400" />
                  11 Plataformas Analíticas Integradas (Comparativa {periodInfo.label})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {analyticalToolsConnectors.map((tool) => (
                    <div key={tool.name} className="p-3 rounded-lg border border-slate-800 bg-[#081122] flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-white">{tool.name}</p>
                        <p className="text-[11px] text-slate-400">{tool.category}</p>
                      </div>
                      <div className="text-right font-mono-tabular">
                        <p className="text-emerald-400 text-[11px]">{tool.status}</p>
                        <p className="text-slate-400 text-[10px]">Sync {tool.syncLatency}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-sky-400" />
                  Tasa de Respuesta por Colaborador (SLA &lt; 60s)
                </h3>
                <div className="space-y-2.5 text-xs">
                  {[
                    { code: 'U-01', name: 'Ing. Julio Lara (Dirección)', sla: '99.4%', pct: 99.4, avgSec: '14 s', resolved: 412 },
                    { code: 'U-03', name: 'Lic. Valeria Domínguez (PMO)', sla: '98.8%', pct: 98.8, avgSec: '22 s', resolved: 318 },
                    { code: 'U-05', name: 'Mtro. Alejandro Vega (SOC)', sla: '98.2%', pct: 98.2, avgSec: '29 s', resolved: 274 },
                    { code: 'U-07', name: 'Agente Híbrido IA + CRM', sla: '100.0%', pct: 100, avgSec: '18 s', resolved: 1248 },
                  ].map((emp) => (
                    <div key={emp.code} className="p-3 rounded-lg border border-slate-800 bg-[#081122] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-white">{emp.code} · {emp.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono-tabular">
                            Casos atendidos: {emp.resolved} · Tiempo medio: {emp.avgSec}
                          </p>
                        </div>
                        <span className="text-sm font-bold font-mono-tabular text-emerald-400">{emp.sla}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0077FF] to-emerald-400"
                          style={{ width: `${emp.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 4: REPORTES PRIVADOS DEL SITIO WEB & BUZÓN CONFIDENCIAL */}
        {activeSection === 'reportes-web-buzon' && webAnalytics && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl border border-amber-800/60 bg-amber-950/30 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Información estrictamente confidencial visible únicamente para el Administrador (bloqueada al público general según especificación).
            </div>

            {/* Web KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="p-4 rounded-xl border border-slate-800 bg-[#0B162C]">
                <p className="text-xs text-slate-400">Visitas Totales</p>
                <p className="text-2xl font-bold font-mono-tabular text-white mt-1">
                  {webAnalytics.visits.toLocaleString('es-MX')}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-800 bg-[#0B162C]">
                <p className="text-xs text-slate-400">Visitantes Únicos</p>
                <p className="text-2xl font-bold font-mono-tabular text-white mt-1">
                  {webAnalytics.uniqueVisitors.toLocaleString('es-MX')}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-800 bg-[#0B162C]">
                <p className="text-xs text-slate-400">Interacción Multi-Página</p>
                <p className="text-2xl font-bold font-mono-tabular text-emerald-400 mt-1">
                  {webAnalytics.interactionRatePct}%
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-800 bg-[#0B162C]">
                <p className="text-xs text-slate-400">Tiempo de Estancia</p>
                <p className="text-2xl font-bold font-mono-tabular text-sky-300 mt-1">
                  {Math.floor(webAnalytics.avgDwellSeconds / 60)}m {webAnalytics.avgDwellSeconds % 60}s
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-800 bg-[#0B162C]">
                <p className="text-xs text-slate-400">Tasa de Rebote</p>
                <p className="text-2xl font-bold font-mono-tabular text-amber-300 mt-1">
                  {webAnalytics.bounceRatePct}%
                </p>
              </div>
            </div>

            {/* Sources, Subpages, Geo */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
              <div className="rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">Fuentes de Tráfico (Referencia)</h3>
                <div className="space-y-2.5">
                  {webAnalytics.trafficSources.map((s) => (
                    <div key={s.source} className="p-2.5 rounded-lg bg-[#081122] border border-slate-800 flex justify-between">
                      <div>
                        <p className="font-semibold text-white">{s.source}</p>
                        <p className="text-[11px] text-slate-400 font-mono-tabular">
                          Conv: {s.conversionPct}% · Rebote: {s.bouncePct}%
                        </p>
                      </div>
                      <span className="font-mono-tabular font-bold text-sky-300">{s.visits.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">Subpáginas de Mayor Rendimiento</h3>
                <div className="space-y-2.5">
                  {webAnalytics.topSubpages.map((p) => (
                    <div key={p.path} className="p-2.5 rounded-lg bg-[#081122] border border-slate-800 flex justify-between">
                      <div>
                        <p className="font-semibold text-white">{p.label}</p>
                        <p className="text-[11px] text-slate-400 font-mono-tabular">{p.path} · Estancia {p.avgDwellSec}s</p>
                      </div>
                      <span className="font-mono-tabular font-bold text-emerald-400">{p.visits.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">Ubicación Georreferencial y Preferencias</h3>
                <div className="space-y-2.5">
                  {webAnalytics.visitorGeo.map((g) => (
                    <div key={g.city} className="p-2.5 rounded-lg bg-[#081122] border border-slate-800">
                      <div className="flex justify-between">
                        <span className="font-semibold text-white">{g.city}</span>
                        <span className="font-mono-tabular text-sky-300">{g.visitors.toLocaleString()}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">Interés: {g.topInterest}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Contacts, Complaints & Orders Inbox */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
              <div className="rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Inbox className="w-4 h-4 text-sky-400" />
                  Buzón de Contacto, Quejas y Sugerencias ({contacts.length})
                </h3>
                <div className="space-y-2.5 max-h-80 overflow-y-auto">
                  {contacts.map((c) => (
                    <div key={c.id} className="p-3 rounded-lg bg-[#081122] border border-slate-800 space-y-1">
                      <div className="flex justify-between">
                        <span className="font-bold text-white">{c.name} · {c.type.toUpperCase()}</span>
                        <span className="font-mono-tabular text-sky-300">{c.aiPriority} · {c.aiCategory}</span>
                      </div>
                      <p className="text-slate-300">{c.message}</p>
                      <p className="text-[11px] text-emerald-400">Auto-respuesta IA: {c.autoReply}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0B162C] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Órdenes de Contratación y Facturación ({orders.length}) · Constancias ({certificates.length})
                </h3>
                <div className="space-y-2.5 max-h-80 overflow-y-auto">
                  {orders.map((o) => (
                    <div key={o.id} className="p-3 rounded-lg bg-[#081122] border border-slate-800 space-y-1">
                      <div className="flex justify-between gap-2">
                        <span className="font-mono-tabular font-bold text-sky-300">
                          {o.folio}{o.serviceOrderCode ? ` · ${o.serviceOrderCode}` : ''}
                        </span>
                        <span className="font-mono-tabular font-bold text-emerald-400">
                          ${o.totalMxn.toLocaleString('es-MX')} MXN
                        </span>
                      </div>
                      <p className="text-white font-semibold">{o.clientName} · {o.company}</p>
                      <p className="text-[11px] text-slate-400">{o.paymentScheme}</p>
                      {o.fiscalInvoice?.enabled && (
                        <p className="text-[10px] font-mono-tabular text-sky-200">
                          CFDI 4.0 UUID: {o.fiscalInvoice.uuid} · {o.fiscalInvoice.emitterType}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 5: IA AUTOAPRENDIZAJE Y MEJORA AUTOMÁTICA (WEB + ANDROID + IOS) */}
        {activeSection === 'autoaprendizaje-ia' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800 bg-[#0B162C] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-sky-400" />
                <div>
                  <h2 className="text-base font-bold text-white">
                    Motor de Autoaprendizaje y Optimización Autónoma (Web, Android, iOS y Multiplataforma)
                  </h2>
                  <p className="text-xs text-slate-400">
                    La IA evalúa funcionalidades y no funcionalidades (Seguridad, Disponibilidad, Usabilidad, Rendimiento, Accesibilidad, Escalabilidad) y aplica mejoras continuas.
                  </p>
                </div>
              </div>

              <form onSubmit={handleRunSelfOptimization} className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <select
                  aria-label="Plataforma objetivo"
                  value={optFocus}
                  onChange={(e) => setOptFocus(e.target.value as typeof optFocus)}
                  className="md:col-span-3 px-3 py-2.5 text-xs rounded-lg border border-slate-700 bg-[#07101F] text-white"
                >
                  <option value="Multiplataforma">Multiplataforma (Web + Móvil)</option>
                  <option value="Web">Portal Web Corporativo</option>
                  <option value="Android">App Android</option>
                  <option value="iOS">App iOS (Apple)</option>
                </select>
                <input
                  type="text"
                  value={optTelemetry}
                  onChange={(e) => setOptTelemetry(e.target.value)}
                  placeholder="Telemetría o área a optimizar (opcional, ej. tiempo de respuesta en formulario móvil 4G)..."
                  className="md:col-span-6 px-3.5 py-2.5 text-xs rounded-lg border border-slate-700 bg-[#07101F] text-white"
                />
                <button
                  type="submit"
                  disabled={runningOpt}
                  className="md:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#0066CC] text-white hover:bg-[#0052A3] disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {runningOpt ? 'Aprendiendo y optimizando...' : 'Ejecutar Ciclo de Autoaprendizaje IA'}
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {optimizationRules.map((rule) => (
                <div
                  key={rule.id}
                  className="p-5 rounded-xl border border-slate-800 bg-[#0B162C] space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sky-300">
                      {rule.target} · {rule.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleOptimizationRule(rule.id, !rule.applied)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    >
                      {rule.applied ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <ToggleRight className="w-5 h-5" /> Activa
                        </span>
                      ) : (
                        <span className="text-slate-400 flex items-center gap-1">
                          <ToggleLeft className="w-5 h-5" /> Pausada
                        </span>
                      )}
                    </button>
                  </div>
                  <h3 className="text-sm font-bold text-white">{rule.criterion}</h3>
                  <p className="text-slate-400">{rule.diagnosis}</p>
                  <p className="text-slate-200 bg-[#081122] p-3 rounded-lg border border-slate-800">
                    {rule.improvement}
                  </p>
                  <div className="flex justify-between text-[11px] font-mono-tabular pt-1">
                    <span className="text-emerald-400">Impacto: {rule.impactScore}</span>
                    <span className="text-slate-500">{rule.createdAt}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
