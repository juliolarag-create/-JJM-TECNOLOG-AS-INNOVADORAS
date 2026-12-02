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
} from 'lucide-react';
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

export const AdminAlliancesPanel: React.FC<GovernanceProps> = ({
  adminToken,
  allianceCompanies,
  onRefreshDashboard,
  onLaunchDirectSession,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [rfc, setRfc] = useState('');
  const [legalRep, setLegalRep] = useState('');
  const [allianceType, setAllianceType] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAddAlliance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !rfc.trim() || !legalRep.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/alliances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ companyName, rfc, legalRep, allianceType, projectTitle }),
      });
      if (res.ok) {
        setCompanyName('');
        setRfc('');
        setLegalRep('');
        setAllianceType('');
        setProjectTitle('');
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
            <Building2 className="w-5 h-5 text-[#A7C6ED]" />
            Empresas Aliadas que Desarrollan Proyectos a Nombre de la Firma y Documentación Legal
          </h2>
          <p className="text-xs text-slate-400">
            Supervise los convenios de alianza, proyectos ejecutados en co-marca JJM, actas constitutivas, CSF SAT y enlace directo en sala.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="px-4 py-2 bg-[#00355F] border border-[#7399C6]/40 hover:bg-[#06243F] text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          {showAdd ? 'Cerrar Alta' : 'Registrar Empresa Aliada'}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAddAlliance} className="border border-[#7399C6]/50 bg-[#081122] p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Razón Social de la Empresa Aliada"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              required
              value={rfc}
              onChange={(e) => setRfc(e.target.value.toUpperCase())}
              placeholder="RFC Corporativo"
              className="px-3 py-2 text-xs font-mono-tabular border border-slate-700 bg-[#07101F] text-white uppercase"
            />
            <input
              type="text"
              required
              value={legalRep}
              onChange={(e) => setLegalRep(e.target.value)}
              placeholder="Representante Legal"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={allianceType}
              onChange={(e) => setAllianceType(e.target.value)}
              placeholder="Tipo de alianza (Tecnológica, Académica, Social)"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="Proyecto a ejecutar a nombre de JJM"
              className="px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white"
            >
              {saving ? 'Registrando...' : 'Guardar Alianza Corporativa'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {allianceCompanies.map((al) => (
          <div key={al.id} className="border border-slate-800 bg-[#0B162C] p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <p className="text-[11px] font-mono-tabular text-[#A7C6ED]">
                  {al.id} · RFC {al.rfc} · Rep. Legal: {al.legalRep}
                </p>
                <h3 className="text-lg font-bold text-white">{al.companyName}</h3>
                <p className="text-xs text-slate-300">{al.allianceType}</p>
              </div>
              {onLaunchDirectSession && (
                <div className="flex flex-wrap gap-2 shrink-0">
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
                    Videoconferencia Alianza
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
                    Sala E-Learning
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-slate-800 bg-[#081122] space-y-2">
                <p className="text-xs font-bold text-[#A7C6ED]">
                  Proyectos Desarrollados a Nombre de la Firma JJM
                </p>
                {al.projectsOnBehalfOfFirm.map((p) => (
                  <div key={p.projectCode} className="p-2.5 border border-slate-800 bg-[#07101F] text-xs space-y-1">
                    <div className="flex justify-between font-mono-tabular">
                      <span className="text-[#A7C6ED] font-bold">{p.projectCode}</span>
                      <span className="text-emerald-400 font-semibold">{p.status}</span>
                    </div>
                    <p className="font-semibold text-white">{p.title}</p>
                    <p className="text-[11px] text-slate-400">{p.scope}</p>
                  </div>
                ))}
              </div>

              <div className="p-4 border border-slate-800 bg-[#081122] space-y-2">
                <p className="text-xs font-bold text-white">
                  Documentación Legal de la Empresa Aliada
                </p>
                {al.legalDocs.map((doc) => (
                  <div key={doc.folio} className="p-2 border border-slate-800 bg-[#07101F] text-[11px]">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-white">{doc.docType}</span>
                      <span className="text-emerald-400 font-semibold">{doc.status}</span>
                    </div>
                    <p className="text-slate-400 font-mono-tabular">
                      {doc.folio} · {doc.issuedDate} · {doc.notes}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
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
