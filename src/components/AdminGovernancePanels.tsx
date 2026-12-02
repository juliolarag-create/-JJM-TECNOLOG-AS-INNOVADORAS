import React, { useState } from 'react';
import {
  Users,
  Briefcase,
  Building2,
  Shield,
  FileText,
  Video,
  GraduationCap,
  Eye,
  EyeOff,
  Plus,
  CheckCircle2,
  Package,
  Award,
  Save,
  Quote,
  Star,
  Clock,
  Sparkles,
  Volume2,
  Square,
  Globe,
} from 'lucide-react';
import { useLanguageCompanion } from '../context/LanguageCompanionContext';
import type {
  AdminRoleProfile,
  AlliancePartnerCompany,
  ExternalConsultant,
  InternalStaffMember,
  ManagedServiceRecord,
} from '../types';
import type { DirectSessionLink } from './ConferenceAndElearning';

interface GovernanceProps {
  adminToken: string;
  roles: AdminRoleProfile[];
  externalConsultants: ExternalConsultant[];
  internalStaff: InternalStaffMember[];
  allianceCompanies: AlliancePartnerCompany[];
  managedServices: ManagedServiceRecord[];
  onRefreshDashboard: () => Promise<void>;
  onLaunchDirectSession?: (link: DirectSessionLink) => void;
}

const SERVICE_CATEGORIES: ExternalConsultant['serviceCategory'][] = [
  'Capacitación',
  'Certificado',
  'Diplomado',
  'Curso',
  'Consultoría',
  'Asesoría',
];

export const AdminRolesPanel: React.FC<{
  adminToken: string;
  roles: AdminRoleProfile[];
  onRefresh: () => Promise<void>;
}> = ({ adminToken, roles, onRefresh }) => {
  const [name, setName] = useState('');
  const [scope, setScope] = useState<AdminRoleProfile['scope']>('solo_mi_perfil_consultor');
  const [description, setDescription] = useState('');
  const [permsText, setPermsText] = useState(
    'Acceso exclusivo a su perfil, Ver contrato y tarifa, Conectar a Videoconferencia y E-Learning'
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name,
          scope,
          description,
          permissions: permsText.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      if (res.ok) {
        setName('');
        setDescription('');
        setFeedback('Rol y perfil de permisos registrado correctamente.');
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border border-slate-800 bg-[#0B162C] p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Shield className="w-5 h-5 text-[#A7C6ED]" />
          <div>
            <h2 className="text-base font-bold text-white">
              Perfiles, Roles y Matriz de Acceso Ejecutivo (Internos y Externos)
            </h2>
            <p className="text-xs text-slate-400">
              Defina roles de Dirección, Consultores Externos con acceso exclusivo a su perfil, Personal Interno y Empresas Aliadas.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((r) => (
            <div key={r.id} className="p-4 border border-slate-800 bg-[#081122] space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono-tabular font-bold text-[#A7C6ED]">
                    {r.id} · {r.scope}
                  </span>
                  <h3 className="text-sm font-bold text-white">{r.name}</h3>
                </div>
                <span className="text-[11px] font-mono-tabular px-2 py-0.5 bg-[#00355F] text-sky-200 border border-[#7399C6]/30 shrink-0">
                  {r.activeUsersCount} usuarios
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{r.description}</p>
              <div className="space-y-1 pt-1">
                {r.permissions.map((perm) => (
                  <p key={perm} className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    {perm}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Role Form */}
      <form onSubmit={handleCreateRole} className="border border-slate-800 bg-[#0B162C] p-5 space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#A7C6ED]" />
          Dar de Alta Nuevo Rol / Perfil en el Sistema
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del Rol (ej. Coordinador Académico)"
            className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
          />
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as AdminRoleProfile['scope'])}
            className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
          >
            <option value="solo_mi_perfil_consultor">Consultor Externo (Solo su Perfil)</option>
            <option value="solo_mi_perfil_interno">Personal Interno (Proyectos Asignados)</option>
            <option value="solo_mi_alianza">Empresa Aliada (Solo su Alianza)</option>
            <option value="operativo_elearning">Instructor E-Learning / Videoconferencia</option>
            <option value="admin_total">Administrador General</option>
          </select>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción operativa del perfil..."
            className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
          />
        </div>
        <input
          type="text"
          value={permsText}
          onChange={(e) => setPermsText(e.target.value)}
          placeholder="Permisos separados por coma"
          className="w-full px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
        />
        <div className="flex items-center justify-between gap-3">
          {feedback ? (
            <span className="text-xs text-emerald-300">{feedback}</span>
          ) : (
            <span className="text-[11px] text-slate-400">
              Los nuevos roles se sincronizan con la matriz de permisos de acceso inmediato.
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-[#00355F] border border-[#7399C6]/40 hover:bg-[#06243F] text-xs font-semibold text-white"
          >
            {saving ? 'Guardando...' : 'Crear Rol Ejecutivo'}
          </button>
        </div>
      </form>
    </div>
  );
};

export const AdminConsultantsPanel: React.FC<GovernanceProps> = ({
  adminToken,
  externalConsultants,
  onRefreshDashboard,
  onLaunchDirectSession,
}) => {
  const [selectedId, setSelectedId] = useState<string>(externalConsultants[0]?.id || '');
  const [filterCat, setFilterCat] = useState<string>('Todos');
  const [showPassMap, setShowPassMap] = useState<Record<string, boolean>>({});
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Consultant Form
  const [newName, setNewName] = useState('');
  const [newSpec, setNewSpec] = useState('');
  const [newCat, setNewCat] = useState<ExternalConsultant['serviceCategory']>('Capacitación');
  const [newServices, setNewServices] = useState('');
  const [newRate, setNewRate] = useState(1450);
  const [newUser, setNewUser] = useState('');
  const [newPass, setNewPass] = useState('');
  const [saving, setSaving] = useState(false);

  const visibleList = externalConsultants.filter(
    (c) => filterCat === 'Todos' || c.serviceCategory === filterCat
  );
  const activeCons =
    externalConsultants.find((c) => c.id === selectedId) || visibleList[0] || externalConsultants[0];

  const handleAddConsultant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newUser.trim() || newPass.trim().length < 6) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/consultants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name: newName,
          specialty: newSpec,
          serviceCategory: newCat,
          offeredServices: newServices.split(',').map((s) => s.trim()).filter(Boolean),
          hourlyRateMxn: newRate,
          username: newUser,
          passcode: newPass,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setNewName('');
        setNewSpec('');
        setNewServices('');
        setNewUser('');
        setNewPass('');
        setShowAddForm(false);
        if (d.consultant?.id) setSelectedId(d.consultant.id);
        await onRefreshDashboard();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Filter by Service Type */}
      <div className="border border-slate-800 bg-[#0B162C] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white">
            Consultores Externos: Servicios, Contratos, CV, Documentación Legal y Acceso Exclusivo
          </h2>
          <p className="text-xs text-slate-400">
            Seleccione un consultor para inspeccionar si ofrece Capacitación, Certificado, Diplomado, Curso, Consultoría o Asesoría, su contrato y sus credenciales con acceso exclusivo a su perfil.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="px-4 py-2 bg-[#00355F] border border-[#7399C6]/40 hover:bg-[#06243F] text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          {showAddForm ? 'Cerrar Alta de Consultor' : 'Alta de Consultor Externo'}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddConsultant} className="border border-[#7399C6]/50 bg-[#081122] p-5 space-y-3">
          <p className="text-xs font-bold text-[#A7C6ED]">
            Registrar Consultor Externo + Contrato + Credencial Exclusiva de Perfil
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nombre completo del consultor"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as ExternalConsultant['serviceCategory'])}
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            >
              {SERVICE_CATEGORIES.map((sc) => (
                <option key={sc} value={sc}>
                  Tipo de Servicio: {sc}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={400}
              value={newRate}
              onChange={(e) => setNewRate(Number(e.target.value) || 1200)}
              placeholder="Costo Hora-Hombre (MXN)"
              className="px-3 py-2 text-xs font-mono-tabular border border-slate-700 bg-[#07101F] text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newSpec}
              onChange={(e) => setNewSpec(e.target.value)}
              placeholder="Especialidad principal (ej. ISO 27002 / CMMI DEV/5)"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              value={newServices}
              onChange={(e) => setNewServices(e.target.value)}
              placeholder="Servicios que imparte (separados por coma)"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newUser}
              onChange={(e) => setNewUser(e.target.value)}
              placeholder="Usuario exclusivo (ej. r.castro)"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              required
              minLength={6}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Contraseña exclusiva (mín. 6 car.)"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white"
            >
              {saving ? 'Registrando...' : 'Guardar Consultor y Contrato'}
            </button>
          </div>
        </form>
      )}

      {/* Service Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {['Todos', ...SERVICE_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
              filterCat === cat
                ? 'bg-[#00355F] text-white border-[#7399C6]'
                : 'bg-[#0B162C] text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Roster (4 cols) */}
        <div className="lg:col-span-4 space-y-2.5">
          {visibleList.map((c) => {
            const selected = activeCons?.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full p-4 text-left border transition-colors space-y-1.5 ${
                  selected
                    ? 'border-[#7399C6] bg-[#00355F]'
                    : 'border-slate-800 bg-[#0B162C] hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-tabular font-bold text-[#A7C6ED]">
                    {c.serviceCategory} · {c.contractCode}
                  </span>
                  <span className="text-emerald-300 font-semibold">{c.status}</span>
                </div>
                <p className="text-sm font-bold text-white">{c.name}</p>
                <p className="text-xs text-slate-300 line-clamp-2">{c.specialty}</p>
                <p className="text-[11px] font-mono-tabular text-sky-200">
                  ${c.contractingTerms.hourlyRateMxn.toLocaleString('es-MX')} MXN / hora-hombre
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Consultant Complete Profile (8 cols) */}
        {activeCons && (
          <div className="lg:col-span-8 border border-slate-800 bg-[#0B162C] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#A7C6ED]">
                  <span className="font-bold">{activeCons.serviceCategory}</span>
                  <span>·</span>
                  <span>{activeCons.division}</span>
                </div>
                <h3 className="text-xl font-bold text-white">{activeCons.name}</h3>
                <p className="text-xs text-slate-300">
                  {activeCons.specialty} · {activeCons.experienceYears} años de experiencia · {activeCons.email}
                </p>
              </div>

              {onLaunchDirectSession && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchDirectSession({
                        mode: 'conferencia',
                        recipientName: activeCons.name,
                        recipientRole: `Consultor Externo (${activeCons.serviceCategory})`,
                        topic: activeCons.offeredServices[0],
                      })
                    }
                    className="px-3 py-2 bg-[#00355F] border border-[#7399C6]/50 hover:bg-[#06243F] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <Video className="w-3.5 h-3.5 text-[#A7C6ED]" />
                    Videoconferencia
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchDirectSession({
                        mode: 'elearning',
                        recipientName: activeCons.name,
                        recipientRole: `Consultor Externo (${activeCons.serviceCategory})`,
                        topic: activeCons.offeredServices[0],
                      })
                    }
                    className="px-3 py-2 bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    Aula E-Learning
                  </button>
                </div>
              )}
            </div>

            {/* Services Offered + Exclusive Access Credentials */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-slate-800 bg-[#081122] space-y-2">
                <p className="text-xs font-bold text-[#A7C6ED] uppercase tracking-wider">
                  Servicios que Ofrece ({activeCons.serviceCategory})
                </p>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  {activeCons.offeredServices.map((srv) => (
                    <li key={srv} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{srv}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 border border-[#7399C6]/40 bg-[#081122] space-y-2.5">
                <p className="text-xs font-bold text-[#A7C6ED] uppercase tracking-wider">
                  Credenciales de Acceso Exclusivo a su Perfil
                </p>
                <p className="text-[11px] text-slate-400">
                  Este usuario solo visualiza su propio perfil, contrato, servicios asignados y sala de capacitación.
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-[#07101F] border border-slate-700">
                    <span className="block text-[10px] text-slate-400">Usuario</span>
                    <span className="font-mono-tabular font-bold text-white">{activeCons.username}</span>
                  </div>
                  <div className="p-2 bg-[#07101F] border border-slate-700 flex items-center justify-between gap-1">
                    <div>
                      <span className="block text-[10px] text-slate-400">Contraseña</span>
                      <span className="font-mono-tabular font-bold text-sky-300">
                        {showPassMap[activeCons.id] ? activeCons.passcode : '••••••••••'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setShowPassMap((p) => ({ ...p, [activeCons.id]: !p[activeCons.id] }))
                      }
                      aria-label="Ver u ocultar contraseña del consultor"
                      className="text-slate-400 hover:text-white p-1"
                    >
                      {showPassMap[activeCons.id] ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Contract & Contracting Terms */}
            <div className="p-4 border border-slate-800 bg-[#081122] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#A7C6ED]" />
                  Características de Contratación y Contrato ({activeCons.contractCode})
                </span>
                <span className="text-xs font-mono-tabular font-bold text-emerald-400">
                  ${activeCons.contractingTerms.hourlyRateMxn.toLocaleString('es-MX')} MXN / hora-hombre
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <p className="text-slate-300">
                  <strong className="text-white">Modalidad:</strong> {activeCons.contractingTerms.modality}
                </p>
                <p className="text-slate-300">
                  <strong className="text-white">Vigencia:</strong> {activeCons.contractingTerms.validity}
                </p>
                <p className="text-slate-300">
                  <strong className="text-white">Esquema de Pago:</strong> {activeCons.contractingTerms.paymentTerms}
                </p>
                <p className="text-slate-300">
                  <strong className="text-white">Exclusividad:</strong> {activeCons.contractingTerms.exclusivityClause}
                </p>
                <p className="sm:col-span-2 text-slate-300">
                  <strong className="text-white">Entregables Pactados:</strong>{' '}
                  {activeCons.contractingTerms.deliverables}
                </p>
              </div>
            </div>

            {/* CV & Legal Documentation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-slate-800 bg-[#081122] space-y-2">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#A7C6ED]" />
                  Currículum (CV) y Certificaciones
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">{activeCons.cvSummary}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeCons.certifications.map((cert) => (
                    <span
                      key={cert}
                      className="text-[10px] px-2 py-0.5 border border-slate-700 bg-[#07101F] text-sky-200"
                    >
                      {cert}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 border border-slate-800 bg-[#081122] space-y-2">
                <p className="text-xs font-bold text-white">Documentación Legal Externa</p>
                <div className="space-y-2">
                  {activeCons.legalDocs.map((doc) => (
                    <div key={doc.folio} className="p-2 border border-slate-800 bg-[#07101F] text-[11px]">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-white">{doc.docType}</span>
                        <span className="text-emerald-400 font-semibold shrink-0">{doc.status}</span>
                      </div>
                      <p className="text-slate-400 font-mono-tabular">
                        Folio: {doc.folio} · {doc.issuedDate} · {doc.notes}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const AdminInternalStaffPanel: React.FC<GovernanceProps> = ({
  adminToken,
  internalStaff,
  onRefreshDashboard,
  onLaunchDirectSession,
}) => {
  const [showPass, setShowPass] = useState<Record<string, boolean>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('');
  const [projectName, setProjectName] = useState('');
  const [functions, setFunctions] = useState('');
  const [username, setUsername] = useState('');
  const [passcode, setPasscode] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !position.trim() || !username.trim() || passcode.length < 6) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ name, position, department, projectName, functions, username, passcode }),
      });
      if (res.ok) {
        setName('');
        setPosition('');
        setDepartment('');
        setProjectName('');
        setFunctions('');
        setUsername('');
        setPasscode('');
        setShowAdd(false);
        await onRefreshDashboard();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="border border-slate-800 bg-[#0B162C] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[#A7C6ED]" />
            Personal Interno Contratado, Proyectos Asignados, CV y Documentación Legal
          </h2>
          <p className="text-xs text-slate-400">
            Control integral del equipo de planta contratado por JJM, actividades por proyecto y comunicación directa vía Videoconferencia / E-Learning.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="px-4 py-2 bg-[#00355F] border border-[#7399C6]/40 hover:bg-[#06243F] text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          {showAdd ? 'Cerrar Alta' : 'Alta de Personal Interno'}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAddStaff} className="border border-[#7399C6]/50 bg-[#081122] p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre completo"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              required
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="Puesto / Rol interno"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Área / División asignada"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Proyecto asignado dentro de la firma"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              value={functions}
              onChange={(e) => setFunctions(e.target.value)}
              placeholder="Funciones y actividades determinadas en el proyecto"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Usuario interno"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              required
              minLength={6}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Contraseña (mín. 6 car.)"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white"
            >
              {saving ? 'Guardando...' : 'Registrar Colaborador'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {internalStaff.map((s) => (
          <div key={s.id} className="border border-slate-800 bg-[#0B162C] p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <p className="text-[11px] font-mono-tabular text-[#A7C6ED]">
                  {s.id} · Contrato {s.contractCode} · {s.department}
                </p>
                <h3 className="text-lg font-bold text-white">{s.name}</h3>
                <p className="text-xs text-slate-300">
                  {s.position} · {s.contractType}
                </p>
              </div>
              {onLaunchDirectSession && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchDirectSession({
                        mode: 'conferencia',
                        recipientName: s.name,
                        recipientRole: `Personal Interno · ${s.position}`,
                        topic: s.assignedProjects[0]?.projectName,
                      })
                    }
                    className="px-3 py-2 bg-[#00355F] border border-[#7399C6]/40 hover:bg-[#06243F] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <Video className="w-3.5 h-3.5 text-[#A7C6ED]" />
                    Videoconferencia
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchDirectSession({
                        mode: 'elearning',
                        recipientName: s.name,
                        recipientRole: `Personal Interno · ${s.position}`,
                        topic: s.assignedProjects[0]?.projectName,
                      })
                    }
                    className="px-3 py-2 bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    E-Learning
                  </button>
                </div>
              )}
            </div>

            {/* Assigned Projects & Functions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {s.assignedProjects.map((pr) => (
                <div key={pr.projectCode} className="p-3.5 border border-slate-800 bg-[#081122] space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-mono-tabular font-bold text-[#A7C6ED]">{pr.projectCode}</span>
                    <span className="font-mono-tabular text-emerald-400 font-bold">{pr.progressPct}%</span>
                  </div>
                  <p className="text-xs font-bold text-white">{pr.projectName}</p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    <strong>Funciones:</strong> {pr.functions}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 border border-slate-800 bg-[#081122] space-y-1">
                <p className="font-bold text-white">Currículum (CV)</p>
                <p className="text-[11px] text-slate-300 leading-relaxed">{s.cvSummary}</p>
              </div>
              <div className="p-3 border border-slate-800 bg-[#081122] space-y-1.5">
                <p className="font-bold text-white">Documentación Legal Interna</p>
                {s.legalDocs.map((doc) => (
                  <p key={doc.folio} className="text-[11px] text-slate-300">
                    • <strong className="text-white">{doc.docType}</strong> ({doc.folio}) ·{' '}
                    <span className="text-emerald-400">{doc.status}</span>
                  </p>
                ))}
              </div>
              <div className="p-3 border border-slate-800 bg-[#081122] space-y-1.5">
                <p className="font-bold text-[#A7C6ED]">Acceso Usuario Interno</p>
                <p className="font-mono-tabular text-white">Usuario: {s.username}</p>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-sky-300">
                    Clave: {showPass[s.id] ? s.passcode : '••••••••'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => ({ ...p, [s.id]: !p[s.id] }))}
                    className="text-slate-400 hover:text-white"
                  >
                    {showPass[s.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const PUBLIC_ALLIANCE_CATEGORIES: NonNullable<AlliancePartnerCompany['publicCategory']>[] = [
  'Tecnológica y Licenciamiento',
  'Universidades, Cámaras y Gobierno',
  'Fundaciones y Tecnología con Causa',
];

const ACHIEVEMENT_CATEGORIES = [
  'Impacto Tecnológico',
  'Certificación y Calidad',
  'Causa Social',
  'Crecimiento Comercial',
  'Innovación I+D',
] as const;

export const AdminAlliancesPanel: React.FC<GovernanceProps> = ({
  adminToken,
  allianceCompanies,
  onRefreshDashboard,
  onLaunchDirectSession,
}) => {
  const { speakNaturally, stopSpeaking, isBotSpeaking } = useLanguageCompanion();
  const [speakingProjectId, setSpeakingProjectId] = useState<string | null>(null);
  const [panelFeedback, setPanelFeedback] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [rfc, setRfc] = useState('');
  const [legalRep, setLegalRep] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [allianceType, setAllianceType] = useState('');
  const [publicCategory, setPublicCategory] =
    useState<NonNullable<AlliancePartnerCompany['publicCategory']>>('Tecnológica y Licenciamiento');
  const [servicesOfferedText, setServicesOfferedText] = useState('');
  const [allianceSummary, setAllianceSummary] = useState('');
  const [publishToPublicPortal, setPublishToPublicPortal] = useState(true);

  const [projectTitle, setProjectTitle] = useState('');
  const [projectScope, setProjectScope] = useState('');
  const [spokesperson, setSpokesperson] = useState('');
  const [liveVoiceQuote, setLiveVoiceQuote] = useState('');
  const [benefitsObtained, setBenefitsObtained] = useState('');
  const [responseScore, setResponseScore] = useState(98);
  const [responseLevelLabel, setResponseLevelLabel] = useState('Respuesta Inmediata (< 15 min · 98% SLA)');
  const [serviceQualityScore, setServiceQualityScore] = useState(4.9);
  const [serviceQualitySummary, setServiceQualitySummary] = useState('');
  const [userExperienceScore, setUserExperienceScore] = useState(4.9);
  const [userExperienceNotes, setUserExperienceNotes] = useState('');

  const [achievementTitle, setAchievementTitle] = useState('');
  const [achievementCategory, setAchievementCategory] =
    useState<(typeof ACHIEVEMENT_CATEGORIES)[number]>('Impacto Tecnológico');
  const [achievementMetric, setAchievementMetric] = useState('');
  const [achievementSummary, setAchievementSummary] = useState('');
  const [saving, setSaving] = useState(false);

  const [openProjectFormFor, setOpenProjectFormFor] = useState<string | null>(null);
  const [projTitleDraft, setProjTitleDraft] = useState('');
  const [projScopeDraft, setProjScopeDraft] = useState('');
  const [projSpokespersonDraft, setProjSpokespersonDraft] = useState('');
  const [projQuoteDraft, setProjQuoteDraft] = useState('');
  const [projBenefitsDraft, setProjBenefitsDraft] = useState('');
  const [projRespScoreDraft, setProjRespScoreDraft] = useState(98);
  const [projRespLabelDraft, setProjRespLabelDraft] = useState('Respuesta Prioritaria (< 15 min)');
  const [projQualityScoreDraft, setProjQualityScoreDraft] = useState(4.9);
  const [projQualitySummaryDraft, setProjQualitySummaryDraft] = useState('');
  const [projUxScoreDraft, setProjUxScoreDraft] = useState(4.9);
  const [projUxNotesDraft, setProjUxNotesDraft] = useState('');
  const [savingProject, setSavingProject] = useState(false);

  const [openAchievementFormFor, setOpenAchievementFormFor] = useState<string | null>(null);
  const [logroTitleDraft, setLogroTitleDraft] = useState('');
  const [logroCategoryDraft, setLogroCategoryDraft] =
    useState<(typeof ACHIEVEMENT_CATEGORIES)[number]>('Impacto Tecnológico');
  const [logroMetricDraft, setLogroMetricDraft] = useState('');
  const [logroSummaryDraft, setLogroSummaryDraft] = useState('');
  const [logroVerifiedByDraft, setLogroVerifiedByDraft] = useState('Dirección Estratégica JJM');
  const [savingAchievement, setSavingAchievement] = useState(false);

  const [togglingVisibilityId, setTogglingVisibilityId] = useState<string | null>(null);

  const publishedCount = allianceCompanies.filter((a) => a.publishToPublicPortal !== false).length;
  const totalAchievements = allianceCompanies.reduce((sum, a) => sum + (a.achievements?.length || 0), 0);
  const totalProjects = allianceCompanies.reduce((sum, a) => sum + a.projectsOnBehalfOfFirm.length, 0);
  const avgSla =
    allianceCompanies.length > 0
      ? Math.round(
          allianceCompanies.reduce((sum, a) => sum + (a.overallResponseLevelPct ?? 98), 0) /
            allianceCompanies.length
        )
      : 98;
  const avgQuality =
    allianceCompanies.length > 0
      ? (
          allianceCompanies.reduce((sum, a) => sum + (a.overallServiceQualityScore ?? 4.9), 0) /
          allianceCompanies.length
        ).toFixed(2)
      : '4.90';

  const handlePlayVivaVoz = async (
    key: string,
    quote: string,
    speaker: string,
    company: string,
    respPct: number,
    quality: number,
    ux: number
  ) => {
    if (speakingProjectId === key && isBotSpeaking) {
      stopSpeaking();
      setSpeakingProjectId(null);
      return;
    }
    setSpeakingProjectId(key);
    const narration = `Testimonio de viva voz de ${speaker}, representando a ${company}. "${quote}". Nivel de respuesta reportado: ${respPct} por ciento. Calidad de servicio: ${quality} de 5 puntos. Experiencia de usuario: ${ux} de 5 puntos.`;
    await speakNaturally(narration, 'Español (México)', 'es-MX');
    setSpeakingProjectId(null);
  };

  const handleAddAlliance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !rfc.trim() || !legalRep.trim()) return;
    setSaving(true);
    setPanelFeedback(null);
    try {
      const res = await fetch('/api/admin/alliances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          companyName,
          rfc,
          legalRep,
          contactEmail,
          allianceType,
          publicCategory,
          servicesOffered: servicesOfferedText,
          allianceSummary,
          publishToPublicPortal,
          projectTitle,
          projectScope,
          spokesperson,
          liveVoiceQuote,
          benefitsObtained,
          responseScore,
          responseLevelLabel,
          serviceQualityScore,
          serviceQualitySummary,
          userExperienceScore,
          userExperienceNotes,
          achievementTitle,
          achievementCategory,
          achievementMetric,
          achievementSummary,
        }),
      });
      if (res.ok) {
        setCompanyName('');
        setRfc('');
        setLegalRep('');
        setContactEmail('');
        setAllianceType('');
        setServicesOfferedText('');
        setAllianceSummary('');
        setProjectTitle('');
        setProjectScope('');
        setSpokesperson('');
        setLiveVoiceQuote('');
        setBenefitsObtained('');
        setServiceQualitySummary('');
        setUserExperienceNotes('');
        setAchievementTitle('');
        setAchievementMetric('');
        setAchievementSummary('');
        setShowAdd(false);
        setPanelFeedback(
          publishToPublicPortal
            ? 'Alianza, expediente de proyecto de viva voz y logro registrados y publicados en la pestaña pública "Alianzas".'
            : 'Alianza, expediente de proyecto y logro registrados en el expediente interno administrativo.'
        );
        await onRefreshDashboard();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublicVisibility = async (al: AlliancePartnerCompany) => {
    setTogglingVisibilityId(al.id);
    setPanelFeedback(null);
    try {
      const nextVisible = al.publishToPublicPortal === false;
      const res = await fetch(`/api/admin/alliances/${al.id}/visibility`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ publishToPublicPortal: nextVisible }),
      });
      if (res.ok) {
        setPanelFeedback(
          nextVisible
            ? `${al.companyName} ahora es visible para el público en la pestaña "Alianzas".`
            : `${al.companyName} fue ocultada de la vista pública y permanece solo en Admin.`
        );
        await onRefreshDashboard();
      }
    } finally {
      setTogglingVisibilityId(null);
    }
  };

  const handleAddProjectTestimonial = async (e: React.FormEvent, allianceId: string) => {
    e.preventDefault();
    if (!projTitleDraft.trim() || !projQuoteDraft.trim()) return;
    setSavingProject(true);
    setPanelFeedback(null);
    try {
      const res = await fetch(`/api/admin/alliances/${allianceId}/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          title: projTitleDraft,
          scope: projScopeDraft,
          clientOrPartnerSpokesperson: projSpokespersonDraft,
          liveVoiceQuote: projQuoteDraft,
          benefitsObtained: projBenefitsDraft,
          responseScore: projRespScoreDraft,
          responseLevelLabel: projRespLabelDraft,
          serviceQualityScore: projQualityScoreDraft,
          serviceQualitySummary: projQualitySummaryDraft,
          userExperienceScore: projUxScoreDraft,
          userExperienceNotes: projUxNotesDraft,
        }),
      });
      if (res.ok) {
        setProjTitleDraft('');
        setProjScopeDraft('');
        setProjSpokespersonDraft('');
        setProjQuoteDraft('');
        setProjBenefitsDraft('');
        setProjQualitySummaryDraft('');
        setProjUxNotesDraft('');
        setOpenProjectFormFor(null);
        setPanelFeedback('Proyecto y testimonio "De Viva Voz" integrados al expediente y sincronizados con la pestaña Alianzas.');
        await onRefreshDashboard();
      }
    } finally {
      setSavingProject(false);
    }
  };

  const handleAddAchievement = async (e: React.FormEvent, allianceId: string) => {
    e.preventDefault();
    if (!logroTitleDraft.trim() || !logroSummaryDraft.trim()) return;
    setSavingAchievement(true);
    setPanelFeedback(null);
    try {
      const res = await fetch(`/api/admin/alliances/${allianceId}/achievements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          title: logroTitleDraft,
          category: logroCategoryDraft,
          metricBadge: logroMetricDraft,
          impactSummary: logroSummaryDraft,
          verifiedBy: logroVerifiedByDraft,
        }),
      });
      if (res.ok) {
        setLogroTitleDraft('');
        setLogroMetricDraft('');
        setLogroSummaryDraft('');
        setOpenAchievementFormFor(null);
        setPanelFeedback('Nuevo logro verificado guardado en el expediente y publicado en el portal Alianzas.');
        await onRefreshDashboard();
      }
    } finally {
      setSavingAchievement(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="border border-slate-800 bg-[#0B162C] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#A7C6ED]" />
            Módulo de Alianzas, Logros y Expedientes de Proyectos de Viva Voz
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Dé de alta alianzas estratégicas, registre sus logros verificados y documente de viva voz en cada proyecto los beneficios, niveles de respuesta, calidad de servicio y experiencia de usuario. Todo se sincroniza en tiempo real con la pestaña pública "Alianzas".
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="px-4 py-2.5 bg-[#00355F] border border-[#7399C6]/50 hover:bg-[#06243F] text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showAdd ? 'Cerrar Registro' : 'Alta de Alianza, Logro y Viva Voz'}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="border border-slate-800 bg-[#081122] p-4">
          <p className="text-[11px] text-slate-400">Alianzas Activas / Expedientes</p>
          <p className="text-2xl font-bold font-mono-tabular text-white mt-1">
            {allianceCompanies.length}{' '}
            <span className="text-xs font-normal text-sky-300">({totalProjects} proyectos)</span>
          </p>
        </div>
        <div className="border border-slate-800 bg-[#081122] p-4">
          <p className="text-[11px] text-slate-400">Visibles en Pestaña Pública "Alianzas"</p>
          <p className="text-2xl font-bold font-mono-tabular text-emerald-400 mt-1">
            {publishedCount} / {allianceCompanies.length}
          </p>
        </div>
        <div className="border border-slate-800 bg-[#081122] p-4">
          <p className="text-[11px] text-slate-400">Logros Verificados Registrados</p>
          <p className="text-2xl font-bold font-mono-tabular text-amber-300 mt-1">{totalAchievements}</p>
        </div>
        <div className="border border-slate-800 bg-[#081122] p-4">
          <p className="text-[11px] text-slate-400">Promedio SLA y Calidad Global</p>
          <p className="text-2xl font-bold font-mono-tabular text-sky-300 mt-1">
            {avgSla}% <span className="text-xs font-normal text-slate-300">· {avgQuality}/5.0</span>
          </p>
        </div>
      </div>

      {panelFeedback && (
        <div className="p-3 border border-emerald-500/40 bg-emerald-950/30 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{panelFeedback}</span>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleAddAlliance} className="border border-[#7399C6]/50 bg-[#081122] p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#A7C6ED]" />
              Nueva Alianza Estratégica + Proyecto de Viva Voz + Logro
            </h3>
            <label className="flex items-center gap-2 text-xs text-emerald-300 cursor-pointer">
              <input
                type="checkbox"
                checked={publishToPublicPortal}
                onChange={(e) => setPublishToPublicPortal(e.target.checked)}
                className="accent-emerald-500"
              />
              Publicar inmediatamente en la pestaña pública "Alianzas"
            </label>
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A7C6ED]">
              1. Datos Institucionales y Clasificación Pública
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Razón Social de la Alianza *"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
              <input
                type="text"
                required
                value={rfc}
                onChange={(e) => setRfc(e.target.value.toUpperCase())}
                placeholder="RFC Corporativo *"
                className="px-3 py-2 text-xs font-mono-tabular border border-slate-700 bg-[#07101F] text-white uppercase"
              />
              <input
                type="text"
                required
                value={legalRep}
                onChange={(e) => setLegalRep(e.target.value)}
                placeholder="Representante Legal *"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Correo de enlace institucional"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                aria-label="Categoría Pública de Alianza"
                value={publicCategory}
                onChange={(e) =>
                  setPublicCategory(e.target.value as NonNullable<AlliancePartnerCompany['publicCategory']>)
                }
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              >
                {PUBLIC_ALLIANCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    Categoría Pública: {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={allianceType}
                onChange={(e) => setAllianceType(e.target.value)}
                placeholder="Subtipo / Especialidad (ej. Ciberseguridad Cloud)"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
              <input
                type="text"
                value={servicesOfferedText}
                onChange={(e) => setServicesOfferedText(e.target.value)}
                placeholder="Servicios ofrecidos (separados por coma)"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
            </div>

            <textarea
              rows={2}
              value={allianceSummary}
              onChange={(e) => setAllianceSummary(e.target.value)}
              placeholder="Resumen público de la alianza (propósito estratégico y valor para clientes JJM)..."
              className="w-full px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              2. Expediente Inicial de Proyecto y Declaración "De Viva Voz"
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="Título del Proyecto con la Firma JJM"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
              <input
                type="text"
                value={projectScope}
                onChange={(e) => setProjectScope(e.target.value)}
                placeholder="Alcance operativo del proyecto"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
              <input
                type="text"
                value={spokesperson}
                onChange={(e) => setSpokesperson(e.target.value)}
                placeholder="Vocero que declara de viva voz (Nombre y Cargo)"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
            </div>
            <textarea
              rows={2}
              value={liveVoiceQuote}
              onChange={(e) => setLiveVoiceQuote(e.target.value)}
              placeholder='Testimonio "De Viva Voz" (relato directo sobre beneficios obtenidos, respuesta, calidad y experiencia con JJM)...'
              className="w-full px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              value={benefitsObtained}
              onChange={(e) => setBenefitsObtained(e.target.value)}
              placeholder="Beneficios obtenidos (separe cada beneficio con punto y coma ; )"
              className="w-full px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 border border-slate-800 bg-[#07101F] space-y-2">
                <label className="text-[11px] text-slate-300 block">
                  Nivel de Respuesta SLA ({responseScore}%)
                </label>
                <input
                  type="range"
                  min={60}
                  max={100}
                  value={responseScore}
                  onChange={(e) => setResponseScore(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
                <input
                  type="text"
                  value={responseLevelLabel}
                  onChange={(e) => setResponseLevelLabel(e.target.value)}
                  placeholder="Etiqueta de respuesta"
                  className="w-full px-2.5 py-1.5 text-[11px] border border-slate-700 bg-[#0B162C] text-white"
                />
              </div>

              <div className="p-3 border border-slate-800 bg-[#07101F] space-y-2">
                <label className="text-[11px] text-slate-300 block">
                  Calidad del Servicio ({serviceQualityScore.toFixed(1)} / 5.0)
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step={0.1}
                  value={serviceQualityScore}
                  onChange={(e) => setServiceQualityScore(Number(e.target.value))}
                  className="w-full px-2.5 py-1 text-xs border border-slate-700 bg-[#0B162C] text-white"
                />
                <input
                  type="text"
                  value={serviceQualitySummary}
                  onChange={(e) => setServiceQualitySummary(e.target.value)}
                  placeholder="Evaluación de calidad técnica y entregables"
                  className="w-full px-2.5 py-1.5 text-[11px] border border-slate-700 bg-[#0B162C] text-white"
                />
              </div>

              <div className="p-3 border border-slate-800 bg-[#07101F] space-y-2">
                <label className="text-[11px] text-slate-300 block">
                  Experiencia de Usuario UX ({userExperienceScore.toFixed(1)} / 5.0)
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step={0.1}
                  value={userExperienceScore}
                  onChange={(e) => setUserExperienceScore(Number(e.target.value))}
                  className="w-full px-2.5 py-1 text-xs border border-slate-700 bg-[#0B162C] text-white"
                />
                <input
                  type="text"
                  value={userExperienceNotes}
                  onChange={(e) => setUserExperienceNotes(e.target.value)}
                  placeholder="Notas de experiencia de usuario / interacción"
                  className="w-full px-2.5 py-1.5 text-[11px] border border-slate-700 bg-[#0B162C] text-white"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              3. Logro Verificado Inicial de la Alianza (Opcional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={achievementTitle}
                onChange={(e) => setAchievementTitle(e.target.value)}
                placeholder="Título del Logro (ej. Cero Brechas en 12 Meses)"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
              <select
                aria-label="Categoría del Logro"
                value={achievementCategory}
                onChange={(e) =>
                  setAchievementCategory(e.target.value as (typeof ACHIEVEMENT_CATEGORIES)[number])
                }
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              >
                {ACHIEVEMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={achievementMetric}
                onChange={(e) => setAchievementMetric(e.target.value)}
                placeholder="Indicador Clave (ej. +340% Velocidad / 40 Becas)"
                className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={achievementSummary}
                onChange={(e) => setAchievementSummary(e.target.value)}
                placeholder="Descripción verificada del impacto del logro..."
                className="flex-1 px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
              />
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Guardando Expediente...' : 'Guardar Alianza, Logro y Viva Voz'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-6">
        {allianceCompanies.map((al) => {
          const isPublic = al.publishToPublicPortal !== false;
          const isAddingProj = openProjectFormFor === al.id;
          const isAddingLogro = openAchievementFormFor === al.id;
          return (
            <div key={al.id} className="border border-slate-800 bg-[#0B162C] p-5 space-y-5">
              <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono-tabular text-[#A7C6ED] font-semibold">
                      {al.id} · RFC {al.rfc}
                    </span>
                    <span className="px-2 py-0.5 bg-[#00355F] text-sky-200 border border-[#7399C6]/40">
                      {al.publicCategory || 'Tecnológica y Licenciamiento'}
                    </span>
                    <span
                      className={`px-2 py-0.5 border font-semibold ${
                        isPublic
                          ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {isPublic ? 'Publicado en Pestaña Alianzas' : 'Solo Interno (Oculto al Público)'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{al.companyName}</h3>
                  <p className="text-xs text-slate-300">
                    {al.allianceType} · Rep. Legal: <span className="text-white font-medium">{al.legalRep}</span>
                  </p>
                  {al.allianceSummary && (
                    <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">{al.allianceSummary}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={togglingVisibilityId === al.id}
                    onClick={() => void handleTogglePublicVisibility(al)}
                    className={`px-3 py-2 text-xs font-semibold border inline-flex items-center gap-1.5 ${
                      isPublic
                        ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                        : 'border-slate-700 bg-[#081122] text-slate-300 hover:text-white'
                    }`}
                  >
                    {isPublic ? <Globe className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {isPublic ? 'Visible en Portal Alianzas' : 'Publicar en Alianzas'}
                  </button>
                  {onLaunchDirectSession && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchDirectSession({
                            mode: 'conferencia',
                            recipientName: al.companyName,
                            recipientRole: `Empresa Aliada · Rep. ${al.legalRep}`,
                            topic: al.projectsOnBehalfOfFirm[0]?.title,
                          })
                        }
                        className="px-3 py-2 bg-[#00355F] border border-[#7399C6]/40 hover:bg-[#06243F] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                      >
                        <Video className="w-3.5 h-3.5 text-[#A7C6ED]" />
                        Videoconferencia
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchDirectSession({
                            mode: 'elearning',
                            recipientName: al.companyName,
                            recipientRole: 'Mesa Conjunta E-Learning',
                            topic: al.servicesOffered[0],
                          })
                        }
                        className="px-3 py-2 bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        E-Learning
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#081122] border border-slate-800 p-3.5">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-sky-400 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase">Nivel de Respuesta</p>
                    <p className="text-sm font-bold font-mono-tabular text-white">
                      {al.overallResponseLevelPct ?? 98}% SLA Cumplido
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Star className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase">Calidad del Servicio</p>
                    <p className="text-sm font-bold font-mono-tabular text-white">
                      {(al.overallServiceQualityScore ?? 4.9).toFixed(2)} / 5.00
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase">Experiencia de Usuario</p>
                    <p className="text-sm font-bold font-mono-tabular text-white">
                      {(al.overallUserExperienceScore ?? 4.9).toFixed(2)} / 5.00
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase mb-1">Servicios Integrados</p>
                  <p className="text-[11px] text-slate-200 line-clamp-2">
                    {al.servicesOffered.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="border border-slate-800 bg-[#081122] p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#A7C6ED] flex items-center gap-1.5">
                      <Quote className="w-4 h-4" />
                      Expediente de Proyectos y Testimonios "De Viva Voz" ({al.projectsOnBehalfOfFirm.length})
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Cada proyecto documenta de viva voz los beneficios obtenidos, nivel de respuesta, calidad de servicio y experiencia de usuario.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenProjectFormFor(isAddingProj ? null : al.id)}
                    className="px-3 py-1.5 bg-[#00355F] border border-[#7399C6]/40 hover:bg-[#06243F] text-[11px] font-semibold text-white inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isAddingProj ? 'Cancelar Proyecto' : 'Agregar Proyecto de Viva Voz'}
                  </button>
                </div>

                {isAddingProj && (
                  <form
                    onSubmit={(e) => void handleAddProjectTestimonial(e, al.id)}
                    className="border border-sky-500/40 bg-[#07101F] p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        required
                        value={projTitleDraft}
                        onChange={(e) => setProjTitleDraft(e.target.value)}
                        placeholder="Nombre del Proyecto *"
                        className="px-3 py-2 text-xs border border-slate-700 bg-[#0B162C] text-white"
                      />
                      <input
                        type="text"
                        value={projScopeDraft}
                        onChange={(e) => setProjScopeDraft(e.target.value)}
                        placeholder="Alcance operativo"
                        className="px-3 py-2 text-xs border border-slate-700 bg-[#0B162C] text-white"
                      />
                      <input
                        type="text"
                        value={projSpokespersonDraft}
                        onChange={(e) => setProjSpokespersonDraft(e.target.value)}
                        placeholder="Vocero (Nombre y Puesto)"
                        className="px-3 py-2 text-xs border border-slate-700 bg-[#0B162C] text-white"
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={projQuoteDraft}
                      onChange={(e) => setProjQuoteDraft(e.target.value)}
                      placeholder='Testimonio de Viva Voz * (¿Qué beneficios, rapidez de respuesta, calidad y experiencia obtuvieron al trabajar con JJM?)...'
                      className="w-full px-3 py-2 text-xs border border-slate-700 bg-[#0B162C] text-white"
                    />
                    <input
                      type="text"
                      value={projBenefitsDraft}
                      onChange={(e) => setProjBenefitsDraft(e.target.value)}
                      placeholder="Beneficios obtenidos separados por punto y coma (ej. Ahorro del 35% en costos; Cero incidencias)"
                      className="w-full px-3 py-2 text-xs border border-slate-700 bg-[#0B162C] text-white"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Nivel de Respuesta % / Etiqueta</label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={60}
                            max={100}
                            value={projRespScoreDraft}
                            onChange={(e) => setProjRespScoreDraft(Number(e.target.value))}
                            className="w-20 px-2 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                          />
                          <input
                            type="text"
                            value={projRespLabelDraft}
                            onChange={(e) => setProjRespLabelDraft(e.target.value)}
                            className="flex-1 px-2 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Calidad Servicio (1-5) y Detalle</label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={1}
                            max={5}
                            step={0.1}
                            value={projQualityScoreDraft}
                            onChange={(e) => setProjQualityScoreDraft(Number(e.target.value))}
                            className="w-16 px-2 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                          />
                          <input
                            type="text"
                            value={projQualitySummaryDraft}
                            onChange={(e) => setProjQualitySummaryDraft(e.target.value)}
                            placeholder="Resumen calidad"
                            className="flex-1 px-2 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Experiencia UX (1-5) y Notas</label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={1}
                            max={5}
                            step={0.1}
                            value={projUxScoreDraft}
                            onChange={(e) => setProjUxScoreDraft(Number(e.target.value))}
                            className="w-16 px-2 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                          />
                          <input
                            type="text"
                            value={projUxNotesDraft}
                            onChange={(e) => setProjUxNotesDraft(e.target.value)}
                            placeholder="Notas experiencia usuario"
                            className="flex-1 px-2 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingProject}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white"
                      >
                        {savingProject ? 'Registrando...' : 'Guardar Proyecto de Viva Voz en Expediente'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {al.projectsOnBehalfOfFirm.map((p) => {
                    const voiceKey = `${al.id}-${p.projectCode}`;
                    const isPlayingThis = speakingProjectId === voiceKey && isBotSpeaking;
                    const respScore = p.responseScore ?? al.overallResponseLevelPct ?? 98;
                    const qualScore = p.serviceQualityScore ?? al.overallServiceQualityScore ?? 4.9;
                    const uxScore = p.userExperienceScore ?? al.overallUserExperienceScore ?? 4.9;
                    return (
                      <div key={p.projectCode} className="p-4 border border-slate-800 bg-[#07101F] space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular">
                              <span className="text-[#A7C6ED] font-bold">{p.projectCode}</span>
                              <span className="text-emerald-400 font-semibold">{p.status}</span>
                              {p.recordedAt && <span className="text-slate-500">· Expediente {p.recordedAt}</span>}
                            </div>
                            <h4 className="text-sm font-bold text-white mt-0.5">{p.title}</h4>
                            <p className="text-[11px] text-slate-400">{p.scope}</p>
                          </div>
                          {p.liveVoiceQuote && (
                            <button
                              type="button"
                              onClick={() =>
                                void handlePlayVivaVoz(
                                  voiceKey,
                                  p.liveVoiceQuote || '',
                                  p.clientOrPartnerSpokesperson || al.legalRep,
                                  al.companyName,
                                  respScore,
                                  qualScore,
                                  uxScore
                                )
                              }
                              className={`px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1.5 border shrink-0 ${
                                isPlayingThis
                                  ? 'bg-rose-900/50 border-rose-500/50 text-rose-200'
                                  : 'bg-[#00355F] border-[#7399C6]/50 text-white hover:bg-[#06243F]'
                              }`}
                            >
                              {isPlayingThis ? <Square className="w-3 h-3" /> : <Volume2 className="w-3.5 h-3.5 text-[#A7C6ED]" />}
                              {isPlayingThis ? 'Detener Voz' : 'Escuchar de Viva Voz'}
                            </button>
                          )}
                        </div>

                        {p.liveVoiceQuote && (
                          <div className="p-3 bg-[#0B162C] border-l-2 border-[#7399C6] space-y-1">
                            <p className="text-xs italic text-slate-100 leading-relaxed">
                              “{p.liveVoiceQuote}”
                            </p>
                            <p className="text-[11px] font-semibold text-[#A7C6ED]">
                              — {p.clientOrPartnerSpokesperson || al.legalRep}
                            </p>
                          </div>
                        )}

                        {Array.isArray(p.benefitsObtained) && p.benefitsObtained.length > 0 && (
                          <div className="space-y-1">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                              Beneficios Obtenidos al Interactuar con JJM
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                              {p.benefitsObtained.map((ben, bIdx) => (
                                <div key={bIdx} className="text-[11px] text-slate-200 flex items-start gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                  <span>{ben}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                          <div className="p-2.5 border border-slate-800 bg-[#081122]">
                            <p className="text-[10px] text-sky-300 font-semibold uppercase">
                              Nivel de Respuesta · {respScore}%
                            </p>
                            <p className="text-[11px] text-slate-300 mt-0.5">
                              {p.responseLevelLabel || 'Respuesta ejecutiva en SLA'}
                            </p>
                          </div>
                          <div className="p-2.5 border border-slate-800 bg-[#081122]">
                            <p className="text-[10px] text-amber-300 font-semibold uppercase">
                              Calidad de Servicio · {qualScore.toFixed(1)}/5.0
                            </p>
                            <p className="text-[11px] text-slate-300 mt-0.5">
                              {p.serviceQualitySummary || 'Entrega bajo estándares certificados'}
                            </p>
                          </div>
                          <div className="p-2.5 border border-slate-800 bg-[#081122]">
                            <p className="text-[10px] text-emerald-300 font-semibold uppercase">
                              Experiencia de Usuario · {uxScore.toFixed(1)}/5.0
                            </p>
                            <p className="text-[11px] text-slate-300 mt-0.5">
                              {p.userExperienceNotes || 'Comunicación continua y satisfactoria'}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 border border-slate-800 bg-[#081122] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Award className="w-4 h-4" />
                      Logros Verificados de la Alianza ({al.achievements?.length || 0})
                    </p>
                    <button
                      type="button"
                      onClick={() => setOpenAchievementFormFor(isAddingLogro ? null : al.id)}
                      className="px-2.5 py-1 bg-amber-600/20 border border-amber-500/40 text-[11px] font-semibold text-amber-200 hover:bg-amber-600/30 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      {isAddingLogro ? 'Cerrar' : 'Registrar Logro'}
                    </button>
                  </div>

                  {isAddingLogro && (
                    <form
                      onSubmit={(e) => void handleAddAchievement(e, al.id)}
                      className="p-3 border border-amber-500/40 bg-[#07101F] space-y-2"
                    >
                      <input
                        type="text"
                        required
                        value={logroTitleDraft}
                        onChange={(e) => setLogroTitleDraft(e.target.value)}
                        placeholder="Título del Logro *"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          aria-label="Categoría del logro"
                          value={logroCategoryDraft}
                          onChange={(e) =>
                            setLogroCategoryDraft(e.target.value as (typeof ACHIEVEMENT_CATEGORIES)[number])
                          }
                          className="px-2.5 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                        >
                          {ACHIEVEMENT_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={logroMetricDraft}
                          onChange={(e) => setLogroMetricDraft(e.target.value)}
                          placeholder="Métrica / Badge (ej. 100% SLA)"
                          className="px-2.5 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={logroSummaryDraft}
                        onChange={(e) => setLogroSummaryDraft(e.target.value)}
                        placeholder="Resumen del impacto y resultado alcanzado *"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={logroVerifiedByDraft}
                          onChange={(e) => setLogroVerifiedByDraft(e.target.value)}
                          placeholder="Verificado por"
                          className="flex-1 px-2.5 py-1.5 text-xs border border-slate-700 bg-[#0B162C] text-white"
                        />
                        <button
                          type="submit"
                          disabled={savingAchievement}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white"
                        >
                          {savingAchievement ? 'Guardando...' : 'Guardar Logro'}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2">
                    {(al.achievements || []).map((logro) => (
                      <div key={logro.id} className="p-2.5 border border-slate-800 bg-[#07101F] space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{logro.title}</span>
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            {logro.metricBadge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">{logro.impactSummary}</p>
                        <p className="text-[10px] text-slate-500 font-mono-tabular">
                          {logro.category} · {logro.achievedDate} · Validó: {logro.verifiedBy}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 border border-slate-800 bg-[#081122] space-y-2">
                  <p className="text-xs font-bold text-white">
                    Documentación Legal de la Empresa Aliada
                  </p>
                  {al.legalDocs.map((doc) => (
                    <div key={doc.folio} className="p-2.5 border border-slate-800 bg-[#07101F] text-[11px]">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-white">{doc.docType}</span>
                        <span className="text-emerald-400 font-semibold">{doc.status}</span>
                      </div>
                      <p className="text-slate-400 font-mono-tabular mt-0.5">
                        {doc.folio} · {doc.issuedDate} · {doc.notes}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AdminManagedServicesPanel: React.FC<{
  adminToken: string;
  managedServices: ManagedServiceRecord[];
  onRefresh: () => Promise<void>;
}> = ({ adminToken, managedServices, onRefresh }) => {
  const [editing, setEditing] = useState<Record<string, { price: number; lead: string; alliance: string }>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  const handleSave = async (srv: ManagedServiceRecord) => {
    const draft = editing[srv.divisionId];
    const res = await fetch(`/api/admin/services/${srv.divisionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        basePriceMxn: draft?.price ?? srv.basePriceMxn,
        leadResponsible: draft?.lead ?? srv.leadResponsible,
        alliancePartner: draft?.alliance ?? srv.alliancePartner,
        active: srv.active,
      }),
    });
    if (res.ok) {
      setSavedId(srv.divisionId);
      await onRefresh();
    }
  };

  return (
    <div className="border border-slate-800 bg-[#0B162C] p-5 space-y-4">
      <div className="border-b border-slate-800 pb-3">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Package className="w-5 h-5 text-[#A7C6ED]" />
          Administración de Productos y Servicios (14 Divisiones Corporativas)
        </h2>
        <p className="text-xs text-slate-400">
          Asigne responsables internos/externos, empresas aliadas ejecutoras y tarifas base de cada división comercial.
        </p>
      </div>

      <div className="space-y-2.5">
        {managedServices.map((srv) => {
          const draft = editing[srv.divisionId];
          return (
            <div
              key={srv.divisionId}
              className="p-3.5 border border-slate-800 bg-[#081122] grid grid-cols-1 lg:grid-cols-12 gap-3 items-center text-xs"
            >
              <div className="lg:col-span-4">
                <p className="text-[10px] font-mono-tabular text-[#A7C6ED]">
                  División {srv.roman}. · {srv.deliveryWindow}
                </p>
                <p className="font-bold text-white">{srv.title}</p>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[10px] text-slate-400">Tarifa Base (MXN)</label>
                <input
                  type="number"
                  value={draft?.price ?? srv.basePriceMxn}
                  onChange={(e) =>
                    setEditing((p) => ({
                      ...p,
                      [srv.divisionId]: {
                        price: Number(e.target.value) || srv.basePriceMxn,
                        lead: p[srv.divisionId]?.lead ?? srv.leadResponsible,
                        alliance: p[srv.divisionId]?.alliance ?? srv.alliancePartner,
                      },
                    }))
                  }
                  className="w-full px-2 py-1.5 font-mono-tabular border border-slate-700 bg-[#07101F] text-white"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[10px] text-slate-400">Responsable</label>
                <input
                  type="text"
                  value={draft?.lead ?? srv.leadResponsible}
                  onChange={(e) =>
                    setEditing((p) => ({
                      ...p,
                      [srv.divisionId]: {
                        price: p[srv.divisionId]?.price ?? srv.basePriceMxn,
                        lead: e.target.value,
                        alliance: p[srv.divisionId]?.alliance ?? srv.alliancePartner,
                      },
                    }))
                  }
                  className="w-full px-2 py-1.5 border border-slate-700 bg-[#07101F] text-white"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[10px] text-slate-400">Alianza / Ejecución</label>
                <input
                  type="text"
                  value={draft?.alliance ?? srv.alliancePartner}
                  onChange={(e) =>
                    setEditing((p) => ({
                      ...p,
                      [srv.divisionId]: {
                        price: p[srv.divisionId]?.price ?? srv.basePriceMxn,
                        lead: p[srv.divisionId]?.lead ?? srv.leadResponsible,
                        alliance: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-2 py-1.5 border border-slate-700 bg-[#07101F] text-white"
                />
              </div>
              <div className="lg:col-span-2 flex items-center justify-end gap-2">
                {savedId === srv.divisionId && (
                  <span className="text-[10px] text-emerald-400">Guardado</span>
                )}
                <button
                  type="button"
                  onClick={() => void handleSave(srv)}
                  className="px-3 py-1.5 bg-[#00355F] hover:bg-[#06243F] text-white font-semibold inline-flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  Actualizar
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* Scoped Exclusive View when a Consultant or Internal Employee logs in with their credentials */
export const ScopedUserExclusiveProfileView: React.FC<{
  consultant?: ExternalConsultant | null;
  internalStaff?: InternalStaffMember | null;
  onLaunchDirectSession?: (link: DirectSessionLink) => void;
  onLogout: () => void;
}> = ({ consultant, internalStaff, onLaunchDirectSession, onLogout }) => {
  if (consultant) {
    return (
      <div className="min-h-screen bg-[#07101F] text-white py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="border border-[#7399C6]/50 bg-[#0B162C] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono-tabular text-[#A7C6ED] uppercase tracking-wider">
                Perfil Exclusivo de Consultor Externo · Acceso Restringido
              </p>
              <h1 className="text-2xl font-bold text-white mt-1">{consultant.name}</h1>
              <p className="text-xs text-slate-300">
                {consultant.serviceCategory} · {consultant.specialty} · Contrato {consultant.contractCode}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {onLaunchDirectSession && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchDirectSession({
                        mode: 'elearning',
                        recipientName: consultant.name,
                        recipientRole: `Consultor (${consultant.serviceCategory})`,
                        topic: consultant.offeredServices[0],
                      })
                    }
                    className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <GraduationCap className="w-4 h-4" />
                    Abrir Aula E-Learning
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchDirectSession({
                        mode: 'conferencia',
                        recipientName: consultant.name,
                        recipientRole: `Consultor (${consultant.serviceCategory})`,
                        topic: consultant.offeredServices[0],
                      })
                    }
                    className="px-3.5 py-2 bg-[#00355F] border border-[#7399C6]/40 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <Video className="w-4 h-4 text-[#A7C6ED]" />
                    Videoconferencia
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="px-3.5 py-2 border border-slate-700 text-xs text-slate-300 hover:text-white"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="border border-slate-800 bg-[#0B162C] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#A7C6ED]">
                Mis Servicios Asignados ({consultant.serviceCategory})
              </h2>
              <ul className="space-y-2 text-xs text-slate-200">
                {consultant.offeredServices.map((s) => (
                  <li key={s} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-slate-800 bg-[#0B162C] p-5 space-y-2 text-xs">
              <h2 className="text-sm font-bold text-[#A7C6ED]">
                Mi Contrato y Condiciones ({consultant.contractCode})
              </h2>
              <p>
                <strong>Tarifa Hora-Hombre:</strong>{' '}
                <span className="font-mono-tabular text-emerald-400 font-bold">
                  ${consultant.contractingTerms.hourlyRateMxn.toLocaleString('es-MX')} MXN
                </span>
              </p>
              <p><strong>Modalidad:</strong> {consultant.contractingTerms.modality}</p>
              <p><strong>Pago:</strong> {consultant.contractingTerms.paymentTerms}</p>
              <p><strong>Vigencia:</strong> {consultant.contractingTerms.validity}</p>
              <p><strong>Entregables:</strong> {consultant.contractingTerms.deliverables}</p>
            </div>
          </div>

          <div className="border border-slate-800 bg-[#0B162C] p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">Mi Currículum, Trayectoria y Documentación Legal</h2>
            <p className="text-xs text-slate-300">{consultant.cvSummary}</p>
            {consultant.careerHistory && consultant.careerHistory.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {consultant.careerHistory.map((m, idx) => (
                  <div key={idx} className="p-3 border border-slate-800 bg-[#081122] text-xs space-y-1">
                    <span className="text-[10px] font-mono-tabular text-[#A7C6ED]">{m.period}</span>
                    <p className="font-bold text-white">{m.role}</p>
                    <p className="text-[11px] text-sky-200">{m.organization}</p>
                    <p className="text-[11px] text-slate-300">{m.achievements}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {consultant.legalDocs.map((doc) => (
                <div key={doc.folio} className="p-3 border border-slate-800 bg-[#081122] text-xs">
                  <div className="flex justify-between font-bold">
                    <span className="text-white">{doc.docType}</span>
                    <span className="text-emerald-400">{doc.status}</span>
                  </div>
                  <p className="text-[11px] font-mono-tabular text-slate-400 mt-1">
                    {doc.folio} · {doc.issuedDate} · {doc.notes}
                  </p>
                </div>
              ))}
            </div>
            {consultant.complianceChecks && consultant.complianceChecks.length > 0 && (
              <div className="pt-2 space-y-2">
                <h3 className="text-xs font-bold text-emerald-300">Validación de Cumplimiento y No Antecedentes Penales</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {consultant.complianceChecks.map((chk) => (
                    <div key={chk.id} className="p-3 border border-emerald-800/50 bg-[#081122] text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-white">{chk.checkType}</span>
                        <span className="text-emerald-300 font-bold shrink-0">{chk.status}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">Folio: {chk.folio} · {chk.checkedAt}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (internalStaff) {
    return (
      <div className="min-h-screen bg-[#07101F] text-white py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="border border-[#7399C6]/50 bg-[#0B162C] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono-tabular text-[#A7C6ED] uppercase tracking-wider">
                Expediente Exclusivo ({internalStaff.internalRoleType || 'Personal Interno'}) · JJM Tecnologías Innovadoras
              </p>
              <h1 className="text-2xl font-bold text-white mt-1">{internalStaff.name}</h1>
              <p className="text-xs text-slate-300">
                {internalStaff.position} · {internalStaff.department}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 border border-slate-700 text-xs text-slate-300 hover:text-white self-start"
            >
              Cerrar Sesión
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {internalStaff.assignedProjects.map((pr) => (
              <div key={pr.projectCode} className="border border-slate-800 bg-[#0B162C] p-5 space-y-2 text-xs">
                <div className="flex justify-between font-mono-tabular">
                  <span className="font-bold text-[#A7C6ED]">{pr.projectCode}</span>
                  <span className="font-bold text-emerald-400">{pr.progressPct}%</span>
                </div>
                <h3 className="text-sm font-bold text-white">{pr.projectName}</h3>
                <p className="text-slate-300">{pr.functions}</p>
              </div>
            ))}
          </div>

          <div className="border border-slate-800 bg-[#0B162C] p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-white">Mi Trayectoria, Expediente Legal y Validación</h2>
            <p className="text-slate-300">{internalStaff.cvSummary}</p>
            {internalStaff.complianceChecks && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {internalStaff.complianceChecks.map((chk) => (
                  <div key={chk.id} className="p-3 border border-slate-800 bg-[#081122]">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-white">{chk.checkType}</span>
                      <span className="text-emerald-300 font-bold">{chk.status}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Folio: {chk.folio} · {chk.checkedAt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
