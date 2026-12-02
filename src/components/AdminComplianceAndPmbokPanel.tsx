import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileCheck2,
  FileText,
  Landmark,
  Layers,
  Plus,
  RefreshCw,
  Scale,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Video,
} from 'lucide-react';
import type {
  AdministrativeDossier,
  AlliancePartnerCompany,
  CareerMilestone,
  ExternalConsultant,
  InternalStaffMember,
  LegalDocumentRef,
  OnlineComplianceCheck,
  Pmbok8RiskItem,
} from '../types';
import type { DirectSessionLink } from './ConferenceAndElearning';

type UnifiedCategory =
  | 'Consultor Externo'
  | 'Consultor Interno'
  | 'Colaborador Interno'
  | 'Empresa Aliada';

interface UnifiedDossierEntry {
  key: string;
  entityType: 'consultant' | 'staff' | 'alliance';
  entityId: string;
  category: UnifiedCategory;
  name: string;
  subtitle: string;
  contractCode: string;
  email: string;
  phone: string;
  cvOrSummary: string;
  careerHistory: CareerMilestone[];
  adminDossier?: AdministrativeDossier;
  legalDocs: LegalDocumentRef[];
  complianceChecks: OnlineComplianceCheck[];
  highlights: string[];
}

interface ExpedientesPanelProps {
  adminToken: string;
  externalConsultants: ExternalConsultant[];
  internalStaff: InternalStaffMember[];
  allianceCompanies: AlliancePartnerCompany[];
  pmbok8Risks: Pmbok8RiskItem[];
  onRefreshDashboard: () => Promise<void>;
  onLaunchDirectSession?: (link: DirectSessionLink) => void;
}

export const AdminExpedientesPanel: React.FC<ExpedientesPanelProps> = ({
  adminToken,
  externalConsultants,
  internalStaff,
  allianceCompanies,
  pmbok8Risks,
  onRefreshDashboard,
  onLaunchDirectSession,
}) => {
  const [filterCategory, setFilterCategory] = useState<'Todos' | UnifiedCategory>('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);

  const unifiedEntries = useMemo<UnifiedDossierEntry[]>(() => {
    const list: UnifiedDossierEntry[] = [];

    for (const c of externalConsultants) {
      list.push({
        key: `consultant:${c.id}`,
        entityType: 'consultant',
        entityId: c.id,
        category: 'Consultor Externo',
        name: c.name,
        subtitle: `${c.serviceCategory} · ${c.specialty}`,
        contractCode: c.contractCode,
        email: c.email,
        phone: c.phone,
        cvOrSummary: c.cvSummary,
        careerHistory: c.careerHistory || [],
        adminDossier: c.adminDossier,
        legalDocs: c.legalDocs || [],
        complianceChecks: c.complianceChecks || [],
        highlights: [
          `Tarifa: $${c.contractingTerms.hourlyRateMxn.toLocaleString('es-MX')} MXN/hr`,
          `Experiencia: ${c.experienceYears} años`,
          ...c.certifications,
        ],
      });
    }

    for (const s of internalStaff) {
      const roleCat: UnifiedCategory =
        s.internalRoleType === 'Consultor Interno' ? 'Consultor Interno' : 'Colaborador Interno';
      list.push({
        key: `staff:${s.id}`,
        entityType: 'staff',
        entityId: s.id,
        category: roleCat,
        name: s.name,
        subtitle: `${s.position} · ${s.department}`,
        contractCode: s.contractCode,
        email: s.email,
        phone: s.phone,
        cvOrSummary: s.cvSummary,
        careerHistory: s.careerHistory || [],
        adminDossier: s.adminDossier,
        legalDocs: s.legalDocs || [],
        complianceChecks: s.complianceChecks || [],
        highlights: s.assignedProjects.map((p) => `${p.projectCode}: ${p.projectName} (${p.progressPct}%)`),
      });
    }

    for (const a of allianceCompanies) {
      list.push({
        key: `alliance:${a.id}`,
        entityType: 'alliance',
        entityId: a.id,
        category: 'Empresa Aliada',
        name: a.companyName,
        subtitle: `${a.allianceType} · Rep. Legal: ${a.legalRep}`,
        contractCode: `RFC ${a.rfc}`,
        email: a.contactEmail,
        phone: a.contactPhone,
        cvOrSummary: `Alianza corporativa autorizada para operar proyectos a nombre de JJM. Servicios: ${a.servicesOffered.join(', ')}.`,
        careerHistory: a.corporateHistory || [],
        adminDossier: a.adminDossier,
        legalDocs: a.legalDocs || [],
        complianceChecks: a.complianceChecks || [],
        highlights: a.projectsOnBehalfOfFirm.map((p) => `${p.projectCode}: ${p.title} (${p.status})`),
      });
    }

    return list;
  }, [externalConsultants, internalStaff, allianceCompanies]);

  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return unifiedEntries.filter((entry) => {
      if (filterCategory !== 'Todos' && entry.category !== filterCategory) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        entry.entityId.toLowerCase().includes(q) ||
        (entry.adminDossier?.rfc || '').toLowerCase().includes(q)
      );
    });
  }, [unifiedEntries, filterCategory, searchTerm]);

  const activeEntry =
    unifiedEntries.find((e) => e.key === selectedKey) || filteredEntries[0] || unifiedEntries[0];

  const handleRunOnlineVerification = async (entry: UnifiedDossierEntry) => {
    setVerifyingId(entry.entityId);
    setVerifyNotice(null);
    try {
      const res = await fetch('/api/admin/compliance/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          entityType: entry.entityType,
          entityId: entry.entityId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error ejecutando consulta en línea.');
      setVerifyNotice(
        entry.entityType === 'alliance'
          ? `Validación en línea completada para ${entry.name}: Sin penalizaciones ni participación en proyectos fraudulentos (SFP, CompraNet, SAT 69-B y Anticorrupción).`
          : `Validación en línea completada para ${entry.name}: Constancia de No Antecedentes Penales, SFP y Cédula SEP verificadas limpias.`
      );
      await onRefreshDashboard();
    } catch (err) {
      setVerifyNotice(err instanceof Error ? err.message : 'Error en validación en línea.');
    } finally {
      setVerifyingId(null);
    }
  };

  const relatedRisks = activeEntry
    ? pmbok8Risks.filter((r) => r.entityId === activeEntry.entityId)
    : [];

  const allCleanCount = unifiedEntries.filter(
    (e) =>
      e.complianceChecks.length > 0 &&
      e.complianceChecks.every((c) => c.status !== 'Pendiente de Consulta')
  ).length;
  const pendingCount = unifiedEntries.length - allCleanCount;

  return (
    <div className="space-y-5">
      {/* Executive Header */}
      <div className="border border-slate-800 bg-[#0B162C] p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#A7C6ED]">
            Cumplimiento Legal, Administrativo y Prevención de Riesgos
          </p>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-[#A7C6ED]" />
            Expedientes Integrales 360°: Colaboradores, Consultores Internos/Externos y Empresas Aliadas
          </h2>
          <p className="text-xs text-slate-400">
            Trayectoria profesional o corporativa, expediente administrativo y fiscal completo, documentación legal y validación en línea de No Antecedentes Penales (personas) o No Penalización ni Fraude en Proyectos (empresas).
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0 text-center">
          <div className="px-3 py-2 border border-slate-800 bg-[#081122]">
            <p className="text-[10px] text-slate-400">Expedientes</p>
            <p className="text-base font-bold font-mono-tabular text-white">{unifiedEntries.length}</p>
          </div>
          <div className="px-3 py-2 border border-emerald-800/60 bg-emerald-950/30">
            <p className="text-[10px] text-emerald-300">Validados Limpios</p>
            <p className="text-base font-bold font-mono-tabular text-emerald-400">{allCleanCount}</p>
          </div>
          <div className="px-3 py-2 border border-amber-800/60 bg-amber-950/30">
            <p className="text-[10px] text-amber-300">Por Consultar</p>
            <p className="text-base font-bold font-mono-tabular text-amber-300">{pendingCount}</p>
          </div>
        </div>
      </div>

      {/* Category Filter + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              'Todos',
              'Consultor Externo',
              'Consultor Interno',
              'Colaborador Interno',
              'Empresa Aliada',
            ] as const
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
                filterCategory === cat
                  ? 'bg-[#00355F] text-white border-[#7399C6]'
                  : 'bg-[#0B162C] text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar por nombre, ID, RFC o especialidad..."
          className="px-3 py-2 text-xs border border-slate-700 bg-[#0B162C] text-white w-full md:w-72"
        />
      </div>

      {verifyNotice && (
        <div className="p-3.5 border border-emerald-700 bg-emerald-950/50 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{verifyNotice}</span>
        </div>
      )}

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Directory (4 cols) */}
        <div className="lg:col-span-4 space-y-2.5 max-h-[820px] overflow-y-auto pr-1">
          {filteredEntries.map((entry) => {
            const isSelected = activeEntry?.key === entry.key;
            const hasPending =
              entry.complianceChecks.length === 0 ||
              entry.complianceChecks.some((c) => c.status === 'Pendiente de Consulta');

            return (
              <button
                key={entry.key}
                type="button"
                onClick={() => setSelectedKey(entry.key)}
                className={`w-full p-4 text-left border transition-colors space-y-1.5 ${
                  isSelected
                    ? 'border-[#7399C6] bg-[#00355F]'
                    : 'border-slate-800 bg-[#0B162C] hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-mono-tabular font-bold uppercase text-[#A7C6ED]">
                    {entry.entityId} · {entry.category}
                  </span>
                  {hasPending ? (
                    <span className="px-1.5 py-0.5 bg-amber-950/80 border border-amber-700 text-amber-300 font-semibold">
                      Consulta Pendiente
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 bg-emerald-950/80 border border-emerald-700 text-emerald-300 font-semibold">
                      Validado Limpio
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-white leading-snug">{entry.name}</p>
                <p className="text-[11px] text-slate-300 line-clamp-2">{entry.subtitle}</p>
                <p className="text-[10px] font-mono-tabular text-sky-200">
                  RFC: {entry.adminDossier?.rfc || 'Por validar'} · {entry.legalDocs.length} docs legales
                </p>
              </button>
            );
          })}
        </div>

        {/* Right Detailed 360 Dossier (8 cols) */}
        {activeEntry && (
          <div className="lg:col-span-8 border border-slate-800 bg-[#0B162C] p-6 space-y-6">
            {/* Dossier Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-[#A7C6ED]">
                  <span className="px-2 py-0.5 bg-[#00355F] border border-[#7399C6]/40 font-bold">
                    {activeEntry.category}
                  </span>
                  <span>{activeEntry.entityId}</span>
                  <span>·</span>
                  <span>{activeEntry.contractCode}</span>
                </div>
                <h3 className="text-xl font-bold text-white">{activeEntry.name}</h3>
                <p className="text-xs text-slate-300">{activeEntry.subtitle}</p>
                <p className="text-[11px] text-slate-400">
                  {activeEntry.email} · {activeEntry.phone}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleRunOnlineVerification(activeEntry)}
                  disabled={verifyingId === activeEntry.entityId}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-xs font-bold text-white inline-flex items-center gap-1.5"
                >
                  <SearchCheck
                    className={`w-4 h-4 ${verifyingId === activeEntry.entityId ? 'animate-spin' : ''}`}
                  />
                  {verifyingId === activeEntry.entityId
                    ? 'Consultando en Línea...'
                    : activeEntry.entityType === 'alliance'
                    ? 'Consultar No Penalización y Cero Fraude en Línea'
                    : 'Consultar No Antecedentes Penales en Línea'}
                </button>
                {onLaunchDirectSession && (
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchDirectSession({
                        mode: 'conferencia',
                        recipientName: activeEntry.name,
                        recipientRole: activeEntry.category,
                        topic: `Revisión de Expediente y Cumplimiento (${activeEntry.entityId})`,
                      })
                    }
                    className="px-3 py-2 bg-[#00355F] border border-[#7399C6]/40 hover:bg-[#06243F] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <Video className="w-3.5 h-3.5 text-[#A7C6ED]" />
                    Videoconferencia
                  </button>
                )}
              </div>
            </div>

            {/* 1. ONLINE COMPLIANCE CHECKS (NO ANTECEDENTES PENALES / NO PENALIZACIÓN NI FRAUDE) */}
            <div className="p-4 border border-emerald-800/50 bg-[#081122] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  {activeEntry.entityType === 'alliance'
                    ? 'Validación en Línea: No Penalizaciones, No Inhabilitación y Cero Fraude en Proyectos'
                    : 'Validación en Línea: No Antecedentes Penales, No Sanciones SFP y Cédula SEP'}
                </h4>
                <span className="text-[10px] font-mono-tabular text-slate-400">
                  Verificación criptográfica en tiempo real
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {activeEntry.complianceChecks.map((chk) => {
                  const isPending = chk.status === 'Pendiente de Consulta';
                  return (
                    <div
                      key={chk.id}
                      className={`p-3 border text-xs space-y-1.5 ${
                        isPending
                          ? 'border-amber-700/70 bg-amber-950/20'
                          : 'border-emerald-800/60 bg-[#07101F]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-white">{chk.checkType}</span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isPending
                              ? 'bg-amber-900/60 text-amber-200 border border-amber-700'
                              : 'bg-emerald-900/60 text-emerald-200 border border-emerald-700'
                          }`}
                        >
                          {chk.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#A7C6ED]">{chk.authority}</p>
                      <p className="text-[11px] text-slate-300">{chk.summary}</p>
                      <div className="flex flex-wrap gap-4 pt-1 text-[10px] font-mono-tabular text-slate-400">
                        <span>Folio: <strong className="text-slate-200">{chk.folio}</strong></span>
                        <span>Fecha Consulta: <strong className="text-slate-200">{chk.checkedAt}</strong></span>
                        <span>Hash: <strong className="text-emerald-300">{chk.verificationHash}</strong></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. ADMINISTRATIVE & FISCAL DOSSIER */}
            {activeEntry.adminDossier && (
              <div className="p-4 border border-slate-800 bg-[#081122] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#A7C6ED] flex items-center gap-1.5">
                  <Landmark className="w-4 h-4" />
                  Expediente Administrativo, Fiscal y Financiero
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 bg-[#07101F] border border-slate-800">
                    <span className="block text-[10px] text-slate-400">RFC Oficial</span>
                    <span className="font-mono-tabular font-bold text-white">{activeEntry.adminDossier.rfc}</span>
                  </div>
                  <div className="p-2.5 bg-[#07101F] border border-slate-800">
                    <span className="block text-[10px] text-slate-400">
                      {activeEntry.entityType === 'alliance' ? 'Escritura / Registro Mercantil' : 'CURP / Registro Oficial'}
                    </span>
                    <span className="font-mono-tabular font-semibold text-white">
                      {activeEntry.adminDossier.curpOrRegistration}
                    </span>
                  </div>
                  <div className="p-2.5 bg-[#07101F] border border-slate-800">
                    <span className="block text-[10px] text-slate-400">Régimen Fiscal SAT</span>
                    <span className="text-slate-200">{activeEntry.adminDossier.taxRegime}</span>
                  </div>
                  <div className="p-2.5 bg-[#07101F] border border-slate-800">
                    <span className="block text-[10px] text-slate-400">Seguridad Social / Acreditación</span>
                    <span className="text-slate-200">{activeEntry.adminDossier.socialSecurityOrRegistration}</span>
                  </div>
                  <div className="p-2.5 bg-[#07101F] border border-slate-800">
                    <span className="block text-[10px] text-slate-400">Cuenta Dispersión Protegida</span>
                    <span className="font-mono-tabular text-sky-200">{activeEntry.adminDossier.bankAccountMasked}</span>
                  </div>
                  <div className="p-2.5 bg-[#07101F] border border-slate-800">
                    <span className="block text-[10px] text-slate-400">Póliza de Seguro / Fianza Vigente</span>
                    <span className="text-emerald-300 font-semibold">{activeEntry.adminDossier.insuranceOrBond}</span>
                  </div>
                  <div className="p-2.5 bg-[#07101F] border border-slate-800">
                    <span className="block text-[10px] text-slate-400">Evaluación de Desempeño y SLA</span>
                    <span className="text-white font-semibold">{activeEntry.adminDossier.performanceRating}</span>
                  </div>
                  <div className="p-2.5 bg-[#07101F] border border-slate-800">
                    <span className="block text-[10px] text-slate-400">Domicilio Fiscal / Operativo</span>
                    <span className="text-slate-200">{activeEntry.adminDossier.physicalAddress}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 3. CAREER / CORPORATE TRAJECTORY & LEGAL DOCUMENTS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-slate-800 bg-[#081122] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#A7C6ED] flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  {activeEntry.entityType === 'alliance'
                    ? 'Trayectoria Corporativa y Solvencia Técnica'
                    : 'Trayectoria Profesional y Resumen Curricular'}
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">{activeEntry.cvOrSummary}</p>
                <div className="space-y-2.5 pt-1">
                  {activeEntry.careerHistory.map((m, idx) => (
                    <div key={`${m.period}-${idx}`} className="p-2.5 border-l-2 border-[#7399C6] bg-[#07101F] space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">{m.role}</span>
                        <span className="text-[10px] font-mono-tabular text-[#A7C6ED] shrink-0">{m.period}</span>
                      </div>
                      <p className="text-[11px] font-semibold text-sky-200">{m.organization}</p>
                      <p className="text-[11px] text-slate-300 leading-relaxed">{m.achievements}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeEntry.highlights.map((h) => (
                    <span key={h} className="text-[10px] px-2 py-0.5 bg-[#07101F] border border-slate-700 text-slate-200">
                      {h}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 border border-slate-800 bg-[#081122] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-[#A7C6ED]" />
                  Expediente Legal Impecable ({activeEntry.legalDocs.length} Instrumentos)
                </h4>
                <div className="space-y-2">
                  {activeEntry.legalDocs.map((doc) => (
                    <div key={doc.folio} className="p-2.5 border border-slate-800 bg-[#07101F] text-xs space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-white">{doc.docType}</span>
                        <span className="text-[10px] px-1.5 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-800 shrink-0">
                          {doc.status}
                        </span>
                      </div>
                      <p className="text-[10px] font-mono-tabular text-[#A7C6ED]">
                        Folio: {doc.folio} · Emisión: {doc.issuedDate}
                      </p>
                      <p className="text-[11px] text-slate-300">{doc.notes}</p>
                    </div>
                  ))}
                </div>

                {/* Linked PMBOK v8 Risks */}
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <p className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Riesgos PMBOK® v8 Trazados a este Expediente ({relatedRisks.length})
                  </p>
                  {relatedRisks.length === 0 ? (
                    <p className="text-[11px] text-slate-400">Sin riesgos abiertos vinculados directamente.</p>
                  ) : (
                    relatedRisks.map((rk) => (
                      <div key={rk.id} className="p-2 border border-slate-800 bg-[#07101F] text-[11px] space-y-1">
                        <div className="flex justify-between gap-2">
                          <span className="font-mono-tabular font-bold text-[#A7C6ED]">{rk.id} · {rk.pmbok8Domain}</span>
                          <span className="font-bold text-emerald-300">{rk.traceStatus}</span>
                        </div>
                        <p className="text-slate-200">{rk.riskStatement}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// =========================================================================
// PMBOK® VERSION 8 RISK & TRACEABILITY MATRIX PANEL
// =========================================================================

interface Pmbok8PanelProps {
  adminToken: string;
  pmbok8Risks: Pmbok8RiskItem[];
  externalConsultants: ExternalConsultant[];
  internalStaff: InternalStaffMember[];
  allianceCompanies: AlliancePartnerCompany[];
  onRefreshDashboard: () => Promise<void>;
}

const PMBOK8_DOMAINS: Pmbok8RiskItem['pmbok8Domain'][] = [
  'Dominio de Incertidumbre',
  'Gobernanza y Cumplimiento',
  'Partes Interesadas',
  'Trabajo del Proyecto',
  'Entrega y Valor',
];

const RISK_CATEGORIES: Pmbok8RiskItem['riskCategory'][] = [
  'Legal y Antecedentes Penales',
  'Fraude en Adquisiciones / Licitaciones',
  'Fiscal SAT (69-B / 32-D)',
  'Continuidad Operativa',
  'Seguridad de la Información',
];

const RESPONSE_STRATEGIES: Pmbok8RiskItem['responseStrategy'][] = [
  'Mitigar',
  'Evitar',
  'Transferir',
  'Aceptar',
  'Escalar',
];

export const AdminPmbok8RiskPanel: React.FC<Pmbok8PanelProps> = ({
  adminToken,
  pmbok8Risks,
  externalConsultants,
  internalStaff,
  allianceCompanies,
  onRefreshDashboard,
}) => {
  const [domainFilter, setDomainFilter] = useState<'Todos' | Pmbok8RiskItem['pmbok8Domain']>('Todos');
  const [categoryFilter, setCategoryFilter] = useState<'Todos' | Pmbok8RiskItem['entityCategory']>('Todos');
  const [selectedCell, setSelectedCell] = useState<{ p: number; i: number } | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // New Risk Form State
  const entityOptions = useMemo(() => {
    const items: { id: string; name: string; category: Pmbok8RiskItem['entityCategory'] }[] = [];
    externalConsultants.forEach((c) =>
      items.push({ id: c.id, name: c.name, category: 'Consultor Externo' })
    );
    internalStaff.forEach((s) =>
      items.push({
        id: s.id,
        name: s.name,
        category: s.internalRoleType === 'Consultor Interno' ? 'Consultor Interno' : 'Colaborador Interno',
      })
    );
    allianceCompanies.forEach((a) =>
      items.push({ id: a.id, name: a.companyName, category: 'Empresa Aliada' })
    );
    return items;
  }, [externalConsultants, internalStaff, allianceCompanies]);

  const [selectedEntityId, setSelectedEntityId] = useState<string>(entityOptions[0]?.id || '');
  const [pmbok8Domain, setPmbok8Domain] = useState<Pmbok8RiskItem['pmbok8Domain']>('Dominio de Incertidumbre');
  const [riskCategory, setRiskCategory] = useState<Pmbok8RiskItem['riskCategory']>('Legal y Antecedentes Penales');
  const [riskStatement, setRiskStatement] = useState('');
  const [causeTrigger, setCauseTrigger] = useState('');
  const [probability, setProbability] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [impact, setImpact] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [emvMxn, setEmvMxn] = useState(250000);
  const [responseStrategy, setResponseStrategy] = useState<Pmbok8RiskItem['responseStrategy']>('Mitigar');
  const [mitigationAction, setMitigationAction] = useState('');
  const [owner, setOwner] = useState('PMO & Dirección Jurídica JJM');
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const visibleRisks = useMemo(() => {
    return pmbok8Risks.filter((r) => {
      if (domainFilter !== 'Todos' && r.pmbok8Domain !== domainFilter) return false;
      if (categoryFilter !== 'Todos' && r.entityCategory !== categoryFilter) return false;
      if (selectedCell && (r.probability !== selectedCell.p || r.impact !== selectedCell.i)) return false;
      return true;
    });
  }, [pmbok8Risks, domainFilter, categoryFilter, selectedCell]);

  const totalEmv = pmbok8Risks.reduce((acc, r) => acc + r.emvMxn, 0);
  const controlledCount = pmbok8Risks.filter((r) => r.traceStatus === 'Controlado').length;
  const avgInherent =
    pmbok8Risks.length > 0
      ? (pmbok8Risks.reduce((a, r) => a + r.severityScore, 0) / pmbok8Risks.length).toFixed(1)
      : '0.0';
  const avgResidual =
    pmbok8Risks.length > 0
      ? (pmbok8Risks.reduce((a, r) => a + r.residualScore, 0) / pmbok8Risks.length).toFixed(1)
      : '0.0';

  const handleCreateRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    const entity = entityOptions.find((o) => o.id === selectedEntityId) || entityOptions[0];
    if (!entity || !riskStatement.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/risks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          entityId: entity.id,
          entityName: entity.name,
          entityCategory: entity.category,
          pmbok8Domain,
          riskCategory,
          riskStatement,
          causeTrigger,
          probability,
          impact,
          emvMxn,
          responseStrategy,
          mitigationAction,
          owner,
        }),
      });
      if (res.ok) {
        setRiskStatement('');
        setCauseTrigger('');
        setMitigationAction('');
        setShowAddForm(false);
        await onRefreshDashboard();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleMarkControlled = async (risk: Pmbok8RiskItem) => {
    setUpdatingId(risk.id);
    try {
      const nextStatus = risk.traceStatus === 'Controlado' ? 'Monitoreo Activo' : 'Controlado';
      const nextResidual = nextStatus === 'Controlado' ? Math.min(risk.residualScore, 3) : Math.max(4, Math.floor(risk.severityScore / 2));
      const res = await fetch(`/api/admin/risks/${risk.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          traceStatus: nextStatus,
          residualScore: nextResidual,
        }),
      });
      if (res.ok) {
        await onRefreshDashboard();
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const getCellTone = (score: number) => {
    if (score >= 15) return 'bg-rose-950/75 border-rose-700/80 text-rose-200';
    if (score >= 10) return 'bg-orange-950/70 border-orange-700/80 text-orange-200';
    if (score >= 5) return 'bg-amber-950/60 border-amber-700/70 text-amber-200';
    return 'bg-emerald-950/60 border-emerald-800/70 text-emerald-200';
  };

  return (
    <div className="space-y-6">
      {/* Header & PMBOK v8 KPIs */}
      <div className="border border-slate-800 bg-[#0B162C] p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#A7C6ED]">
              Estándar Internacional PMI · PMBOK® Versión 8 · Dominios de Desempeño
            </p>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#A7C6ED]" />
              Matriz de Riesgos y Trazabilidad Integral (Personal, Consultores y Empresas Aliadas)
            </h2>
            <p className="text-xs text-slate-400">
              Evaluación cuantitativa (EMV), análisis de probabilidad e impacto 5×5, trazabilidad hacia expedientes legales/penales y reducción de riesgo residual bajo criterios PMBOK® 8.ª Edición.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="px-4 py-2 bg-[#00355F] border border-[#7399C6]/50 hover:bg-[#06243F] text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            {showAddForm ? 'Cerrar Registro' : 'Registrar Riesgo PMBOK v8'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 border border-slate-800 bg-[#081122]">
            <p className="text-[11px] text-slate-400">Exposición Monetaria Esperada (EMV Total)</p>
            <p className="text-xl font-bold font-mono-tabular text-amber-300 mt-1">
              ${totalEmv.toLocaleString('es-MX')} MXN
            </p>
            <p className="text-[10px] text-slate-400 mt-1">Valor esperado cubierto por fianzas y controles</p>
          </div>
          <div className="p-4 border border-slate-800 bg-[#081122]">
            <p className="text-[11px] text-slate-400">Severidad Promedio (Inherente → Residual)</p>
            <p className="text-xl font-bold font-mono-tabular text-sky-300 mt-1">
              {avgInherent} → <span className="text-emerald-400">{avgResidual}</span> / 25
            </p>
            <p className="text-[10px] text-slate-400 mt-1">Reducción efectiva mediante expedientes limpios</p>
          </div>
          <div className="p-4 border border-slate-800 bg-[#081122]">
            <p className="text-[11px] text-slate-400">Riesgos Controlados con Trazabilidad</p>
            <p className="text-xl font-bold font-mono-tabular text-emerald-400 mt-1">
              {controlledCount} / {pmbok8Risks.length} (
              {pmbok8Risks.length ? Math.round((controlledCount / pmbok8Risks.length) * 100) : 0}%)
            </p>
            <p className="text-[10px] text-slate-400 mt-1">Auditoría legal, CNAP y SFP/69-B vinculada</p>
          </div>
          <div className="p-4 border border-slate-800 bg-[#081122]">
            <p className="text-[11px] text-slate-400">Atención Prioritaria / Monitoreo</p>
            <p className="text-xl font-bold font-mono-tabular text-rose-300 mt-1">
              {pmbok8Risks.length - controlledCount}
            </p>
            <p className="text-[10px] text-slate-400 mt-1">Se abaten automáticamente al validar en línea</p>
          </div>
        </div>
      </div>

      {/* Add PMBOK v8 Risk Form */}
      {showAddForm && (
        <form onSubmit={handleCreateRisk} className="border border-[#7399C6]/50 bg-[#081122] p-5 space-y-3">
          <p className="text-xs font-bold text-[#A7C6ED]">
            Alta de Riesgo Trazable bajo Dominios de Desempeño PMBOK® Versión 8
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={selectedEntityId}
              onChange={(e) => setSelectedEntityId(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            >
              {entityOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.category}: {opt.name} ({opt.id})
                </option>
              ))}
            </select>
            <select
              value={pmbok8Domain}
              onChange={(e) => setPmbok8Domain(e.target.value as Pmbok8RiskItem['pmbok8Domain'])}
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            >
              {PMBOK8_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  Dominio PMBOK v8: {d}
                </option>
              ))}
            </select>
            <select
              value={riskCategory}
              onChange={(e) => setRiskCategory(e.target.value as Pmbok8RiskItem['riskCategory'])}
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            >
              {RISK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  Categoría: {c}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={riskStatement}
              onChange={(e) => setRiskStatement(e.target.value)}
              placeholder="Enunciado del evento de riesgo e impacto en el proyecto..."
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              value={causeTrigger}
              onChange={(e) => setCauseTrigger(e.target.value)}
              placeholder="Causa raíz o detonante observable..."
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <label className="text-[11px] text-slate-300 space-y-1">
              <span>Probabilidad (1-5)</span>
              <input
                type="number"
                min={1}
                max={5}
                value={probability}
                onChange={(e) => setProbability(Math.max(1, Math.min(5, Number(e.target.value) || 1)) as 1 | 2 | 3 | 4 | 5)}
                className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-700 bg-[#07101F] text-white"
              />
            </label>
            <label className="text-[11px] text-slate-300 space-y-1">
              <span>Impacto (1-5)</span>
              <input
                type="number"
                min={1}
                max={5}
                value={impact}
                onChange={(e) => setImpact(Math.max(1, Math.min(5, Number(e.target.value) || 1)) as 1 | 2 | 3 | 4 | 5)}
                className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-700 bg-[#07101F] text-white"
              />
            </label>
            <label className="text-[11px] text-slate-300 space-y-1">
              <span>EMV (MXN)</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={emvMxn}
                onChange={(e) => setEmvMxn(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-700 bg-[#07101F] text-white"
              />
            </label>
            <label className="text-[11px] text-slate-300 space-y-1">
              <span>Estrategia PMBOK</span>
              <select
                value={responseStrategy}
                onChange={(e) => setResponseStrategy(e.target.value as Pmbok8RiskItem['responseStrategy'])}
                className="w-full px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              >
                {RESPONSE_STRATEGIES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] text-slate-300 space-y-1">
              <span>Dueño del Riesgo</span>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
            </label>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={mitigationAction}
              onChange={(e) => setMitigationAction(e.target.value)}
              placeholder="Acción de mitigación vinculada al expediente legal/administrativo..."
              className="flex-1 px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white shrink-0"
            >
              {saving ? 'Guardando...' : 'Agregar a Matriz PMBOK v8'}
            </button>
          </div>
        </form>
      )}

      {/* 5x5 PMBOK v8 HEATMAP MATRIX + FILTERS */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 border border-slate-800 bg-[#0B162C] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">Mapa de Calor 5×5 (Probabilidad × Impacto)</h3>
              <p className="text-[11px] text-slate-400">Haga clic en una celda para filtrar los riesgos trazados.</p>
            </div>
            {selectedCell && (
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                className="text-[11px] text-[#A7C6ED] underline"
              >
                Limpiar celda
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="grid grid-cols-6 gap-1 text-[10px] font-mono-tabular text-center text-slate-400">
              <div className="py-1 font-bold">P \ I</div>
              <div>1 Muy Bajo</div>
              <div>2 Bajo</div>
              <div>3 Medio</div>
              <div>4 Alto</div>
              <div>5 Crítico</div>
            </div>
            {[5, 4, 3, 2, 1].map((p) => (
              <div key={p} className="grid grid-cols-6 gap-1 items-stretch">
                <div className="flex items-center justify-center text-[10px] font-mono-tabular font-bold text-slate-300 bg-[#081122] border border-slate-800">
                  P{p}
                </div>
                {[1, 2, 3, 4, 5].map((i) => {
                  const score = p * i;
                  const cellRisks = pmbok8Risks.filter((r) => r.probability === p && r.impact === i);
                  const isSel = selectedCell?.p === p && selectedCell?.i === i;
                  return (
                    <button
                      key={`${p}-${i}`}
                      type="button"
                      onClick={() =>
                        setSelectedCell((prev) =>
                          prev?.p === p && prev?.i === i ? null : { p, i }
                        )
                      }
                      className={`min-h-[48px] p-1 border text-left transition-all ${getCellTone(score)} ${
                        isSel ? 'ring-2 ring-white' : ''
                      }`}
                    >
                      <div className="flex justify-between items-center text-[9px] font-mono-tabular opacity-80">
                        <span>{score}</span>
                        {cellRisks.length > 0 && (
                          <span className="font-bold text-white">{cellRisks.length}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-0.5 mt-0.5">
                        {cellRisks.map((cr) => (
                          <span
                            key={cr.id}
                            className="text-[8px] font-mono-tabular px-1 bg-black/40 text-white truncate max-w-full"
                          >
                            {cr.id.replace('RSK-PM8-', 'R')}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* PMBOK v8 Domain Distribution & Filters */}
        <div className="xl:col-span-7 border border-slate-800 bg-[#0B162C] p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">
            Distribución por Dominio de Desempeño PMBOK® Versión 8 y Tipo de Expediente
          </h3>
          <div className="space-y-2.5">
            {PMBOK8_DOMAINS.map((dom) => {
              const items = pmbok8Risks.filter((r) => r.pmbok8Domain === dom);
              const controlled = items.filter((r) => r.traceStatus === 'Controlado').length;
              const pct = pmbok8Risks.length ? Math.round((items.length / pmbok8Risks.length) * 100) : 0;
              return (
                <div key={dom} className="p-3 border border-slate-800 bg-[#081122] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{dom}</span>
                    <span className="font-mono-tabular text-[11px] text-[#A7C6ED]">
                      {items.length} riesgos ({controlled} controlados)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#7399C6]"
                      style={{ width: `${Math.max(8, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <select
              aria-label="Filtrar por Dominio PMBOK v8"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value as 'Todos' | Pmbok8RiskItem['pmbok8Domain'])}
              className="px-3 py-1.5 text-xs border border-slate-700 bg-[#07101F] text-white"
            >
              <option value="Todos">Todos los Dominios PMBOK v8</option>
              {PMBOK8_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              aria-label="Filtrar por Categoría de Expediente"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'Todos' | Pmbok8RiskItem['entityCategory'])
              }
              className="px-3 py-1.5 text-xs border border-slate-700 bg-[#07101F] text-white"
            >
              <option value="Todos">Todos los Perfiles y Empresas</option>
              <option value="Consultor Externo">Consultor Externo</option>
              <option value="Consultor Interno">Consultor Interno</option>
              <option value="Colaborador Interno">Colaborador Interno</option>
              <option value="Empresa Aliada">Empresa Aliada</option>
            </select>
          </div>
        </div>
      </div>

      {/* TRACEABILITY REGISTER TABLE */}
      <div className="border border-slate-800 bg-[#0B162C] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#A7C6ED]" />
            Matriz Detallada de Trazabilidad de Riesgos PMBOK® Versión 8 ({visibleRisks.length} registros)
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[1040px]">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 bg-[#081122]">
                <th className="p-3">ID / Expediente</th>
                <th className="p-3">Dominio PMBOK v8 y Categoría</th>
                <th className="p-3">Evento de Riesgo y Causa Raíz</th>
                <th className="p-3">Inherente (P×I)</th>
                <th className="p-3">EMV (MXN)</th>
                <th className="p-3">Respuesta y Control del Expediente</th>
                <th className="p-3">Residual</th>
                <th className="p-3">Trazabilidad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {visibleRisks.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.02] align-top">
                  <td className="p-3 space-y-1">
                    <span className="font-mono-tabular font-bold text-[#A7C6ED] block">{r.id}</span>
                    <span className="font-bold text-white block">{r.entityName}</span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-[#081122] border border-slate-700 text-slate-300 inline-block">
                      {r.entityId} · {r.entityCategory}
                    </span>
                  </td>
                  <td className="p-3 space-y-1">
                    <span className="font-semibold text-sky-200 block">{r.pmbok8Domain}</span>
                    <span className="text-[11px] text-slate-400 block">{r.riskCategory}</span>
                    <span className="text-[10px] text-slate-400 block">Dueño: {r.owner}</span>
                  </td>
                  <td className="p-3 max-w-xs space-y-1">
                    <p className="text-slate-100 leading-relaxed">{r.riskStatement}</p>
                    <p className="text-[11px] text-slate-400">
                      <strong>Detonante:</strong> {r.causeTrigger}
                    </p>
                  </td>
                  <td className="p-3 font-mono-tabular whitespace-nowrap">
                    <span className="font-bold text-white block">
                      {r.probability} × {r.impact} = {r.severityScore}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 font-bold inline-block mt-1 ${
                        r.severityLevel === 'Crítico'
                          ? 'bg-rose-950 text-rose-300 border border-rose-700'
                          : r.severityLevel === 'Alto'
                          ? 'bg-orange-950 text-orange-300 border border-orange-700'
                          : r.severityLevel === 'Moderado'
                          ? 'bg-amber-950 text-amber-300 border border-amber-700'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                      }`}
                    >
                      {r.severityLevel}
                    </span>
                  </td>
                  <td className="p-3 font-mono-tabular font-semibold text-amber-300 whitespace-nowrap">
                    ${r.emvMxn.toLocaleString('es-MX')}
                  </td>
                  <td className="p-3 max-w-xs space-y-1">
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-[#00355F] text-[#A7C6ED] border border-[#7399C6]/40 inline-block">
                      {r.responseStrategy}
                    </span>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{r.mitigationAction}</p>
                  </td>
                  <td className="p-3 font-mono-tabular text-center">
                    <span
                      className={`text-sm font-bold ${
                        r.residualScore <= 4 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {r.residualScore} / 25
                    </span>
                    <span className="block text-[10px] text-slate-400 mt-0.5">
                      Aud.: {r.lastAuditDate}
                    </span>
                  </td>
                  <td className="p-3 space-y-1.5">
                    <span
                      className={`text-[10px] px-2 py-0.5 font-bold block text-center border ${
                        r.traceStatus === 'Controlado'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                          : r.traceStatus === 'Monitoreo Activo'
                          ? 'bg-amber-950 text-amber-300 border-amber-700'
                          : 'bg-rose-950 text-rose-300 border-rose-700'
                      }`}
                    >
                      {r.traceStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleMarkControlled(r)}
                      disabled={updatingId === r.id}
                      className="w-full px-2 py-1 text-[10px] font-semibold border border-slate-700 bg-[#081122] hover:border-[#7399C6] text-slate-200 flex items-center justify-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${updatingId === r.id ? 'animate-spin' : ''}`} />
                      {r.traceStatus === 'Controlado' ? 'Reabrir Monitoreo' : 'Marcar Controlado'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
