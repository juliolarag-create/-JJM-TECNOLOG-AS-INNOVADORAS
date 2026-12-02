export type PublicTab =
  | 'quienes-somos'
  | 'productos-servicios'
  | 'alianzas'
  | 'publicaciones'
  | 'contactanos';

export type WorkspaceMode =
  | 'portal'
  | 'julio-lara'
  | 'conferencia-elearning'
  | 'app-movil'
  | 'carrito-contratacion'
  | 'admin';

export interface ConsultantRoleLine {
  role: string;
  count: number;
  hoursPerConsultant: number;
  hourlyRateMxn: number;
}

export interface LicenseConfig {
  licenseType: 'Perpetua / OEM' | 'Suscripción Anual SaaS' | 'Corporativo por Volumen' | 'Educativo / Gobierno';
  quantity: number;
  termMonths: 12 | 24 | 36;
  supportSla24x7: boolean;
}

export interface ConsultingConfig {
  engagementType: 'Diagnóstico Empresarial' | 'Consultoría e Implementación' | 'Diagnóstico + Consultoría Integral';
  orgSize: 'Micro (1-10)' | 'Pequeña (11-50)' | 'Mediana (51-250)' | 'Corporativo (251-1000+)' | 'Sector Público / Multisede';
  consultants: ConsultantRoleLine[];
}

export interface CartLineItem {
  id: string;
  divisionId?: string;
  division: string;
  service: string;
  serviceKind?: 'consultoria' | 'licencia' | 'solucion';
  unitPriceMxn: number;
  quantity: number;
  consultingConfig?: ConsultingConfig;
  licenseConfig?: LicenseConfig;
  satProdServCode?: string;
}

export interface CfdiFiscalData {
  enabled: boolean;
  emitterType: 'Persona Física con Actividad Empresarial (612)' | 'RESICO Persona Física (626)' | 'Persona Moral Régimen General (601)';
  emitterRfc: string;
  emitterName: string;
  emitterCp: string;
  receptorRfc: string;
  receptorName: string;
  receptorCp: string;
  receptorRegimen: string;
  usoCfdi: string;
  formaPago: string;
  metodoPago: 'PUE' | 'PPD';
  exportacion: string;
  applyRetentions: boolean;
  isrRetentionPct: number;
  ivaRetentionPct: number;
  isrRetentionMxn: number;
  ivaRetentionMxn: number;
  uuid?: string;
  satCertNumber?: string;
  digitalSeal?: string;
}

export interface SocialMetricItem {
  label: string;
  value: string;
}

export interface SocialPlatformStat {
  id: string;
  name: string;
  categoryId: string;
  metrics: SocialMetricItem[];
  reach: number;
  impressions: number;
  engagementRate: number;
  clicks: number;
  conversions: number;
  sentimentPositive: number;
  statusNote?: string;
}

export interface SocialCategoryGroup {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  accentColor: string;
  platformsCountLabel: string;
  footerNote?: string;
  platforms: SocialPlatformStat[];
}

export interface TraceabilityGeoPoint {
  region: string;
  network: string;
  segment: 'Estudiantes' | 'Profesionales Independientes' | 'Empresarios' | 'Gobierno';
  ageRange: string;
  incomeTier: string;
  profession: string;
  causeAffinity: string;
  users: number;
  positivePct: number;
  lat: number;
  lng: number;
}

export interface TraceabilityEvent {
  id: string;
  projectCode: string;
  externalId: string;
  publicationId: string;
  publicationTitle: string;
  publishedCount: number;
  pendingCount: number;
  reviewCount: number;
  date: string;
  lastSync: string;
  delayLabel: string;
  connectorsEvaluated: number;
  errors: number;
  retries: number;
  responsible: string;
  aiResponses: number;
  humanResponses: number;
  avgAiResponseSec: number;
  crmProspects: number;
  geoBreakdown: TraceabilityGeoPoint[];
}

export interface PublicPost {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  causeTag: string;
  hashtags: string[];
  author: string;
  publishedAt: string;
  publicLikes: number;
  publicShares: number;
  publicComments: { id: string; author: string; text: string; createdAt: string }[];
}

export interface ContactSubmission {
  id: string;
  type: 'contacto' | 'queja' | 'sugerencia' | 'alianza';
  name: string;
  email: string;
  phone: string;
  organization?: string;
  message: string;
  aiCategory: string;
  aiPriority: 'Alta' | 'Media' | 'Normal';
  aiSentiment: 'Positivo' | 'Neutral' | 'Requiere Atención';
  autoReply: string;
  createdAt: string;
  status: 'Respondido por IA' | 'En Seguimiento' | 'Resuelto';
}

export interface WebAnalyticsState {
  visits: number;
  uniqueVisitors: number;
  interactionRatePct: number;
  avgDwellSeconds: number;
  bounceRatePct: number;
  trafficSources: { source: string; visits: number; conversionPct: number; bouncePct: number }[];
  topSubpages: { path: string; label: string; visits: number; avgDwellSec: number }[];
  visitorGeo: { region: string; city: string; visitors: number; avgTimeSec: number; topInterest: string }[];
}

export interface WhiteboardStroke {
  id: string;
  sessionId: string;
  userName: string;
  color: string;
  width: number;
  tool: 'pen' | 'highlighter' | 'rect' | 'circle' | 'text';
  points: { x: number; y: number }[];
  text?: string;
  timestamp: number;
}

export interface ElearningChatAttachment {
  name: string;
  kind: 'image' | 'video' | 'file';
  mimeType: string;
  dataUrl: string;
  sizeLabel: string;
}

export interface ElearningChatPollOption {
  id: string;
  text: string;
  votes: number;
}

export interface ElearningChatPoll {
  question: string;
  options: ElearningChatPollOption[];
}

export interface ElearningSession {
  id: string;
  title: string;
  certificationCode: string;
  instructor: string;
  activeUsers: number;
  language: string;
  strokes: WhiteboardStroke[];
  messages: {
    id: string;
    sender: string;
    role: string;
    text: string;
    translatedText?: string;
    targetLang?: string;
    linkUrl?: string;
    expressionTag?: string;
    poll?: ElearningChatPoll;
    attachment?: ElearningChatAttachment;
    timestamp: string;
  }[];
}

export interface ServiceOrder {
  id: string;
  folio: string;
  serviceOrderCode?: string;
  clientName: string;
  clientEmail: string;
  company: string;
  items: {
    division: string;
    service: string;
    priceMxn: number;
    details?: string;
    satProdServCode?: string;
  }[];
  paymentScheme: string;
  subtotalMxn?: number;
  discountMxn?: number;
  ivaMxn?: number;
  isrRetentionMxn?: number;
  ivaRetentionMxn?: number;
  totalMxn: number;
  fiscalInvoice?: CfdiFiscalData & {
    uuid: string;
    satCertNumber: string;
    digitalSeal: string;
  };
  createdAt: string;
  status: 'Confirmado' | 'Cotización Formal';
}

export interface CertificateRecord {
  folio: string;
  participantName: string;
  eventName: string;
  role: string;
  hours: number;
  issuedAt: string;
  verificationHash: string;
}

export interface SelfOptimizationRule {
  id: string;
  target: 'Web' | 'Android' | 'iOS' | 'Multiplataforma';
  category: 'Funcional' | 'No Funcional';
  criterion: string;
  diagnosis: string;
  improvement: string;
  impactScore: string;
  applied: boolean;
  createdAt: string;
}

export interface LegalDocumentRef {
  docType: string;
  folio: string;
  status: 'Vigente' | 'Firmado' | 'En Revisión';
  issuedDate: string;
  notes: string;
}

export interface CareerMilestone {
  period: string;
  role: string;
  organization: string;
  achievements: string;
}

export interface OnlineComplianceCheck {
  id: string;
  checkType: string;
  authority: string;
  status: 'Verificado Limpio' | 'Sin Penalizaciones ni Fraude' | 'Pendiente de Consulta';
  folio: string;
  checkedAt: string;
  verificationHash: string;
  summary: string;
}

export interface AdministrativeDossier {
  rfc: string;
  curpOrRegistration: string;
  taxRegime: string;
  socialSecurityOrRegistration: string;
  bankAccountMasked: string;
  insuranceOrBond: string;
  performanceRating: string;
  physicalAddress: string;
}

export interface Pmbok8RiskItem {
  id: string;
  entityId: string;
  entityName: string;
  entityCategory: 'Consultor Externo' | 'Consultor Interno' | 'Colaborador Interno' | 'Empresa Aliada';
  pmbok8Domain:
    | 'Dominio de Incertidumbre'
    | 'Gobernanza y Cumplimiento'
    | 'Partes Interesadas'
    | 'Trabajo del Proyecto'
    | 'Entrega y Valor';
  riskCategory:
    | 'Legal y Antecedentes Penales'
    | 'Fraude en Adquisiciones / Licitaciones'
    | 'Fiscal SAT (69-B / 32-D)'
    | 'Continuidad Operativa'
    | 'Seguridad de la Información';
  riskStatement: string;
  causeTrigger: string;
  probability: 1 | 2 | 3 | 4 | 5;
  impact: 1 | 2 | 3 | 4 | 5;
  severityScore: number;
  severityLevel: 'Bajo' | 'Moderado' | 'Alto' | 'Crítico';
  emvMxn: number;
  responseStrategy: 'Mitigar' | 'Evitar' | 'Transferir' | 'Aceptar' | 'Escalar';
  mitigationAction: string;
  owner: string;
  residualScore: number;
  traceStatus: 'Controlado' | 'Monitoreo Activo' | 'Atención Prioritaria';
  lastAuditDate: string;
}

export interface AdminRoleProfile {
  id: string;
  name: string;
  scope: 'admin_total' | 'solo_mi_perfil_consultor' | 'solo_mi_perfil_interno' | 'solo_mi_alianza' | 'operativo_elearning';
  description: string;
  permissions: string[];
  activeUsersCount: number;
  createdAt: string;
}

export interface ExternalConsultant {
  id: string;
  name: string;
  specialty: string;
  serviceCategory: 'Capacitación' | 'Certificado' | 'Diplomado' | 'Curso' | 'Consultoría' | 'Asesoría';
  offeredServices: string[];
  division: string;
  contractCode: string;
  contractingTerms: {
    modality: string;
    hourlyRateMxn: number;
    paymentTerms: string;
    exclusivityClause: string;
    validity: string;
    deliverables: string;
  };
  cvSummary: string;
  careerHistory?: CareerMilestone[];
  adminDossier?: AdministrativeDossier;
  complianceChecks?: OnlineComplianceCheck[];
  experienceYears: number;
  certifications: string[];
  legalDocs: LegalDocumentRef[];
  username: string;
  passcode: string;
  status: 'Activo' | 'En Proyecto' | 'Disponible';
  email: string;
  phone: string;
}

export interface InternalStaffMember {
  id: string;
  name: string;
  internalRoleType?: 'Consultor Interno' | 'Colaborador Interno';
  position: string;
  department: string;
  assignedProjects: {
    projectCode: string;
    projectName: string;
    functions: string;
    progressPct: number;
  }[];
  contractCode: string;
  contractType: string;
  cvSummary: string;
  careerHistory?: CareerMilestone[];
  adminDossier?: AdministrativeDossier;
  complianceChecks?: OnlineComplianceCheck[];
  legalDocs: LegalDocumentRef[];
  username: string;
  passcode: string;
  email: string;
  phone: string;
}

export interface AllianceProjectTestimonial {
  projectCode: string;
  title: string;
  scope: string;
  status: string;
  clientOrPartnerSpokesperson?: string;
  liveVoiceQuote?: string;
  benefitsObtained?: string[];
  responseLevelLabel?: string;
  responseScore?: number;
  serviceQualityScore?: number;
  serviceQualitySummary?: string;
  userExperienceScore?: number;
  userExperienceNotes?: string;
  recordedAt?: string;
}

export interface AllianceAchievement {
  id: string;
  title: string;
  category:
    | 'Impacto Tecnológico'
    | 'Certificación y Calidad'
    | 'Causa Social'
    | 'Crecimiento Comercial'
    | 'Innovación I+D';
  metricBadge: string;
  impactSummary: string;
  achievedDate: string;
  verifiedBy: string;
}

export interface AlliancePartnerCompany {
  id: string;
  companyName: string;
  rfc: string;
  allianceType: string;
  publicCategory?:
    | 'Tecnológica y Licenciamiento'
    | 'Universidades, Cámaras y Gobierno'
    | 'Fundaciones y Tecnología con Causa';
  allianceSummary?: string;
  publishToPublicPortal?: boolean;
  overallResponseLevelPct?: number;
  overallServiceQualityScore?: number;
  overallUserExperienceScore?: number;
  achievements?: AllianceAchievement[];
  projectsOnBehalfOfFirm: AllianceProjectTestimonial[];
  servicesOffered: string[];
  legalRep: string;
  corporateHistory?: CareerMilestone[];
  adminDossier?: AdministrativeDossier;
  complianceChecks?: OnlineComplianceCheck[];
  legalDocs: LegalDocumentRef[];
  contactEmail: string;
  contactPhone: string;
  status: 'Vigente' | 'En Auditoría';
}

export interface ManagedServiceRecord {
  divisionId: string;
  roman: string;
  title: string;
  basePriceMxn: number;
  deliveryWindow: string;
  leadResponsible: string;
  alliancePartner: string;
  active: boolean;
}

export interface CharityFoundation {
  id: string;
  name: string;
  cause: string;
  rfc: string;
  cluniOrRegistry: string;
  authorizedDonataria: boolean;
  contactEmail: string;
  city: string;
  accumulatedDonationMxn: number;
}

export interface ConferenceEventRecord {
  id: string;
  roomId: string;
  title: string;
  category: 'Curso' | 'Diplomado' | 'Certificación' | 'Conferencia' | 'Capacitación';
  mode: 'En Vivo' | 'Pregrabada' | 'Híbrida';
  date: string;
  schedule: string;
  durationDays: number;
  durationHours: number;
  instructor: string;
  costMxn: number;
  donationPct: number;
  foundationId: string;
  selectedNetworks: string[];
  linkedPublicationId?: string;
  status: 'En Vivo Ahora' | 'Programada' | 'Pregrabada Disponible' | 'Concluida';
  recordingLabel?: string;
  description: string;
}

export interface ParticipantAttendanceEntry {
  conferenceId: string;
  title: string;
  category: string;
  mode: 'En Vivo' | 'Pregrabada' | 'Híbrida';
  date: string;
  verifiedBy: string;
}

export interface RegisteredParticipant {
  id: string;
  name: string;
  roleTitle?: string;
  email: string;
  phone: string;
  website?: string;
  company: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  supervisorName: string;
  supervisorEmail: string;
  wantsCertificate: boolean;
  wantsMobileAlerts: boolean;
  deviceType: 'Web' | 'Android' | 'iOS';
  conferenceId: string;
  accessKey: string;
  passcode: string;
  keyType: 'Uso Único' | 'Periodo Multi-Día';
  keyUsedCount: number;
  validFrom: string;
  validUntil: string;
  frequencyPct: number;
  coursesTakenCount: number;
  attendedEvents: ParticipantAttendanceEntry[];
  certificateFolios: string[];
  onlineNow: boolean;
  cameraEnabled: boolean;
  micEnabled: boolean;
  supervisorNotifiedAt?: string;
  registeredAt: string;
}

export interface ConferenceSurvey {
  id: string;
  conferenceId: string;
  conferenceTitle: string;
  respondentName: string;
  respondentEmail: string;
  respondentRole: 'Asistente' | 'Instructor';
  phase: 'Antes' | 'Durante' | 'Al Término' | 'Seguimiento';
  satisfactionScore: number;
  clarityScore: number;
  platformScore: number;
  recommendationNps: number;
  comments: string;
  createdAt: string;
  sentToSupervisor: boolean;
}

export interface ScientificBoardResult {
  title: string;
  authorOrOrigin: string;
  branch: string;
  canonicalFormula: string;
  variables: {
    symbol: string;
    label: string;
    defaultValue: number;
    unit: string;
    description: string;
  }[];
  stepByStepMovements: {
    stepNumber: number;
    operationTitle: string;
    expressionBefore: string;
    movementExplanation: string;
    expressionAfter: string;
  }[];
  simulationType: 'inclined_cart' | 'curve_plot' | 'production_line' | 'crowd_behavior' | 'geometry_complex';
  simulationSummary: string;
  simulationParams: {
    angleDeg?: number;
    distanceM?: number;
    timeSec?: number;
    massKg?: number;
    coeffA?: number;
    coeffB?: number;
    coeffC?: number;
    amplitude?: number;
    frequency?: number;
    stationsCount?: number;
    agentsCount?: number;
    flowRate?: number;
  };
  chartTitle: string;
  recommendedChartType: 'vertical' | 'horizontal' | 'pie';
  chartReason: string;
  chartData: { label: string; value: number; unit: string }[];
  voiceExplanation: string;
}

export interface VoiceLearningRule {
  id: string;
  sourceTerm: string;
  preferredTranslation: string;
  targetLanguage: string;
  contextNote: string;
  usageCount: number;
  learnedAt: string;
  origin: 'Auto-Aprendizaje IA' | 'Entrenado por Usuario';
}

export interface VoiceChatbotTurnResult {
  replyInSourceLang: string;
  translatedReply: string;
  userTextTranslated: string;
  phoneticGuide: string;
  detectedTopic: string;
  signLanguageGloss: { gloss: string; gestureType: string }[];
  newlyLearnedRule?: VoiceLearningRule | null;
  totalLearnedRules: number;
}

export interface CalibratedVoiceProfile {
  id: string;
  speakerName: string;
  basePitchHz: number;
  cadenceWpm: number;
  timbreLabel: string;
  recommendedGeminiVoice: 'Charon' | 'Fenrir' | 'Puck' | 'Kore' | 'Zephyr';
  styleInstruction: string;
  samplesCount: number;
  calibratedAt: string;
  useUserVoiceClone: boolean;
}

export interface J2MVoiceCorpusItem {
  id: string;
  speakerName: string;
  contextCategory:
    | 'Saludo y Empatía'
    | 'Aclarar Dudas'
    | 'Cuestionamiento Estratégico'
    | 'Reflexión de Valor'
    | 'Concretización y Contratación'
    | 'Experiencia de Usuario y Alianzas';
  phraseText: string;
  measuredPitchHz: number;
  measuredWpm: number;
  timbreLabel: string;
  emotionalTone: string;
  audioDataUrl?: string;
  selfLearnedInsight: string;
  multilingualAdaptations: Record<string, string>;
  recordedAt: string;
}

export interface J2MSelfReasoningRule {
  id: string;
  stage:
    | '1. Aclarar Dudas'
    | '2. Realizar Cuestionamientos'
    | '3. Reflexión de Valor'
    | '4. Concretizar'
    | '5. Contratar'
    | '6. Experiencia -> Alianzas';
  triggerContext: string;
  cognitiveHypothesis: string;
  conversationalStrategy: string;
  evolutionNote: string;
  confidenceScore: number;
  evolvedAt: string;
}



