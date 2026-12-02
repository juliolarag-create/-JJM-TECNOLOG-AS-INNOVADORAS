import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart2,
  BarChart3,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Hand,
  HeartHandshake,
  Image as ImageIcon,
  KeyRound,
  Link2,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Monitor,
  Paperclip,
  PlayCircle,
  Plus,
  Presentation,
  Radio,
  Search,
  Send,
  Smile,
  Smartphone,
  Square,
  Tv,
  Upload,
  UserCheck,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { ELEARNING_STUDIO_URL } from '../data/jjmCatalog';
import { ScientificWhiteboardAndSim } from './ScientificWhiteboardAndSim';
import { VoiceTranslatorChatbot } from './VoiceTranslatorChatbot';
import { SignLanguageInterpreterBox } from './SignLanguageInterpreterBox';
import { useLanguageCompanion } from '../context/LanguageCompanionContext';
import type {
  CertificateRecord,
  CharityFoundation,
  ConferenceEventRecord,
  ConferenceSurvey,
  ElearningChatAttachment,
  ElearningChatPoll,
  ElearningSession,
  RegisteredParticipant,
  WhiteboardStroke,
} from '../types';

const CAPACITY_TIERS = [
  { label: '2 – 50 Ejecutivos (Sala Directa)', count: 24, nodes: 1 },
  { label: '500 – 5,000 Corporativo', count: 2840, nodes: 4 },
  { label: '25,000 Congreso Multi-Región', count: 24610, nodes: 16 },
  { label: '100,000 Transmisión Global Ultra-Escala', count: 98420, nodes: 64 },
];

const PRESET_BACKGROUNDS = [
  { id: 'studio', label: 'Auditorio JJM Oficial', url: ELEARNING_STUDIO_URL, css: 'bg-[#0B162C]' },
  { id: 'executive', label: 'Sala Ejecutiva Azul', url: '', css: 'bg-gradient-to-br from-[#00223E] via-[#00355F] to-[#0B162C]' },
  { id: 'tech', label: 'Centro Innovación I+D', url: '', css: 'bg-gradient-to-br from-[#071021] via-[#0F294A] to-[#0E7490]' },
  { id: 'clean', label: 'Fondo Neutro Corporativo', url: '', css: 'bg-gradient-to-br from-slate-800 to-slate-950' },
];

const REACTION_BUTTONS = [
  { id: 'aplausos', emoji: '👏', label: 'Aplausos' },
  { id: 'corazon', emoji: '❤️', label: 'Aprecio' },
  { id: 'acuerdo', emoji: '👍', label: 'De Acuerdo' },
  { id: 'mano', emoji: '✋', label: 'Mano Levantada' },
];

const WHATSAPP_EXPRESSION_GROUPS: { category: string; items: { emoji: string; label: string }[] }[] = [
  {
    category: 'Saludos y Cortesía',
    items: [
      { emoji: '👋', label: 'Saludo' },
      { emoji: '🤝', label: 'Acuerdo' },
      { emoji: '🙌', label: 'Celebrar' },
      { emoji: '🙋‍♂️', label: 'Participar' },
      { emoji: '🙋‍♀️', label: 'Pregunta' },
      { emoji: '🙏', label: 'Gracias' },
      { emoji: '🫡', label: 'Recibido' },
      { emoji: '✌️', label: 'Saludos' },
      { emoji: '🤞', label: 'Éxito' },
      { emoji: '🫰', label: 'Excelente' },
      { emoji: '🫶', label: 'Aprecio' },
      { emoji: '🤗', label: 'Bienvenida' },
    ],
  },
  {
    category: 'Alegría y Entusiasmo',
    items: [
      { emoji: '😀', label: 'Alegre' },
      { emoji: '😃', label: 'Contento' },
      { emoji: '😄', label: 'Sonrisa' },
      { emoji: '😁', label: 'Genial' },
      { emoji: '😂', label: 'Risa' },
      { emoji: '🤣', label: 'Carcajada' },
      { emoji: '🥰', label: 'Encantado' },
      { emoji: '😍', label: 'Fascinado' },
      { emoji: '🤩', label: 'Asombrado' },
      { emoji: '🥳', label: 'Festejo' },
      { emoji: '😎', label: 'Ejecutivo' },
      { emoji: '✨', label: 'Brillante' },
    ],
  },
  {
    category: 'Bravo y Aplausos',
    items: [
      { emoji: '👏', label: 'Bravo' },
      { emoji: '👍', label: 'Bien' },
      { emoji: '🔥', label: 'Impresionante' },
      { emoji: '💯', label: '100 Puntos' },
      { emoji: '🏆', label: 'Premio' },
      { emoji: '🥇', label: 'Primer Lugar' },
      { emoji: '🚀', label: 'Despegue' },
      { emoji: '💪', label: 'Fuerza' },
      { emoji: '🎉', label: 'Logro' },
      { emoji: '⭐', label: 'Destacado' },
      { emoji: '⚡', label: 'Rápido' },
      { emoji: '🎯', label: 'Objetivo' },
    ],
  },
  {
    category: 'Enojo y Alerta',
    items: [
      { emoji: '😠', label: 'Molesto' },
      { emoji: '😡', label: 'Enojo' },
      { emoji: '🤬', label: 'Indignado' },
      { emoji: '😤', label: 'Frustrado' },
      { emoji: '😒', label: 'Desacuerdo' },
      { emoji: '🙄', label: 'Escéptico' },
      { emoji: '👎', label: 'No Aprueba' },
      { emoji: '💢', label: 'Tensión' },
      { emoji: '⚠️', label: 'Alerta' },
      { emoji: '❌', label: 'Error' },
      { emoji: '🚫', label: 'Bloqueado' },
      { emoji: '💥', label: 'Impacto' },
    ],
  },
  {
    category: 'Duda y Emociones',
    items: [
      { emoji: '🤔', label: 'Pensando' },
      { emoji: '🧐', label: 'Analizando' },
      { emoji: '😮', label: 'Sorpresa' },
      { emoji: '😲', label: 'Asombro' },
      { emoji: '🤯', label: 'Impactante' },
      { emoji: '😢', label: 'Triste' },
      { emoji: '😭', label: 'Llanto' },
      { emoji: '😰', label: 'Preocupado' },
      { emoji: '😱', label: 'Impactado' },
      { emoji: '💡', label: 'Idea' },
      { emoji: '❓', label: 'Duda' },
      { emoji: '📌', label: 'Nota Clave' },
    ],
  },
  {
    category: 'Trabajo y Estudio',
    items: [
      { emoji: '💻', label: 'Sistema' },
      { emoji: '📱', label: 'Móvil' },
      { emoji: '📊', label: 'Gráfica' },
      { emoji: '📈', label: 'Crecimiento' },
      { emoji: '📝', label: 'Apuntes' },
      { emoji: '📚', label: 'Estudio' },
      { emoji: '🎓', label: 'Certificado' },
      { emoji: '✅', label: 'Verificado' },
      { emoji: '🔒', label: 'Seguridad' },
      { emoji: '🌐', label: 'Global' },
      { emoji: '🎤', label: 'Micrófono' },
      { emoji: '📹', label: 'Video' },
    ],
  },
];

interface SlideDeckItem {
  id: string;
  title: string;
  subtitle: string;
  bullets: string[];
  imageUrl?: string;
  tag: string;
}

export interface DirectSessionLink {
  mode: 'conferencia' | 'elearning';
  recipientName: string;
  recipientRole: string;
  topic?: string;
}

interface NetworkCatLite {
  id: string;
  number: string;
  title: string;
  accentColor: string;
  platforms: { id: string; name: string; reach: number; impressions: number }[];
}

interface ConferenceAndElearningViewProps {
  directLink?: DirectSessionLink | null;
  onBackToAdmin?: () => void;
}

const CUSTOM_BG_STORAGE_KEY = 'jjm_custom_virtual_bg_v1';

export const ConferenceAndElearningView: React.FC<ConferenceAndElearningViewProps> = ({
  directLink,
  onBackToAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<'estudio' | 'pizarra' | 'expedientes' | 'encuestas'>(
    directLink?.mode === 'elearning' ? 'pizarra' : 'estudio'
  );
  const [deviceView, setDeviceView] = useState<'Web' | 'Android' | 'iOS'>('Web');

  useEffect(() => {
    if (directLink?.mode === 'elearning') setActiveTab('pizarra');
    else if (directLink?.mode === 'conferencia') setActiveTab('estudio');
  }, [directLink]);

  // --- Studio Layout Toggles ---
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [showChatPanel, setShowChatPanel] = useState(true);
  const [presentationMode, setPresentationMode] = useState(true);
  const [showAllRoster, setShowAllRoster] = useState(false);

  // --- Studio Data from Backend ---
  const [conferences, setConferences] = useState<ConferenceEventRecord[]>([]);
  const [selectedConfId, setSelectedConfId] = useState<string>('CONF-2026-01');
  const [foundations, setFoundations] = useState<CharityFoundation[]>([]);
  const [participants, setParticipants] = useState<RegisteredParticipant[]>([]);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string>('PART-001');
  const [surveys, setSurveys] = useState<ConferenceSurvey[]>([]);
  const [networkCatalog, setNetworkCatalog] = useState<NetworkCatLite[]>([]);
  const [selectedNetworks, setSelectedNetworks] = useState<string[]>([
    'linkedin',
    'facebook',
    'youtube',
    'x',
    'instagram',
    'whatsapp-business',
    'telegram',
    'tiktok',
  ]);
  const [broadcastFeedback, setBroadcastFeedback] = useState<string>('');
  const [broadcasting, setBroadcasting] = useState(false);

  // --- Active Speaker for TV-Channel Lower-Third Chyron ---
  const [activeSpeakerId, setActiveSpeakerId] = useState<string>('HOST');

  // --- Presentation Slides ---
  const [slideIdx, setSlideIdx] = useState(0);
  const [customSlides, setCustomSlides] = useState<SlideDeckItem[]>([]);

  // --- Video / Mic / Virtual Background / Self-View / Recording State ---
  const [capacityIdx, setCapacityIdx] = useState(3);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [cameraStreamVersion, setCameraStreamVersion] = useState(0);
  const [micActive, setMicActive] = useState(true);
  const [bgChoice, setBgChoice] = useState<string>('studio');
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CUSTOM_BG_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [signBoxEnabled, setSignBoxEnabled] = useState(true);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [recordingLabel, setRecordingLabel] = useState('');
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<string[]>([]);

  const cameraStreamRef = useRef<MediaStream | null>(null);
  const stageVideoRef = useRef<HTMLVideoElement | null>(null);
  const sidebarVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recRafRef = useRef<number | null>(null);
  const recAudioStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // --- E-Learning + WebSocket State ---
  const [sessions, setSessions] = useState<ElearningSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState('iso9001');
  const [userName] = useState('Ing. Julio Lara');
  const [wsConnected, setWsConnected] = useState(false);
  const [liveUsersCount, setLiveUsersCount] = useState(1);
  const wsRef = useRef<WebSocket | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // --- Rich Chat + Links + Polls + WhatsApp Emojis + Reactions ---
  const [chatInput, setChatInput] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<ElearningChatAttachment | null>(null);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [chatLinkInput, setChatLinkInput] = useState('');
  const [showPollBuilder, setShowPollBuilder] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['Totalmente de acuerdo', 'Requiere revisión técnica', 'Solicitar demostración']);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiGroupIdx, setEmojiGroupIdx] = useState(0);
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>({
    aplausos: 18,
    corazon: 14,
    acuerdo: 22,
    mano: 3,
  });
  const [floatingReaction, setFloatingReaction] = useState<string | null>(null);

  // --- Synced Translation & Sign Language State (fed by 215-lang VoiceTranslatorChatbot) ---
  const [sourceLang, setSourceLang] = useState('Español (Latinoamérica)');
  const [targetLang, setTargetLang] = useState('Inglés (EE. UU. / Global)');
  const [transResult, setTransResult] = useState<{
    translatedText: string;
    signLanguageGloss: { gloss: string; gestureType: string }[];
  }>({
    translatedText: 'Welcome to the international training with simultaneous Mexican Sign Language interpretation.',
    signLanguageGloss: [
      { gloss: 'BIENVENIDOS', gestureType: 'saludo' },
      { gloss: 'CAPACITACIÓN', gestureType: 'concepto' },
      { gloss: 'INCLUSIÓN', gestureType: 'accion' },
      { gloss: 'CALIDAD ISO', gestureType: 'tecnologia' },
    ],
  });

  // --- Forms: New Conference, New Foundation, Pre-Registration, Verify Key, Pre-recorded Attendance, Surveys, Certificates ---
  const [showNewConfForm, setShowNewConfForm] = useState(false);
  const [newConf, setNewConf] = useState({
    title: '',
    category: 'Curso' as ConferenceEventRecord['category'],
    mode: 'En Vivo' as ConferenceEventRecord['mode'],
    date: new Date().toISOString().slice(0, 10),
    schedule: '10:00 – 13:00 hrs (CDMX)',
    durationDays: 1,
    durationHours: 4,
    instructor: 'Ing. Julio Lara',
    costMxn: 3800,
    donationPct: 10,
    foundationId: 'FUND-01',
    description: '',
  });

  const [showNewFoundationForm, setShowNewFoundationForm] = useState(false);
  const [newFoundation, setNewFoundation] = useState({
    name: '',
    cause: '',
    rfc: '',
    cluniOrRegistry: '',
    contactEmail: '',
    city: 'Ciudad de México',
  });

  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    city: 'Ciudad de México',
    supervisorName: '',
    supervisorEmail: '',
    wantsCertificate: true,
    wantsMobileAlerts: true,
  });
  const [regFeedback, setRegFeedback] = useState('');
  const [createdKeyBundle, setCreatedKeyBundle] = useState<RegisteredParticipant | null>(null);

  const [verifyKeyInput, setVerifyKeyInput] = useState('');
  const [verifyPassInput, setVerifyPassInput] = useState('');
  const [verifyFeedback, setVerifyFeedback] = useState('');

  const [prerecordedEmail, setPrerecordedEmail] = useState('sofia.mendoza@grupoindustrial.mx');
  const [prerecordedName, setPrerecordedName] = useState('Dra. Sofía Mendoza Aguilar');
  const [prerecordedFeedback, setPrerecordedFeedback] = useState('');

  const [participantSearch, setParticipantSearch] = useState('');
  const [supervisorFeedback, setSupervisorFeedback] = useState('');

  const [surveyForm, setSurveyForm] = useState({
    respondentName: '',
    respondentEmail: '',
    respondentRole: 'Asistente' as 'Asistente' | 'Instructor',
    phase: 'Al Término' as 'Antes' | 'Durante' | 'Al Término' | 'Seguimiento',
    satisfactionScore: 5,
    clarityScore: 5,
    platformScore: 5,
    recommendationNps: 10,
    comments: '',
    sendToSupervisor: true,
  });
  const [surveyFeedback, setSurveyFeedback] = useState('');

  const [certName, setCertName] = useState('');
  const [certRole, setCertRole] = useState('Participante Ejecutivo Certificado');
  const [certHours, setCertHours] = useState(8);
  const [issuedCert, setIssuedCert] = useState<CertificateRecord | null>(null);

  const { setSignGlosses, setSignSubtitle, isBotSpeaking } = useLanguageCompanion();

  // Load studio data + sessions
  const loadStudioData = async () => {
    try {
      const [studioRes, sessRes] = await Promise.all([
        fetch('/api/public/conferences/studio-data'),
        fetch('/api/public/elearning/sessions'),
      ]);
      const studioData = await studioRes.json();
      const sessData = await sessRes.json();
      if (Array.isArray(studioData.conferences)) {
        setConferences(studioData.conferences);
      }
      if (Array.isArray(studioData.charityFoundations)) setFoundations(studioData.charityFoundations);
      if (Array.isArray(studioData.registeredParticipants)) setParticipants(studioData.registeredParticipants);
      if (Array.isArray(studioData.conferenceSurveys)) setSurveys(studioData.conferenceSurveys);
      if (Array.isArray(studioData.networkCatalog)) setNetworkCatalog(studioData.networkCatalog);
      if (Array.isArray(sessData.sessions)) setSessions(sessData.sessions);
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    void loadStudioData();
  }, []);

  // Cleanup webcam & recording on unmount
  useEffect(() => {
    return () => {
      cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
      recAudioStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (recRafRef.current) cancelAnimationFrame(recRafRef.current);
    };
  }, []);

  // Reliably sync active MediaStream to both stage and sidebar self-view <video> elements
  const attachStreamToVideos = useCallback(() => {
    const stream = cameraStreamRef.current;
    if (stageVideoRef.current && stageVideoRef.current.srcObject !== stream) {
      stageVideoRef.current.srcObject = stream;
      if (stream) void stageVideoRef.current.play().catch(() => {});
    }
    if (sidebarVideoRef.current && sidebarVideoRef.current.srcObject !== stream) {
      sidebarVideoRef.current.srcObject = stream;
      if (stream) void sidebarVideoRef.current.play().catch(() => {});
    }
  }, []);

  useEffect(() => {
    attachStreamToVideos();
  }, [attachStreamToVideos, cameraActive, cameraStreamVersion, presentationMode, showRightPanel, activeTab]);

  // Recording timer
  useEffect(() => {
    if (!isRecording) return;
    const timer = setInterval(() => setRecordingSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  // WebSocket Room Connection
  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      ws.send(JSON.stringify({ type: 'join', room: activeSessionId, userName }));
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'presence:update') {
          setLiveUsersCount(msg.connectedClients || 1);
        } else if (msg.type === 'whiteboard:stroke' && msg.stroke) {
          const stroke = msg.stroke as WhiteboardStroke;
          setSessions((prev) =>
            prev.map((s) =>
              s.id === activeSessionId && !s.strokes.some((x) => x.id === stroke.id)
                ? { ...s, strokes: [...s.strokes, stroke] }
                : s
            )
          );
        } else if (msg.type === 'whiteboard:clear') {
          setSessions((prev) =>
            prev.map((s) => (s.id === activeSessionId ? { ...s, strokes: [] } : s))
          );
        } else if (msg.type === 'elearning:chat' && msg.message) {
          setSessions((prev) =>
            prev.map((s) =>
              s.id === activeSessionId ? { ...s, messages: [...s.messages, msg.message] } : s
            )
          );
        } else if (msg.type === 'elearning:poll_updated' && msg.messageId && msg.poll) {
          setSessions((prev) =>
            prev.map((s) =>
              s.id === activeSessionId
                ? {
                    ...s,
                    messages: s.messages.map((m) =>
                      m.id === msg.messageId ? { ...m, poll: msg.poll } : m
                    ),
                  }
                : s
            )
          );
        } else if (msg.type === 'participant:media_updated' && msg.participantId) {
          setParticipants((prev) =>
            prev.map((p) =>
              p.id === msg.participantId
                ? {
                    ...p,
                    micEnabled: typeof msg.micEnabled === 'boolean' ? msg.micEnabled : p.micEnabled,
                    cameraEnabled:
                      typeof msg.cameraEnabled === 'boolean' ? msg.cameraEnabled : p.cameraEnabled,
                  }
                : p
            )
          );
        } else if (msg.type === 'conference:reaction' && typeof msg.reaction === 'string') {
          setReactionCounts((prev) => ({
            ...prev,
            [msg.reaction]: (prev[msg.reaction] || 0) + 1,
          }));
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onclose = () => setWsConnected(false);
    return () => ws.close();
  }, [activeSessionId, userName]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const selectedConference = conferences.find((c) => c.id === selectedConfId) || conferences[0];
  const selectedParticipant = participants.find((p) => p.id === selectedParticipantId) || participants[0];
  const selectedFoundation = foundations.find((f) => f.id === selectedConference?.foundationId) || foundations[0];
  const onlineParticipants = useMemo(() => participants.filter((p) => p.onlineNow), [participants]);
  const totalConnectedNow = onlineParticipants.length + 1 + Math.max(0, liveUsersCount - 1);

  // Executive Slide Deck for selected conference + uploaded custom slides
  const defaultSlides: SlideDeckItem[] = useMemo(() => {
    const confTitle = selectedConference?.title || 'Sistema de Gestión ISO 9001 y Arquitectura Empresarial';
    const instr = selectedConference?.instructor || 'Ing. Julio Lara';
    return [
      {
        id: 'sl-1',
        tag: 'DIAPOSITIVA 1 · APERTURA EJECUTIVA',
        title: confTitle,
        subtitle: `Ponente: ${instr} · ${selectedConference?.category || 'Capacitación'} (${selectedConference?.durationHours || 4} hrs)`,
        bullets: [
          'Diagnóstico organizacional en tiempo real y hoja de ruta PMBOK v8.',
          'Integración normativa ISO 9001, ISO 27001, CMMI Nivel 5 y cumplimiento SAT CFDI 4.0.',
          'Transmisión simultánea multicanal con Lengua de Señas Mexicana y 215+ idiomas.',
        ],
      },
      {
        id: 'sl-2',
        tag: 'DIAPOSITIVA 2 · MODELO DE CONSULTORÍA Y DIAGNÓSTICO',
        title: 'Metodología de Implementación y Control de Calidad',
        subtitle: 'Estructura por tamaño de organización y horas-hombre certificadas',
        bullets: [
          'Evaluación de brechas operativas y matriz de riesgos con trazabilidad auditada.',
          'Asignación de consultores especialistas por división (Sistemas, Calidad, Legal, I+D).',
          'Tableros KPI ejecutivos en tiempo real para Alta Dirección.',
        ],
      },
      {
        id: 'sl-3',
        tag: 'DIAPOSITIVA 3 · INTERACCIÓN MULTILINGÜE E INCLUSIÓN',
        title: 'Aula Global Conectada (Web, Android e iOS)',
        subtitle: 'Participación activa con encuestas en chat, pizarra científica y traducción por voz',
        bullets: [
          'Traducción simultánea en más de 215 idiomas con Chatbot de Voz de autoaprendizaje.',
          'Control centralizado de cámaras, micrófonos y uso de la voz con cintillo televisivo.',
          'Emisión de constancias verificables criptográficamente (SHA-256).',
        ],
      },
    ];
  }, [selectedConference]);

  const deckSlides = customSlides.length > 0 ? customSlides : defaultSlides;
  const activeSlide = deckSlides[slideIdx % deckSlides.length] || deckSlides[0];

  const handleUploadSlides = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 10);
    if (files.length === 0) return;
    Promise.all(
      files.map(
        (file, idx) =>
          new Promise<SlideDeckItem>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                id: `custom-slide-${Date.now()}-${idx}`,
                tag: `LÁMINA CARGADA ${idx + 1}`,
                title: file.name.replace(/\.[^/.]+$/, ''),
                subtitle: 'Presentación cargada por el expositor',
                bullets: [],
                imageUrl: typeof reader.result === 'string' ? reader.result : undefined,
              });
            reader.readAsDataURL(file);
          })
      )
    ).then((loaded) => {
      setCustomSlides(loaded);
      setSlideIdx(0);
      setPresentationMode(true);
    });
  };

  // Active Speaker Profile for TV-Channel Lower-Third Chyron
  const activeSpeakerInfo = useMemo(() => {
    if (activeSpeakerId !== 'HOST') {
      const p = participants.find((item) => item.id === activeSpeakerId);
      if (p) {
        return {
          id: p.id,
          name: p.name,
          position: p.roleTitle || 'Directivo / Participante Invitado',
          brand: p.company || 'Organización Aliada',
          phone: p.phone,
          website: p.website || 'www.jjm-tecnologias.mx',
          email: p.email,
          isMicOn: p.micEnabled,
        };
      }
    }
    return {
      id: 'HOST',
      name: selectedConference?.instructor || 'Ing. Julio Lara',
      position: 'Director General y Arquitecto Líder ISO / CMMI',
      brand: 'JJM Tecnologías Innovadoras, S.A. de C.V.',
      phone: '+52 55 4180 9200',
      website: 'www.jjm-tecnologias.com.mx',
      email: 'direccion@jjm-tecnologias.com.mx',
      isMicOn: micActive,
    };
  }, [activeSpeakerId, participants, selectedConference, micActive]);

  // Camera & Mic Handlers
  const toggleCamera = async () => {
    setCameraError('');
    if (cameraActive) {
      cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
      if (stageVideoRef.current) stageVideoRef.current.srcObject = null;
      if (sidebarVideoRef.current) sidebarVideoRef.current.srcObject = null;
      setCameraActive(false);
      setCameraStreamVersion((v) => v + 1);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: micActive });
      cameraStreamRef.current = stream;
      setCameraActive(true);
      setCameraStreamVersion((v) => v + 1);
    } catch {
      setCameraActive(false);
      setCameraError('No se detectó cámara física o se denegó el permiso del navegador. El estudio visual sigue operativo.');
    }
  };

  const toggleHostMic = () => {
    const nextMic = !micActive;
    setMicActive(nextMic);
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = nextMic;
      });
    }
  };

  // Participant Mic/Camera Control via WebSocket
  const toggleParticipantMedia = (participantId: string, field: 'mic' | 'camera') => {
    const target = participants.find((p) => p.id === participantId);
    if (!target) return;
    const nextMic = field === 'mic' ? !target.micEnabled : target.micEnabled;
    const nextCam = field === 'camera' ? !target.cameraEnabled : target.cameraEnabled;

    setParticipants((prev) =>
      prev.map((p) =>
        p.id === participantId ? { ...p, micEnabled: nextMic, cameraEnabled: nextCam } : p
      )
    );

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'participant:media_toggle',
          participantId,
          micEnabled: nextMic,
          cameraEnabled: nextCam,
        })
      );
    }
  };

  const handleUploadCustomBackground = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomBgUrl(reader.result);
        setBgChoice('custom');
        try {
          localStorage.setItem(CUSTOM_BG_STORAGE_KEY, reader.result);
        } catch {
          // ignore storage quota errors
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const clearCustomBackground = () => {
    setCustomBgUrl(null);
    setBgChoice('studio');
    try {
      localStorage.removeItem(CUSTOM_BG_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const takeSnapshot = () => {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 540;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    if (cameraActive && stageVideoRef.current && stageVideoRef.current.readyState >= 2) {
      ctx.drawImage(stageVideoRef.current, 0, 0, c.width, c.height);
    } else {
      ctx.fillStyle = '#0B162C';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(selectedConference?.title || 'JJM Videoconferencia Ejecutiva', 44, 78);
      ctx.font = '18px monospace';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(`Conectados: ${totalConnectedNow} · Redes activas: ${selectedNetworks.length}/33`, 44, 122);
      ctx.fillText(`Hablando: ${activeSpeakerInfo.name} (${activeSpeakerInfo.brand})`, 44, 158);
    }
    setSnapshots((prev) => [c.toDataURL('image/png'), ...prev.slice(0, 3)]);
  };

  // Reliable Recording Engine (tracks exactly what is being recorded + composite canvas capture)
  const computeRecordingSummary = () => {
    const parts: string[] = [];
    if (presentationMode) parts.push(`Presentación (${activeSlide.title.slice(0, 26)})`);
    if (cameraActive) parts.push('Cámara Propia');
    if (!presentationMode && !cameraActive) parts.push('Escenario Estudio JJM');
    parts.push(micActive ? 'Audio Micrófono ON' : 'Sin Audio (Mic Silenciado)');
    return parts.join(' + ');
  };

  const toggleRecording = async () => {
    if (isRecording) {
      if (recRafRef.current) {
        cancelAnimationFrame(recRafRef.current);
        recRafRef.current = null;
      }
      recAudioStreamRef.current?.getTracks().forEach((t) => t.stop());
      recAudioStreamRef.current = null;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    setRecordingSec(0);
    setRecordedUrl(null);
    const whatLabel = computeRecordingSummary();
    setRecordingLabel(whatLabel);

    try {
      // Composite studio canvas so both Presentation + Self-View Camera + TV Chyron record cleanly
      const recCanvas = document.createElement('canvas');
      recCanvas.width = 960;
      recCanvas.height = 540;
      const ctx = recCanvas.getContext('2d');

      const drawFrame = () => {
        if (!ctx) return;
        ctx.fillStyle = '#0B162C';
        ctx.fillRect(0, 0, recCanvas.width, recCanvas.height);

        if (presentationMode) {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(28, 28, 904, 410);
          ctx.fillStyle = '#00355F';
          ctx.font = 'bold 26px sans-serif';
          ctx.fillText(activeSlide.title.slice(0, 56), 54, 88);
          ctx.fillStyle = '#0066CC';
          ctx.font = '16px sans-serif';
          ctx.fillText(activeSlide.subtitle.slice(0, 74), 54, 124);
          ctx.fillStyle = '#1E293B';
          ctx.font = '18px sans-serif';
          activeSlide.bullets.forEach((b, i) => {
            ctx.fillText(`• ${b.slice(0, 68)}`, 54, 175 + i * 42);
          });
        }

        const vid = stageVideoRef.current || sidebarVideoRef.current;
        if (cameraActive && vid && vid.readyState >= 2) {
          if (presentationMode) {
            ctx.drawImage(vid, 680, 220, 232, 168);
          } else {
            ctx.drawImage(vid, 0, 0, recCanvas.width, recCanvas.height);
          }
        }

        // TV Lower-Third inside recording
        ctx.fillStyle = 'rgba(0, 34, 62, 0.92)';
        ctx.fillRect(28, 450, 580, 68);
        ctx.fillStyle = '#38BDF8';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`EN VIVO · ${activeSpeakerInfo.brand}`, 42, 470);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(`${activeSpeakerInfo.name} — ${activeSpeakerInfo.position}`, 42, 492);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '12px monospace';
        ctx.fillText(`${activeSpeakerInfo.phone} · ${activeSpeakerInfo.email}`, 42, 510);

        recRafRef.current = requestAnimationFrame(drawFrame);
      };
      drawFrame();

      const canvasStream = recCanvas.captureStream(15);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      if (micActive) {
        const existingAudio = cameraStreamRef.current?.getAudioTracks() || [];
        if (existingAudio.length > 0) {
          tracks.push(existingAudio[0]);
        } else {
          try {
            const micOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
            recAudioStreamRef.current = micOnly;
            const micTrack = micOnly.getAudioTracks()[0];
            if (micTrack) tracks.push(micTrack);
          } catch {
            // Proceed video-only if mic unavailable
          }
        }
      }

      if (typeof MediaRecorder !== 'undefined') {
        const combined = new MediaStream(tracks);
        recordedChunksRef.current = [];
        const mr = new MediaRecorder(combined);
        mr.ondataavailable = (e) => {
          if (e.data.size > 0) recordedChunksRef.current.push(e.data);
        };
        mr.onstop = () => {
          const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
          setRecordedUrl(URL.createObjectURL(blob));
        };
        mr.start(500);
        mediaRecorderRef.current = mr;
      }
      setIsRecording(true);
    } catch {
      setIsRecording(true);
    }
  };

  // --- Broadcast to Selected 33 Social Networks + Publicaciones ---
  const toggleNetwork = (id: string) => {
    setSelectedNetworks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAll33Networks = () => {
    const allIds = networkCatalog.flatMap((c) => c.platforms.map((p) => p.id));
    setSelectedNetworks(allIds);
  };

  const handleBroadcastConference = async () => {
    if (!selectedConference || broadcasting) return;
    setBroadcasting(true);
    setBroadcastFeedback('');
    try {
      const res = await fetch(`/api/public/conferences/${selectedConference.id}/broadcast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedNetworks }),
      });
      const data = await res.json();
      if (res.ok) {
        setBroadcastFeedback(data.message);
        await loadStudioData();
      } else {
        setBroadcastFeedback(data.error || 'Error al transmitir');
      }
    } finally {
      setBroadcasting(false);
    }
  };

  // --- Create Conference Dossier ---
  const handleCreateConference = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/public/conferences', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newConf, selectedNetworks }),
    });
    const data = await res.json();
    if (res.ok) {
      setConferences(data.conferences);
      setSessions(data.sessions);
      setSelectedConfId(data.conference.id);
      setActiveSessionId(data.conference.roomId);
      setShowNewConfForm(false);
      setNewConf((prev) => ({ ...prev, title: '', description: '' }));
    }
  };

  // --- Register Foundation / A.C. ---
  const handleCreateFoundation = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/public/foundations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newFoundation),
    });
    const data = await res.json();
    if (res.ok) {
      setFoundations(data.charityFoundations);
      setNewConf((prev) => ({ ...prev, foundationId: data.foundation.id }));
      setShowNewFoundationForm(false);
      setNewFoundation({ name: '', cause: '', rfc: '', cluniOrRegistry: '', contactEmail: '', city: 'Ciudad de México' });
    }
  };

  // --- Pre-Register Participant & Generate Unique / Multi-Day Access Key ---
  const handleRegisterParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegFeedback('');
    const res = await fetch('/api/public/conferences/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...regForm,
        conferenceId: selectedConference?.id,
        deviceType: deviceView,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setParticipants(data.registeredParticipants);
      if (data.charityFoundations) setFoundations(data.charityFoundations);
      setCreatedKeyBundle(data.participant);
      setSelectedParticipantId(data.participant.id);
      setRegFeedback(data.mobileAlertSummary);
      setRegForm({
        name: '',
        email: '',
        phone: '',
        company: '',
        city: 'Ciudad de México',
        supervisorName: '',
        supervisorEmail: '',
        wantsCertificate: true,
        wantsMobileAlerts: true,
      });
    } else {
      setRegFeedback(data.error || 'Verifique los datos ingresados.');
    }
  };

  const handleVerifyKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyFeedback('');
    const res = await fetch('/api/public/conferences/verify-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessKey: verifyKeyInput, passcode: verifyPassInput }),
    });
    const data = await res.json();
    if (res.ok) {
      setVerifyFeedback(data.message);
      await loadStudioData();
    } else {
      setVerifyFeedback(data.error || 'Clave inválida.');
    }
  };

  const handleLogPrerecordedAttendance = async () => {
    if (!selectedConference) return;
    setPrerecordedFeedback('');
    const res = await fetch('/api/public/conferences/attendance-prerecorded', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: prerecordedEmail,
        name: prerecordedName,
        conferenceId: selectedConference.id,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setParticipants(data.registeredParticipants);
      setSelectedParticipantId(data.participant.id);
      setPrerecordedFeedback(data.message);
    } else {
      setPrerecordedFeedback(data.error || 'Error registrando asistencia diferida.');
    }
  };

  const handleNotifySupervisor = async (participantId: string) => {
    setSupervisorFeedback('');
    const res = await fetch('/api/public/conferences/notify-supervisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participantId }),
    });
    const data = await res.json();
    if (res.ok) {
      setSurveys(data.conferenceSurveys);
      setSupervisorFeedback(data.message);
      await loadStudioData();
    }
  };

  const handleSubmitSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    setSurveyFeedback('');
    const res = await fetch('/api/public/conferences/surveys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...surveyForm,
        conferenceId: selectedConference?.id,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSurveys(data.conferenceSurveys);
      setSurveyFeedback(data.message);
      setSurveyForm((prev) => ({ ...prev, comments: '' }));
    } else {
      setSurveyFeedback(data.error || 'Error guardando encuesta.');
    }
  };

  // --- Rich Chat Attachments, Links, Polls, WhatsApp Emojis & Reactions ---
  const handleSelectChatFile = (e: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'video' | 'file') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_800_000) {
      setBroadcastFeedback('El archivo adjunto debe pesar máximo 1.8 MB para transmisión instantánea.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const kb = Math.max(1, Math.round(file.size / 1024));
        setPendingAttachment({
          name: file.name,
          kind,
          mimeType: file.type || 'application/octet-stream',
          dataUrl: reader.result,
          sizeLabel: kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const sendRoomChat = (options?: { quickEmoji?: string; quickLabel?: string; customPoll?: ElearningChatPoll }) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;

    const textToSend = options?.quickEmoji
      ? `${options.quickEmoji} ${options.quickLabel || ''}`.trim()
      : chatInput.trim();
    const linkTrimmed = chatLinkInput.trim();
    const hasLink = /^https?:\/\//i.test(linkTrimmed);

    if (!textToSend && !pendingAttachment && !hasLink && !options?.customPoll) return;

    wsRef.current.send(
      JSON.stringify({
        type: 'elearning:chat',
        role: 'Instructor',
        text: textToSend || (options?.customPoll ? 'Encuesta en vivo enviada al aula' : hasLink ? 'Enlace compartido:' : ''),
        translatedText: transResult?.translatedText,
        targetLang,
        linkUrl: hasLink ? linkTrimmed : undefined,
        expressionTag: options?.quickEmoji ? options.quickLabel : undefined,
        poll: options?.customPoll,
        attachment: pendingAttachment || undefined,
      })
    );

    if (!options?.quickEmoji && !options?.customPoll) {
      setChatInput('');
      setPendingAttachment(null);
      setChatLinkInput('');
      setShowLinkInput(false);
    }
  };

  const handlePublishPoll = (e: React.FormEvent) => {
    e.preventDefault();
    const validOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!pollQuestion.trim() || validOpts.length < 2) return;
    const pollPayload: ElearningChatPoll = {
      question: pollQuestion.trim(),
      options: validOpts.map((text, idx) => ({
        id: `opt-${Date.now()}-${idx}`,
        text,
        votes: 0,
      })),
    };
    sendRoomChat({ customPoll: pollPayload });
    setPollQuestion('');
    setPollOptions(['Totalmente de acuerdo', 'Requiere revisión técnica', 'Solicitar demostración']);
    setShowPollBuilder(false);
  };

  const handleVotePoll = (messageId: string, optionId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'elearning:poll_vote', messageId, optionId }));
    }
  };

  const triggerReaction = (reactionId: string, emoji: string) => {
    setFloatingReaction(emoji);
    setTimeout(() => setFloatingReaction(null), 1300);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'conference:reaction', reaction: reactionId }));
    } else {
      setReactionCounts((prev) => ({ ...prev, [reactionId]: (prev[reactionId] || 0) + 1 }));
    }
  };

  const issueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certName.trim()) return;
    const res = await fetch('/api/public/conference/certificate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        participantName: certName,
        eventName: selectedConference?.title || 'Cumbre Internacional JJM Tecnologías Innovadoras',
        role: certRole,
        hours: certHours,
      }),
    });
    const data = await res.json();
    if (res.ok) setIssuedCert(data.certificate);
  };

  const activeBgObj = PRESET_BACKGROUNDS.find((b) => b.id === bgChoice) || PRESET_BACKGROUNDS[0];
  const rosterToDisplay = showAllRoster ? participants : onlineParticipants;

  const filteredParticipants = useMemo(
    () =>
      participants.filter(
        (p) =>
          p.name.toLowerCase().includes(participantSearch.toLowerCase()) ||
          p.company.toLowerCase().includes(participantSearch.toLowerCase()) ||
          p.city.toLowerCase().includes(participantSearch.toLowerCase())
      ),
    [participants, participantSearch]
  );

  // Project lat/lng onto 600x260 world map SVG
  const projectPoint = (lat: number, lng: number) => ({
    x: ((lng + 180) / 360) * 600,
    y: ((90 - lat) / 180) * 260,
  });

  const frameWidthClass =
    deviceView === 'Web'
      ? 'w-full'
      : deviceView === 'Android'
      ? 'max-w-[430px] mx-auto border-4 border-[#0F172A] rounded-2xl p-3 bg-slate-50 shadow-lg'
      : 'max-w-[400px] mx-auto border-4 border-slate-700 rounded-3xl p-3 bg-slate-50 shadow-lg';

  const formatTimer = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const rem = sec % 60;
    return hrs > 0
      ? `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  // Reusable Rich Chat Panel Node (renders inside right column OR below stage if right panel hidden)
  const renderChatPanel = () => (
    <div id="elearning-chat-composer" className="border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 bg-[#F6F7F9] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-[#0066CC]" />
            Emitir Chat Interactivo ({activeSession?.certificationCode || 'EN VIVO'})
          </h3>
          <p className="text-[11px] text-slate-500 truncate">
            Imágenes, enlaces, encuestas en vivo y expresiones WhatsApp
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowChatPanel(false)}
          className="p-1 text-slate-500 hover:text-slate-800 border border-slate-300 bg-white"
          title="Minimizar chat"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Reactions Bar */}
      <div className="px-3 py-2 border-b border-slate-200 bg-white flex flex-wrap gap-1.5">
        {REACTION_BUTTONS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => triggerReaction(r.id, r.emoji)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium border border-slate-200 bg-slate-50 hover:bg-sky-50"
          >
            <span>{r.emoji}</span>
            <span>{r.label}</span>
            <span className="font-mono-tabular font-bold text-[#00355F]">({reactionCounts[r.id] || 0})</span>
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div className="h-64 overflow-y-auto p-3 space-y-2.5 text-xs">
        {(activeSession?.messages || []).map((m) => {
          const totalVotes = m.poll
            ? m.poll.options.reduce((sum, o) => sum + o.votes, 0)
            : 0;
          return (
            <div key={m.id} className="p-2.5 bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span className="font-semibold text-[#0F172A]">
                  {m.sender} <span className="text-[10px] font-normal text-[#0066CC]">({m.role})</span>
                </span>
                <span className="font-mono-tabular">{m.timestamp}</span>
              </div>
              {m.text && (
                <p className="text-slate-800">
                  {m.expressionTag && (
                    <span className="inline-block mr-1.5 px-1.5 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-900">
                      {m.expressionTag}
                    </span>
                  )}
                  {m.text}
                </p>
              )}

              {m.linkUrl && (
                <a
                  href={m.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-sky-50 border border-sky-200 text-[#0066CC] font-semibold hover:underline break-all"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  {m.linkUrl}
                </a>
              )}

              {m.poll && (
                <div className="p-2.5 bg-white border border-[#00355F]/25 space-y-2">
                  <p className="font-bold text-[#00355F] flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5 text-[#0066CC]" />
                    {m.poll.question}
                  </p>
                  <div className="space-y-1.5">
                    {m.poll.options.map((opt) => {
                      const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleVotePoll(m.id, opt.id)}
                          className="w-full text-left border border-slate-200 hover:border-[#0066CC] bg-slate-50 p-1.5 relative overflow-hidden"
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-sky-100 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative z-10 flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-medium text-[#0F172A]">{opt.text}</span>
                            <span className="font-mono-tabular font-bold text-[#00355F]">
                              {opt.votes} ({pct}%)
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono-tabular">
                    Votos totales en tiempo real: {totalVotes} (haz clic para votar)
                  </p>
                </div>
              )}

              {m.attachment && (
                <div className="pt-1">
                  {m.attachment.kind === 'image' ? (
                    <img src={m.attachment.dataUrl} alt={m.attachment.name} className="max-h-36 border border-slate-300" />
                  ) : m.attachment.kind === 'video' ? (
                    <video src={m.attachment.dataUrl} controls className="max-h-36 w-full bg-black" />
                  ) : (
                    <a
                      href={m.attachment.dataUrl}
                      download={m.attachment.name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-300 text-[#0066CC] font-semibold"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {m.attachment.name} ({m.attachment.sizeLabel})
                    </a>
                  )}
                </div>
              )}

              {m.translatedText && (
                <p className="text-[11px] text-[#0066CC]">[{m.targetLang}]: {m.translatedText}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Full WhatsApp Expressions & Symbols Picker */}
      {showEmojiPicker && (
        <div className="p-3 bg-white border-t border-slate-200 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#00355F]">
              Expresiones y Símbolos Tipo WhatsApp (clic para enviar o insertar)
            </span>
            <button
              type="button"
              onClick={() => setShowEmojiPicker(false)}
              className="text-[11px] text-slate-500 hover:text-slate-800 font-semibold"
            >
              Cerrar
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {WHATSAPP_EXPRESSION_GROUPS.map((grp, idx) => (
              <button
                key={grp.category}
                type="button"
                onClick={() => setEmojiGroupIdx(idx)}
                className={`px-2 py-1 text-[10px] font-semibold border ${
                  emojiGroupIdx === idx
                    ? 'bg-[#00355F] text-white border-[#00355F]'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {grp.category}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-1.5 max-h-36 overflow-y-auto pt-1">
            {WHATSAPP_EXPRESSION_GROUPS[emojiGroupIdx].items.map((item) => (
              <button
                key={`${item.emoji}-${item.label}`}
                type="button"
                title={`${item.label} — Clic para agregar o enviar`}
                onClick={() => setChatInput((prev) => `${prev}${prev ? ' ' : ''}${item.emoji}`)}
                onDoubleClick={() => sendRoomChat({ quickEmoji: item.emoji, quickLabel: item.label })}
                className="flex flex-col items-center justify-center p-1 border border-slate-200 bg-slate-50 hover:bg-sky-50"
              >
                <span className="text-lg leading-none">{item.emoji}</span>
                <span className="text-[9px] text-slate-600 truncate w-full text-center mt-0.5">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[10px] text-slate-500">
            <span>Clic: inserta en mensaje · Doble clic o botón: envía directo</span>
            <button
              type="button"
              onClick={() => sendRoomChat({ quickEmoji: '👏🔥', quickLabel: 'Bravo Excelente' })}
              className="px-2 py-0.5 bg-amber-100 text-amber-900 font-bold border border-amber-300"
            >
              Enviar Bravo 👏🔥
            </button>
          </div>
        </div>
      )}

      {/* Live Poll Builder */}
      {showPollBuilder && (
        <form onSubmit={handlePublishPoll} className="p-3 bg-sky-50/70 border-t border-sky-200 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#00355F] text-[11px]">Crear Encuesta en Vivo para el Chat</span>
            <button type="button" onClick={() => setShowPollBuilder(false)} className="text-[11px] text-slate-500">
              Cancelar
            </button>
          </div>
          <input
            type="text"
            required
            value={pollQuestion}
            onChange={(e) => setPollQuestion(e.target.value)}
            placeholder="Pregunta de la encuesta en vivo..."
            className="w-full px-2.5 py-1.5 text-[11px] border border-slate-300 bg-white"
          />
          <div className="space-y-1">
            {pollOptions.map((opt, idx) => (
              <input
                key={idx}
                type="text"
                value={opt}
                onChange={(e) =>
                  setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                }
                placeholder={`Opción ${idx + 1}`}
                className="w-full px-2.5 py-1 text-[11px] border border-slate-300 bg-white"
              />
            ))}
          </div>
          <div className="flex items-center justify-between gap-2">
            {pollOptions.length < 4 && (
              <button
                type="button"
                onClick={() => setPollOptions((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0066CC]"
              >
                <Plus className="w-3 h-3" /> Añadir Opción
              </button>
            )}
            <button type="submit" className="px-3 py-1.5 bg-[#00355F] text-white text-[11px] font-semibold ml-auto">
              Publicar Encuesta en Sala
            </button>
          </div>
        </form>
      )}

      {/* URL Link Input */}
      {showLinkInput && (
        <div className="px-3 py-2 bg-slate-100 border-t border-slate-200 flex items-center gap-1.5">
          <Link2 className="w-3.5 h-3.5 text-[#0066CC] shrink-0" />
          <input
            type="url"
            value={chatLinkInput}
            onChange={(e) => setChatLinkInput(e.target.value)}
            placeholder="https://... enlace de documento, encuesta externa o recurso"
            className="flex-1 px-2 py-1 text-[11px] border border-slate-300 bg-white min-w-0"
          />
          <button type="button" onClick={() => { setChatLinkInput(''); setShowLinkInput(false); }} className="text-[11px] text-rose-600 font-semibold">
            Quitar
          </button>
        </div>
      )}

      {/* Composer Toolbar */}
      <div className="p-3 border-t border-slate-200 space-y-2 bg-slate-50">
        {pendingAttachment && (
          <div className="flex items-center justify-between text-[11px] bg-sky-50 border border-sky-200 px-2.5 py-1">
            <span className="truncate font-medium text-[#00355F]">
              Adjunto listo: {pendingAttachment.name} ({pendingAttachment.sizeLabel})
            </span>
            <button type="button" onClick={() => setPendingAttachment(null)} className="text-rose-600 font-bold ml-2">
              Quitar
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1">
          <label className="inline-flex items-center gap-1 px-2 py-1 border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer" title="Subir Imagen">
            <ImageIcon className="w-3.5 h-3.5 text-[#0066CC]" />
            Imagen
            <input type="file" accept="image/*" onChange={(e) => handleSelectChatFile(e, 'image')} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => setShowLinkInput((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 border text-[11px] font-medium ${
              showLinkInput ? 'bg-[#00355F] text-white border-[#00355F]' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            Link
          </button>
          <button
            type="button"
            onClick={() => setShowPollBuilder((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 border text-[11px] font-medium ${
              showPollBuilder ? 'bg-[#00355F] text-white border-[#00355F]' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Encuesta
          </button>
          <button
            type="button"
            onClick={() => setShowEmojiPicker((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 border text-[11px] font-medium ${
              showEmojiPicker ? 'bg-amber-500 text-white border-amber-600' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            Expresiones WA
          </button>
          <label className="inline-flex items-center gap-1 px-2 py-1 border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer" title="Adjuntar Archivo o Video">
            <Paperclip className="w-3.5 h-3.5" />
            Archivo
            <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,video/*" onChange={(e) => handleSelectChatFile(e, 'file')} className="hidden" />
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') sendRoomChat();
            }}
            placeholder="Escribe mensaje, pregunta o usa expresiones..."
            className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 bg-white min-w-0"
          />
          <button
            type="button"
            onClick={() => sendRoomChat()}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#00355F] text-white hover:bg-[#00223E] shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Enviar
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      {/* Studio Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#0066CC] uppercase tracking-wider">
            Estudio Multicanal en Tiempo Real · Web · Android · iOS · 215+ Idiomas
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Videoconferencias, Aula E-Learning y Transmisión TV en Vivo
          </h1>
        </div>

        {/* Live Connected Counter + Controls + Platform Switcher */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00355F] text-white text-xs font-bold font-mono-tabular whitespace-nowrap shrink-0">
            <Users className="w-3.5 h-3.5 text-emerald-300" />
            Conectados Ahora: {totalConnectedNow}
          </div>

          <button
            type="button"
            onClick={() => setShowRightPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border whitespace-nowrap shrink-0 ${
              showRightPanel
                ? 'bg-sky-50 border-[#0066CC] text-[#00355F]'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showRightPanel ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showRightPanel ? 'Ocultar Conectados' : `Mostrar Conectados (${onlineParticipants.length + 1})`}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowChatPanel(true);
              setActiveTab('estudio');
              setTimeout(() => {
                document.getElementById('elearning-chat-composer')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }, 80);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0066CC] text-white hover:bg-[#0052A3] whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Emitir Chat ({activeSession?.messages.length || 0})
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200">
            {(['Web', 'Android', 'iOS'] as const).map((plat) => (
              <button
                key={plat}
                type="button"
                onClick={() => setDeviceView(plat)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                  deviceView === plat
                    ? 'bg-[#00355F] text-white'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                {plat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'estudio' as const, label: '1. Aula Presentación, Cámaras, Chat WhatsApp, Fondos y 215+ Idiomas' },
          { id: 'pizarra' as const, label: '2. Pizarra Normal/Científica IA, Simulaciones y Voz' },
          { id: 'expedientes' as const, label: '3. Expedientes, Pre-Registro, Claves, Mapa y Donaciones' },
          { id: 'encuestas' as const, label: '4. Encuestas (4 Fases) y Constancias' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.id
                ? 'bg-[#00355F] text-white border-[#00355F]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {directLink && (
        <div className="p-4 border border-[#00355F] bg-[#00223E] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold text-[#A7C6ED] uppercase tracking-wider">
              Enlace Directo Activo · {directLink.recipientName} ({directLink.recipientRole})
            </p>
            {directLink.topic && <p className="text-xs text-slate-200">Agenda: {directLink.topic}</p>}
          </div>
          {onBackToAdmin && (
            <button
              type="button"
              onClick={onBackToAdmin}
              className="px-3.5 py-2 text-xs font-semibold bg-white text-[#00355F] hover:bg-[#F6F7F9] shrink-0"
            >
              Volver a Acceso Admin
            </button>
          )}
        </div>
      )}

      {/* Active Conference Selector Bar */}
      <div className="p-3.5 bg-[#F6F7F9] border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <span className="text-xs font-bold text-[#00355F] shrink-0">Sesión Activa:</span>
          <select
            aria-label="Seleccionar videoconferencia o curso"
            value={selectedConference?.id || ''}
            onChange={(e) => {
              const found = conferences.find((c) => c.id === e.target.value);
              if (found) {
                setSelectedConfId(found.id);
                setActiveSessionId(found.roomId);
                setSelectedNetworks(found.selectedNetworks);
                setSlideIdx(0);
              }
            }}
            className="px-3 py-1.5 text-xs border border-slate-300 bg-white font-semibold text-[#0F172A] max-w-xl"
          >
            {conferences.map((c) => (
              <option key={c.id} value={c.id}>
                [{c.mode}] {c.title} · {c.date} (${c.costMxn.toLocaleString('es-MX')} MXN)
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-slate-600 shrink-0">
          <span>Donación: {selectedConference?.donationPct || 0}% → {selectedFoundation?.name.split(' ')[0]}</span>
          <span>Sala WS: {wsConnected ? 'Sincronizada' : 'Conectando'} ({liveUsersCount})</span>
        </div>
      </div>

      {/* Main Content Container */}
      <div className={frameWidthClass}>
        {activeTab === 'estudio' && (
          <div className="space-y-6">
            {/* Top Split: Left = Presentation & Broadcast Stage + TV Chyron | Right = Collapsible Connected Cameras & Chat */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT AREA (expands to 12 cols when Connected sidebar is hidden) */}
              <div className={`${showRightPanel ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-4`}>
                {/* Stage Mode Switcher & Slide Controls */}
                <div className="p-3 bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPresentationMode(true)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border whitespace-nowrap shrink-0 ${
                        presentationMode
                          ? 'bg-[#00355F] text-white border-[#00355F]'
                          : 'bg-slate-50 text-slate-700 border-slate-300'
                      }`}
                    >
                      <Presentation className="w-3.5 h-3.5" />
                      Modo Presentación (Izq.) + Cámaras (Der.)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPresentationMode(false)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border whitespace-nowrap shrink-0 ${
                        !presentationMode
                          ? 'bg-[#00355F] text-white border-[#00355F]'
                          : 'bg-slate-50 text-slate-700 border-slate-300'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      Cámara Principal y Fondo
                    </button>
                  </div>

                  {presentationMode && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border border-[#0066CC] text-[#0066CC] hover:bg-sky-50 cursor-pointer whitespace-nowrap shrink-0">
                        <Upload className="w-3 h-3" />
                        Cargar Láminas
                        <input type="file" accept="image/*" multiple onChange={handleUploadSlides} className="hidden" />
                      </label>
                      <button
                        type="button"
                        onClick={() => setSlideIdx((i) => (i - 1 + deckSlides.length) % deckSlides.length)}
                        className="p-1.5 border border-slate-300 bg-white hover:bg-slate-50"
                        title="Diapositiva anterior"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11px] font-mono-tabular font-bold text-[#0F172A] px-1">
                        {(slideIdx % deckSlides.length) + 1} / {deckSlides.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSlideIdx((i) => (i + 1) % deckSlides.length)}
                        className="p-1.5 border border-slate-300 bg-white hover:bg-slate-50"
                        title="Siguiente diapositiva"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* BROADCAST & PRESENTATION STAGE */}
                <div className={`relative overflow-hidden border border-slate-300 aspect-video ${activeBgObj.css}`}>
                  {/* Virtual Background Layer */}
                  {bgChoice === 'custom' && customBgUrl ? (
                    <img src={customBgUrl} alt="Fondo virtual personalizado" className="absolute inset-0 w-full h-full object-cover" />
                  ) : activeBgObj.url ? (
                    <img src={activeBgObj.url} alt={activeBgObj.label} referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover opacity-75" />
                  ) : null}

                  {/* Main Stage Content: Either Executive Presentation Slide OR Full Self-View Camera */}
                  {presentationMode ? (
                    <div className="relative z-10 w-full h-full p-4 sm:p-8 flex flex-col justify-between">
                      <div className="bg-white/95 border border-slate-300 shadow-lg p-4 sm:p-6 max-w-2xl my-auto">
                        {activeSlide.imageUrl ? (
                          <img src={activeSlide.imageUrl} alt={activeSlide.title} className="w-full max-h-64 object-contain" />
                        ) : (
                          <div className="space-y-2.5">
                            <span className="inline-block px-2 py-0.5 bg-[#00355F] text-white text-[10px] font-bold uppercase tracking-wider">
                              {activeSlide.tag}
                            </span>
                            <h2 className="text-base sm:text-xl font-bold text-[#0F172A] leading-snug">
                              {activeSlide.title}
                            </h2>
                            <p className="text-xs font-semibold text-[#0066CC]">{activeSlide.subtitle}</p>
                            <ul className="space-y-1.5 pt-1 text-xs text-slate-700">
                              {activeSlide.bullets.map((b, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Self-View Mirrored Webcam PIP during Presentation (So Presenter ALWAYS Sees Themselves!) */}
                      {cameraActive && (
                        <div className="absolute top-12 right-3 z-20 w-36 sm:w-48 aspect-video border-2 border-emerald-400 bg-black shadow-xl overflow-hidden">
                          <video
                            ref={stageVideoRef}
                            autoPlay
                            muted
                            playsInline
                            className="w-full h-full object-cover -scale-x-100"
                          />
                          <div className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-[#0B162C]/85 text-[9px] font-bold text-emerald-300">
                            Mi Cámara (Vista Propia)
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {cameraActive ? (
                        <div className="relative z-10 w-full h-full">
                          <video
                            ref={stageVideoRef}
                            autoPlay
                            muted
                            playsInline
                            className={`w-full h-full object-cover -scale-x-100 ${
                              bgChoice !== 'studio' || customBgUrl ? 'opacity-90' : ''
                            }`}
                          />
                          <div className="absolute top-12 left-3 z-20 px-2.5 py-1 bg-emerald-700/90 text-white text-[11px] font-bold">
                            Vista Propia Activa · Cámara Espejo en Vivo
                          </div>
                        </div>
                      ) : (
                        <div className="relative z-10 w-full h-full flex flex-col items-center justify-center text-white text-center px-6">
                          <div className="w-16 h-16 rounded-full bg-[#00355F]/90 border-2 border-sky-400 flex items-center justify-center mb-2">
                            <VideoOff className="w-7 h-7 text-sky-300" />
                          </div>
                          <p className="text-sm font-bold">Cámara del Expositor Apagada</p>
                          <p className="text-xs text-slate-200 max-w-md mt-1">
                            Presiona &ldquo;Activar Cámara&rdquo; abajo para verte en vivo sobre el fondo virtual seleccionado.
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0B162C]/85 via-transparent to-[#0B162C]/45 pointer-events-none" />

                  {/* Top Telemetry + LIVE RECORDING HUD */}
                  <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 text-white">
                    <div className="text-[11px] font-mono-tabular bg-[#0B162C]/90 px-3 py-1.5 border border-white/20">
                      {selectedConference?.mode} · En Sala: {totalConnectedNow} · Fondo: {bgChoice === 'custom' ? 'Personalizado' : activeBgObj.label}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isRecording && (
                        <div className="inline-flex items-center gap-2 text-[11px] font-mono-tabular bg-rose-700 border border-rose-300 px-3 py-1 shadow">
                          <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                          <span className="font-bold">REC {formatTimer(recordingSec)}</span>
                          <span className="hidden sm:inline text-rose-100 font-sans font-medium">
                            | Grabando: {recordingLabel}
                          </span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setSignBoxEnabled((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold border ${
                          signBoxEnabled ? 'bg-[#0066CC] text-white border-sky-300' : 'bg-[#0B162C]/80 text-slate-200 border-white/20'
                        }`}
                      >
                        <Hand className="w-3.5 h-3.5" />
                        {signBoxEnabled ? 'Señas Activo' : 'Activar Señas'}
                      </button>
                    </div>
                  </div>

                  {/* Floating Reaction */}
                  {floatingReaction && (
                    <div className="absolute right-10 bottom-28 z-30 text-4xl animate-bounce pointer-events-none">
                      {floatingReaction}
                    </div>
                  )}

                  {/* TV-CHANNEL LOWER-THIRD SPEAKER CHYRON (BOTTOM-LEFT) */}
                  <div className="absolute left-3 bottom-14 z-20 max-w-md sm:max-w-lg shadow-2xl border-l-4 border-amber-400 bg-[#071021]/95 text-white overflow-hidden">
                    <div className="px-3 py-1 bg-[#00355F] flex items-center justify-between gap-3 text-[10px]">
                      <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-300">
                        <Tv className="w-3 h-3" />
                        EN VIVO · HABLANDO AHORA
                      </span>
                      <span className="font-semibold text-sky-200 truncate">{activeSpeakerInfo.brand}</span>
                    </div>
                    <div className="px-3 py-2 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold tracking-tight text-white leading-none">
                          {activeSpeakerInfo.name}
                        </p>
                        <span className={`px-1.5 py-0.5 text-[9px] font-bold ${activeSpeakerInfo.isMicOn ? 'bg-emerald-600 text-white' : 'bg-rose-700 text-white'}`}>
                          {activeSpeakerInfo.isMicOn ? 'MIC ON' : 'SILENCIO'}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-sky-300">
                        {activeSpeakerInfo.position}
                      </p>
                      <p className="text-[10px] font-mono-tabular text-slate-200 pt-0.5">
                        Tel: {activeSpeakerInfo.phone} · Web: {activeSpeakerInfo.website} · {activeSpeakerInfo.email}
                      </p>
                    </div>
                  </div>

                  {/* Accessibility Sign Language Box (Docked Bottom-Right above toolbar) */}
                  {signBoxEnabled && (
                    <div className="absolute right-3 bottom-14 z-20 w-64 sm:w-72 shadow-2xl">
                      <SignLanguageInterpreterBox
                        glosses={transResult.signLanguageGloss}
                        subtitleText={transResult.translatedText}
                        targetLanguageName={targetLang}
                        isSpeaking={isBotSpeaking}
                        compact
                      />
                    </div>
                  )}

                  {/* Bottom Studio Action Toolbar */}
                  <div className="absolute bottom-2.5 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void toggleCamera()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-[#0F172A] hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        <Video className="w-3.5 h-3.5 text-[#0066CC]" />
                        {cameraActive ? 'Apagar Mi Cámara' : 'Activar Mi Cámara'}
                      </button>
                      <button
                        type="button"
                        onClick={toggleHostMic}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                          micActive ? 'bg-slate-800 text-white' : 'bg-rose-700 text-white'
                        }`}
                      >
                        {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                        {micActive ? 'Mic ON' : 'Silenciado'}
                      </button>
                      <button
                        type="button"
                        onClick={takeSnapshot}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#0066CC] text-white hover:bg-[#0052A3] whitespace-nowrap shrink-0"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Foto
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleRecording()}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 ${
                          isRecording ? 'bg-rose-600 ring-2 ring-rose-300' : 'bg-slate-900 hover:bg-slate-800'
                        }`}
                      >
                        {isRecording ? <Square className="w-3 h-3" /> : <Circle className="w-3 h-3 fill-rose-500 text-rose-500" />}
                        {isRecording ? `Detener (${formatTimer(recordingSec)})` : 'Grabar Sesión'}
                      </button>
                    </div>

                    <select
                      aria-label="Escala de capacidad"
                      value={capacityIdx}
                      onChange={(e) => setCapacityIdx(Number(e.target.value))}
                      className="px-2.5 py-1.5 text-xs bg-[#0B162C]/90 text-white border border-white/20"
                    >
                      {CAPACITY_TIERS.map((tier, idx) => (
                        <option key={tier.label} value={idx}>{tier.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {cameraError && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2">
                    {cameraError}
                  </p>
                )}

                {isRecording && (
                  <div className="p-3 bg-rose-50 border border-rose-300 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-rose-900 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
                      <span>Grabación Activa:</span>
                      <span className="font-normal">{recordingLabel}</span>
                    </div>
                    <span className="font-mono-tabular font-bold text-rose-700">
                      Tiempo transcurrido: {formatTimer(recordingSec)}
                    </span>
                  </div>
                )}

                {/* Virtual Background Selector + Custom Persistent Upload */}
                <div className="p-4 border border-slate-200 bg-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-[#0066CC]" />
                      <h2 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                        Fondos Virtuales Prediseñados y Fondo Propio Guardado
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#0066CC] text-[#0066CC] hover:bg-sky-50 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {customBgUrl ? 'Cambiar Fondo Guardado' : 'Subir y Guardar Fondo'}
                        <input type="file" accept="image/*" onChange={handleUploadCustomBackground} className="hidden" />
                      </label>
                      {customBgUrl && (
                        <button
                          type="button"
                          onClick={clearCustomBackground}
                          className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 text-slate-600 hover:bg-slate-50"
                        >
                          Restablecer
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => setBgChoice(bg.id)}
                        className={`px-3 py-1.5 text-xs font-medium border ${
                          bgChoice === bg.id
                            ? 'bg-[#00355F] text-white border-[#00355F]'
                            : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {bg.label}
                      </button>
                    ))}
                    {customBgUrl && (
                      <button
                        type="button"
                        onClick={() => setBgChoice('custom')}
                        className={`px-3 py-1.5 text-xs font-semibold border ${
                          bgChoice === 'custom'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        }`}
                      >
                        Mi Fondo Personalizado
                      </button>
                    )}
                  </div>
                </div>

                {/* Captures & Recording Downloads */}
                {(snapshots.length > 0 || recordedUrl) && (
                  <div className="p-4 border border-slate-200 bg-white space-y-3">
                    <h3 className="text-xs font-bold text-slate-700">Evidencias y Grabación de Sesión</h3>
                    <div className="flex flex-wrap gap-3 items-start">
                      {snapshots.map((src, i) => (
                        <div key={i} className="w-36 border border-slate-200">
                          <img src={src} alt={`Captura ${i + 1}`} className="w-full h-20 object-cover" />
                          <a href={src} download={`jjm-sesion-foto-${i + 1}.png`} className="block text-center py-1 text-[11px] font-medium bg-slate-50 text-[#0066CC]">
                            Descargar PNG
                          </a>
                        </div>
                      ))}
                      {recordedUrl && (
                        <div className="p-3 border border-sky-200 bg-sky-50 space-y-2 max-w-sm">
                          <p className="text-[11px] font-bold text-[#00355F]">
                            Grabación Completa ({formatTimer(recordingSec)} · {recordingLabel})
                          </p>
                          <video src={recordedUrl} controls className="w-full h-28 bg-black" />
                          <a href={recordedUrl} download="jjm-videoconferencia.webm" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0066CC] underline">
                            <Download className="w-3.5 h-3.5" />
                            Descargar Video (.webm)
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* When Right Sidebar is hidden, still render Chat cleanly below stage if open */}
                {!showRightPanel && showChatPanel && renderChatPanel()}
              </div>

              {/* COLLAPSIBLE RIGHT SIDEBAR: CONNECTED CAMERAS + MIC/CAM CONTROLS + CHAT */}
              {showRightPanel && (
                <div className="lg:col-span-4 space-y-5">
                  <div className="border border-slate-200 bg-white overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200 bg-[#00355F] text-white flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="w-4 h-4 text-emerald-300 shrink-0" />
                        <h3 className="text-xs font-bold uppercase tracking-wider truncate">
                          Conectados ({onlineParticipants.length + 1}) · Cámaras
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowAllRoster((v) => !v)}
                          className="px-2 py-0.5 text-[10px] font-semibold bg-white/10 text-sky-100 hover:bg-white/20"
                        >
                          {showAllRoster ? 'Solo En Vivo' : `Todos (${participants.length})`}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRightPanel(false)}
                          className="px-2 py-0.5 text-[10px] font-semibold bg-rose-600 text-white hover:bg-rose-700"
                          title="Quitar listado derecho"
                        >
                          Quitar
                        </button>
                      </div>
                    </div>

                    <div className="p-3 space-y-2.5 max-h-[420px] overflow-y-auto bg-[#F8FAFC]">
                      {/* Host Self-View Camera Card */}
                      <div className="border border-emerald-400 bg-[#0B162C] text-white p-2.5 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-emerald-300">Tú · {userName} (Expositor)</span>
                          <button
                            type="button"
                            onClick={() => setActiveSpeakerId('HOST')}
                            className={`px-2 py-0.5 text-[10px] font-bold ${
                              activeSpeakerId === 'HOST'
                                ? 'bg-amber-400 text-[#0B162C]'
                                : 'bg-white/15 text-white hover:bg-white/25'
                            }`}
                          >
                            {activeSpeakerId === 'HOST' ? 'En Cintillo TV' : 'Dar Voz TV'}
                          </button>
                        </div>

                        <div className="relative aspect-video bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center">
                          {cameraActive ? (
                            <video
                              ref={sidebarVideoRef}
                              autoPlay
                              muted
                              playsInline
                              className="w-full h-full object-cover -scale-x-100"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => void toggleCamera()}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0066CC] text-white text-[11px] font-semibold"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Encender Mi Cámara
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Participant Camera Tiles with Individual Mic / Camera / TV-Speaker Controls */}
                      {rosterToDisplay.map((p) => (
                        <div
                          key={p.id}
                          className={`border p-2.5 space-y-2 transition-colors ${
                            activeSpeakerId === p.id
                              ? 'border-amber-500 bg-amber-50/40'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          {/* Simulated Live Participant Camera Frame */}
                          <div className="relative aspect-video bg-gradient-to-br from-[#00223E] to-[#0B162C] border border-slate-300 overflow-hidden flex items-center justify-center text-white">
                            {p.cameraEnabled ? (
                              <div className="w-full h-full flex flex-col items-center justify-center relative">
                                <div className="w-12 h-12 rounded-full bg-[#0066CC] border-2 border-sky-300 flex items-center justify-center text-sm font-bold">
                                  {p.name
                                    .split(' ')
                                    .slice(0, 2)
                                    .map((w) => w[0])
                                    .join('')}
                                </div>
                                <span className="mt-1 text-[10px] text-sky-200 font-medium">
                                  Cámara Activa · {p.deviceType}
                                </span>
                                {p.micEnabled && (
                                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-emerald-600 text-[9px] font-bold">
                                    AUDIO VIVO
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center text-slate-400">
                                <VideoOff className="w-5 h-5 mb-1" />
                                <span className="text-[10px]">Cámara Desactivada</span>
                              </div>
                            )}

                            <div className="absolute bottom-0 left-0 right-0 px-2 py-1 bg-black/75 flex items-center justify-between text-[10px]">
                              <span className="font-semibold truncate">{p.name}</span>
                              <span className="text-sky-300 font-mono-tabular shrink-0">{p.city.split(',')[0]}</span>
                            </div>
                          </div>

                          <div className="text-[10px] text-slate-600 truncate">
                            {p.roleTitle || 'Participante'} · {p.company}
                          </div>

                          {/* Individual Participant Audio / Video / TV Speaker Controls */}
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => toggleParticipantMedia(p.id, 'mic')}
                              className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold border ${
                                p.micEnabled
                                  ? 'bg-[#00355F] text-white border-[#00355F]'
                                  : 'bg-rose-50 text-rose-700 border-rose-300'
                              }`}
                            >
                              {p.micEnabled ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
                              {p.micEnabled ? 'Mic ON' : 'Silenciado'}
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleParticipantMedia(p.id, 'camera')}
                              className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold border ${
                                p.cameraEnabled
                                  ? 'bg-[#0066CC] text-white border-[#0066CC]'
                                  : 'bg-slate-100 text-slate-600 border-slate-300'
                              }`}
                            >
                              {p.cameraEnabled ? <Video className="w-3 h-3" /> : <VideoOff className="w-3 h-3" />}
                              {p.cameraEnabled ? 'Cam ON' : 'Cam OFF'}
                            </button>

                            <button
                              type="button"
                              onClick={() => setActiveSpeakerId(p.id)}
                              className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold border ${
                                activeSpeakerId === p.id
                                  ? 'bg-amber-400 text-[#0B162C] border-amber-500 font-bold'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <Tv className="w-3 h-3" />
                              {activeSpeakerId === p.id ? 'Al Aire' : 'Dar Voz'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedParticipantId(p.id);
                                setActiveTab('expedientes');
                              }}
                              className="px-2 py-1 text-[10px] font-semibold border border-slate-300 text-[#00355F] hover:bg-slate-100 ml-auto"
                            >
                              Expediente
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Rich Emitir Chat inside Right Column */}
                  {showChatPanel && renderChatPanel()}
                </div>
              )}
            </div>

            {/* FULL-WIDTH: 215+ WORLD LANGUAGES REAL-TIME TRANSLATOR & SELF-LEARNING VOICE CHATBOT */}
            <VoiceTranslatorChatbot
              sourceLangName={sourceLang}
              targetLangName={targetLang}
              onLanguagesChange={(src, tgt) => {
                setSourceLang(src);
                setTargetLang(tgt);
              }}
              onTranslationOutput={(translatedText, signGloss) => {
                const normalizedGloss =
                  signGloss.length > 0
                    ? signGloss
                    : [{ gloss: 'TRADUCCIÓN', gestureType: 'concepto' }];
                setTransResult({
                  translatedText,
                  signLanguageGloss: normalizedGloss,
                });
                setSignGlosses(normalizedGloss);
                setSignSubtitle(translatedText);
              }}
            />

            {/* Selective 33-Social-Network Broadcast + Auto-Link to Publicaciones */}
            <div className="p-5 border border-slate-200 bg-white space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Radio className="w-4 h-4 text-rose-600" />
                    <h2 className="text-sm font-bold text-[#0F172A]">
                      Transmisión Selectiva a las 33 Redes Sociales y Publicaciones
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500">
                    Elija exactamente en cuáles redes transmitir en vivo; se enlazará automáticamente con el módulo de Publicaciones.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={selectAll33Networks}
                    className="px-2.5 py-1.5 text-[11px] font-semibold border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  >
                    Todas (33)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedNetworks([])}
                    className="px-2.5 py-1.5 text-[11px] font-semibold border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                  >
                    Limpiar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
                {networkCatalog.map((cat) => (
                  <div key={cat.id} className="p-3 border border-slate-200 bg-slate-50 space-y-2">
                    <p className="text-[11px] font-bold text-[#00355F]">
                      {cat.number}. {cat.title}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {cat.platforms.map((plat) => {
                        const checked = selectedNetworks.includes(plat.id);
                        return (
                          <label
                            key={plat.id}
                            className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] border cursor-pointer ${
                              checked
                                ? 'bg-[#00355F] text-white border-[#00355F]'
                                : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleNetwork(plat.id)}
                              className="sr-only"
                            />
                            <span>{plat.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <span className="text-xs font-mono-tabular text-slate-700">
                  Redes seleccionadas para transmisión: <strong>{selectedNetworks.length} / 33</strong>
                  {selectedConference?.linkedPublicationId && ` · Publicación: ${selectedConference.linkedPublicationId}`}
                </span>
                <button
                  type="button"
                  onClick={() => void handleBroadcastConference()}
                  disabled={broadcasting || selectedNetworks.length === 0}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0066CC] text-white hover:bg-[#0052A3] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Radio className="w-3.5 h-3.5" />
                  {broadcasting ? 'Transmitiendo y Publicando...' : 'Transmitir y Enlazar a Publicaciones'}
                </button>
              </div>
              {broadcastFeedback && (
                <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 p-2.5">
                  {broadcastFeedback}
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'pizarra' && (
          <ScientificWhiteboardAndSim
            activeSessionId={activeSessionId}
            userName={userName}
            strokes={activeSession?.strokes || []}
            wsRef={wsRef}
            canvasRef={canvasRef}
            onClearLocalStrokes={() =>
              setSessions((prev) => prev.map((s) => (s.id === activeSessionId ? { ...s, strokes: [] } : s)))
            }
          />
        )}

        {activeTab === 'expedientes' && (
          <div className="space-y-6">
            {/* 1. Conference Dossiers + Pre-Recorded Attendance + Charity Foundations */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#0066CC]" />
                    <h2 className="text-sm font-bold text-[#0F172A]">
                      Expedientes de Videoconferencias, Cursos y Costos con Causa Social
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNewConfForm((v) => !v)}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#00355F] text-white hover:bg-[#00223E]"
                  >
                    {showNewConfForm ? 'Cerrar Formulario' : '+ Alta de Conferencia / Curso'}
                  </button>
                </div>

                {showNewConfForm && (
                  <form onSubmit={handleCreateConference} className="p-4 bg-slate-50 border border-slate-200 space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Título del curso, diplomado o conferencia..."
                        value={newConf.title}
                        onChange={(e) => setNewConf({ ...newConf, title: e.target.value })}
                        className="px-3 py-2 border border-slate-300 bg-white sm:col-span-2"
                      />
                      <select
                        value={newConf.category}
                        onChange={(e) => setNewConf({ ...newConf, category: e.target.value as ConferenceEventRecord['category'] })}
                        className="px-3 py-2 border border-slate-300 bg-white"
                      >
                        <option value="Curso">Curso</option>
                        <option value="Diplomado">Diplomado</option>
                        <option value="Certificación">Certificación</option>
                        <option value="Capacitación">Capacitación</option>
                        <option value="Conferencia">Conferencia</option>
                      </select>
                      <select
                        value={newConf.mode}
                        onChange={(e) => setNewConf({ ...newConf, mode: e.target.value as ConferenceEventRecord['mode'] })}
                        className="px-3 py-2 border border-slate-300 bg-white"
                      >
                        <option value="En Vivo">En Vivo</option>
                        <option value="Híbrida">Híbrida (Multi-Día)</option>
                        <option value="Pregrabada">Pregrabada (Bajo Demanda)</option>
                      </select>
                      <input
                        type="date"
                        value={newConf.date}
                        onChange={(e) => setNewConf({ ...newConf, date: e.target.value })}
                        className="px-3 py-2 border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Horario (ej. 10:00 - 13:00)"
                        value={newConf.schedule}
                        onChange={(e) => setNewConf({ ...newConf, schedule: e.target.value })}
                        className="px-3 py-2 border border-slate-300 bg-white"
                      />
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">Días (Define clave única vs multi-día)</label>
                        <input
                          type="number"
                          min={1}
                          max={90}
                          value={newConf.durationDays}
                          onChange={(e) => setNewConf({ ...newConf, durationDays: Number(e.target.value) })}
                          className="w-full px-3 py-2 border border-slate-300 bg-white font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">Costo del Curso (MXN)</label>
                        <input
                          type="number"
                          min={0}
                          value={newConf.costMxn}
                          onChange={(e) => setNewConf({ ...newConf, costMxn: Number(e.target.value) })}
                          className="w-full px-3 py-2 border border-slate-300 bg-white font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">% Donación a Fundación/A.C.</label>
                        <input
                          type="number"
                          min={0}
                          max={50}
                          value={newConf.donationPct}
                          onChange={(e) => setNewConf({ ...newConf, donationPct: Number(e.target.value) })}
                          className="w-full px-3 py-2 border border-slate-300 bg-white font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">Fundación / Asociación Civil Beneficiaria</label>
                        <select
                          value={newConf.foundationId}
                          onChange={(e) => setNewConf({ ...newConf, foundationId: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-300 bg-white"
                        >
                          {foundations.map((f) => (
                            <option key={f.id} value={f.id}>{f.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button type="submit" className="px-4 py-2 bg-[#0066CC] text-white font-semibold">
                      Guardar Expediente de Videoconferencia
                    </button>
                  </form>
                )}

                <div className="space-y-2.5">
                  {conferences.map((conf) => {
                    const found = foundations.find((f) => f.id === conf.foundationId);
                    const donationMxn = Math.round((conf.costMxn * conf.donationPct) / 100);
                    return (
                      <div
                        key={conf.id}
                        className={`p-3.5 border transition-colors ${
                          selectedConfId === conf.id ? 'border-[#00355F] bg-sky-50/40' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-slate-500">
                              <span className="font-bold text-[#00355F]">{conf.id}</span>
                              <span>· {conf.mode}</span>
                              <span>· {conf.date} ({conf.schedule})</span>
                              <span>· {conf.durationDays} día(s) / {conf.durationHours}h</span>
                            </div>
                            <h3 className="text-sm font-bold text-[#0F172A] mt-0.5">{conf.title}</h3>
                            <p className="text-xs text-slate-600 mt-0.5">Instructor: {conf.instructor}</p>
                          </div>
                          <div className="text-right font-mono-tabular">
                            <p className="text-sm font-bold text-[#0F172A]">${conf.costMxn.toLocaleString('es-MX')} MXN</p>
                            {conf.donationPct > 0 && found && (
                              <p className="text-[11px] font-semibold text-emerald-700">
                                {conf.donationPct}% (${donationMxn.toLocaleString('es-MX')}) → {found.name.slice(0, 26)}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-[11px] text-slate-500">
                            Redes configuradas: {conf.selectedNetworks.length} / 33
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedConfId(conf.id);
                              setActiveSessionId(conf.roomId);
                            }}
                            className="px-3 py-1 text-[11px] font-semibold border border-[#00355F] text-[#00355F] hover:bg-[#00355F] hover:text-white"
                          >
                            Seleccionar Expediente
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pre-recorded Session Playback & Deferred Attendance Logging */}
                <div className="p-4 border border-sky-200 bg-sky-50/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <PlayCircle className="w-4 h-4 text-[#0066CC]" />
                    <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                      Sesiones Pregrabadas y Registro de Asistencia Diferida
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <input
                      type="text"
                      value={prerecordedName}
                      onChange={(e) => setPrerecordedName(e.target.value)}
                      placeholder="Nombre completo"
                      className="px-2.5 py-1.5 border border-slate-300 bg-white"
                    />
                    <input
                      type="email"
                      value={prerecordedEmail}
                      onChange={(e) => setPrerecordedEmail(e.target.value)}
                      placeholder="Correo registrado"
                      className="px-2.5 py-1.5 border border-slate-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleLogPrerecordedAttendance()}
                      className="px-3 py-1.5 bg-[#0066CC] text-white font-semibold hover:bg-[#0052A3]"
                    >
                      Registrar Asistencia Pregrabada
                    </button>
                  </div>
                  {prerecordedFeedback && <p className="text-xs font-medium text-emerald-700">{prerecordedFeedback}</p>}
                </div>
              </div>

              {/* Right 5 Cols: Charity Foundations Registry + Pre-Registration Screen 2 + Unique Key Validator */}
              <div className="lg:col-span-5 space-y-5">
                <div className="border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <div className="flex items-center gap-2">
                      <HeartHandshake className="w-4 h-4 text-emerald-700" />
                      <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                        Fundaciones y Asociaciones Civiles Dadas de Alta
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewFoundationForm((v) => !v)}
                      className="text-[11px] font-semibold text-[#0066CC] hover:underline"
                    >
                      {showNewFoundationForm ? 'Cancelar' : '+ Alta A.C.'}
                    </button>
                  </div>

                  {showNewFoundationForm && (
                    <form onSubmit={handleCreateFoundation} className="p-3 bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <input type="text" required placeholder="Razón Social Fundación / A.C." value={newFoundation.name} onChange={(e) => setNewFoundation({ ...newFoundation, name: e.target.value })} className="w-full px-2.5 py-1.5 border border-slate-300 bg-white" />
                      <input type="text" required placeholder="Causa Social" value={newFoundation.cause} onChange={(e) => setNewFoundation({ ...newFoundation, cause: e.target.value })} className="w-full px-2.5 py-1.5 border border-slate-300 bg-white" />
                      <div className="grid grid-cols-2 gap-2">
                        <input type="text" required placeholder="RFC Donataria" value={newFoundation.rfc} onChange={(e) => setNewFoundation({ ...newFoundation, rfc: e.target.value })} className="px-2.5 py-1.5 border border-slate-300 bg-white" />
                        <input type="text" placeholder="CLUNI / Registro" value={newFoundation.cluniOrRegistry} onChange={(e) => setNewFoundation({ ...newFoundation, cluniOrRegistry: e.target.value })} className="px-2.5 py-1.5 border border-slate-300 bg-white" />
                      </div>
                      <button type="submit" className="w-full py-1.5 bg-emerald-700 text-white font-semibold">Registrar Fundación / A.C.</button>
                    </form>
                  )}

                  <div className="space-y-2">
                    {foundations.map((f) => (
                      <div key={f.id} className="p-2.5 border border-slate-200 bg-slate-50 text-xs flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-[#0F172A] truncate">{f.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{f.cause} · RFC: {f.rfc}</p>
                        </div>
                        <div className="text-right font-mono-tabular shrink-0">
                          <p className="text-xs font-bold text-emerald-700">${f.accumulatedDonationMxn.toLocaleString('es-MX')}</p>
                          <p className="text-[10px] text-slate-500">Recaudado</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Screen 2: Pre-Registration Form + Unique Single-Use / Multi-Day Key */}
                <div className="border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                    <KeyRound className="w-4 h-4 text-[#0066CC]" />
                    <div>
                      <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                        Pantalla 2 · Pre-Registro, Alertas Móviles y Clave Única
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Si el curso dura 1 día genera llave de Uso Único; si es multi-día cubre todo el periodo.
                      </p>
                    </div>
                  </div>
                  <form onSubmit={handleRegisterParticipant} className="space-y-2 text-xs">
                    <input type="text" required placeholder="Nombre completo del participante" value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} className="w-full px-2.5 py-1.5 border border-slate-300" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="email" required placeholder="Correo electrónico" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} className="px-2.5 py-1.5 border border-slate-300" />
                      <input type="text" required placeholder="Celular / WhatsApp" value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} className="px-2.5 py-1.5 border border-slate-300" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" placeholder="Empresa / Institución" value={regForm.company} onChange={(e) => setRegForm({ ...regForm, company: e.target.value })} className="px-2.5 py-1.5 border border-slate-300" />
                      <input type="text" placeholder="Ciudad (Geolocalización)" value={regForm.city} onChange={(e) => setRegForm({ ...regForm, city: e.target.value })} className="px-2.5 py-1.5 border border-slate-300" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" placeholder="Nombre Jefe Inmediato" value={regForm.supervisorName} onChange={(e) => setRegForm({ ...regForm, supervisorName: e.target.value })} className="px-2.5 py-1.5 border border-slate-300" />
                      <input type="email" placeholder="Correo Jefe Inmediato" value={regForm.supervisorEmail} onChange={(e) => setRegForm({ ...regForm, supervisorEmail: e.target.value })} className="px-2.5 py-1.5 border border-slate-300" />
                    </div>
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-700 py-1">
                      <label className="inline-flex items-center gap-1.5">
                        <input type="checkbox" checked={regForm.wantsCertificate} onChange={(e) => setRegForm({ ...regForm, wantsCertificate: e.target.checked })} />
                        Solicitar Constancia Oficial
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input type="checkbox" checked={regForm.wantsMobileAlerts} onChange={(e) => setRegForm({ ...regForm, wantsMobileAlerts: e.target.checked })} />
                        Recibir avisos al celular
                      </label>
                    </div>
                    <button type="submit" className="w-full py-2 bg-[#00355F] text-white font-semibold hover:bg-[#00223E]">
                      Inscribir y Generar Clave / Contraseña Única
                    </button>
                  </form>

                  {regFeedback && <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 p-2">{regFeedback}</p>}

                  {createdKeyBundle && (
                    <div className="p-3 bg-[#0B162C] text-white text-xs space-y-1 font-mono-tabular">
                      <p className="text-sky-300 font-bold">Llave Generada ({createdKeyBundle.keyType})</p>
                      <p>Clave: {createdKeyBundle.accessKey} · Contraseña: {createdKeyBundle.passcode}</p>
                      <p className="text-[11px] text-slate-300">Vigencia: {createdKeyBundle.validFrom} al {createdKeyBundle.validUntil}</p>
                    </div>
                  )}

                  {/* Validate Access Key */}
                  <form onSubmit={handleVerifyKey} className="pt-2 border-t border-slate-200 space-y-2 text-xs">
                    <p className="font-semibold text-slate-700">Validar Llave de Acceso en Sala:</p>
                    <div className="flex gap-2">
                      <input type="text" placeholder="Clave (JJM-KEY-...)" value={verifyKeyInput} onChange={(e) => setVerifyKeyInput(e.target.value)} className="flex-1 px-2 py-1.5 border border-slate-300 font-mono-tabular" />
                      <input type="text" placeholder="Contraseña" value={verifyPassInput} onChange={(e) => setVerifyPassInput(e.target.value)} className="flex-1 px-2 py-1.5 border border-slate-300 font-mono-tabular" />
                      <button type="submit" className="px-3 py-1.5 bg-[#0066CC] text-white font-semibold">Validar</button>
                    </div>
                    {verifyFeedback && <p className="text-[11px] text-[#00355F] font-medium">{verifyFeedback}</p>}
                  </form>
                </div>
              </div>
            </div>

            {/* 2. Individual Participant Dossier + Real-Time Geo-Traceability Map */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#0066CC]" />
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      Expediente Individual de Participantes (Cursos, Pláticas, Frecuencia y Jefe Inmediato)
                    </h3>
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={participantSearch}
                      onChange={(e) => setParticipantSearch(e.target.value)}
                      placeholder="Buscar por nombre o ciudad..."
                      className="pl-7 pr-3 py-1 text-xs border border-slate-300"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {filteredParticipants.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedParticipantId(p.id)}
                      className={`px-2.5 py-1.5 text-xs font-medium border ${
                        selectedParticipant?.id === p.id
                          ? 'bg-[#00355F] text-white border-[#00355F]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {p.name} ({p.frequencyPct}%)
                    </button>
                  ))}
                </div>

                {selectedParticipant && (
                  <div className="p-4 border border-slate-200 bg-[#F6F7F9] space-y-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="text-base font-bold text-[#0F172A]">{selectedParticipant.name}</h4>
                        <p className="text-slate-600">{selectedParticipant.company} · {selectedParticipant.city}, {selectedParticipant.country}</p>
                        <p className="text-[11px] text-slate-500 font-mono-tabular">
                          Tel: {selectedParticipant.phone} · Dispositivo: {selectedParticipant.deviceType} · Clave: {selectedParticipant.accessKey} ({selectedParticipant.keyType})
                        </p>
                      </div>
                      <div className="flex gap-3 font-mono-tabular text-center">
                        <div className="px-3 py-1.5 bg-white border border-slate-200">
                          <p className="text-[10px] text-slate-500">Cursos/Pláticas</p>
                          <p className="text-sm font-bold text-[#00355F]">{selectedParticipant.coursesTakenCount}</p>
                        </div>
                        <div className="px-3 py-1.5 bg-white border border-slate-200">
                          <p className="text-[10px] text-slate-500">Frecuencia</p>
                          <p className="text-sm font-bold text-emerald-700">{selectedParticipant.frequencyPct}%</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-bold text-[#00355F]">Historial de Cursos y Conferencias Asistidas:</p>
                      {selectedParticipant.attendedEvents.map((ev, idx) => (
                        <div key={idx} className="p-2 bg-white border border-slate-200 flex items-center justify-between gap-2">
                          <span>[{ev.mode}] {ev.title}</span>
                          <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">{ev.date} · {ev.verifiedBy}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-300 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-700">
                          Jefe Inmediato: {selectedParticipant.supervisorName} ({selectedParticipant.supervisorEmail})
                        </p>
                        {selectedParticipant.supervisorNotifiedAt && (
                          <p className="text-[11px] text-emerald-700">
                            Último reporte remitido el: {selectedParticipant.supervisorNotifiedAt}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCertName(selectedParticipant.name);
                            setActiveTab('encuestas');
                          }}
                          className="px-3 py-1.5 border border-[#00355F] text-[#00355F] bg-white font-semibold"
                        >
                          Emitir Constancia
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleNotifySupervisor(selectedParticipant.id)}
                          className="px-3 py-1.5 bg-[#0066CC] text-white font-semibold hover:bg-[#0052A3]"
                        >
                          Enviar Reporte a Jefe Inmediato
                        </button>
                      </div>
                    </div>
                    {supervisorFeedback && (
                      <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 p-2">
                        {supervisorFeedback}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Real-Time Geo-Traceability Map */}
              <div className="lg:col-span-5 border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                  <Globe className="w-4 h-4 text-[#0066CC]" />
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      Trazabilidad Georreferencial en Tiempo Real
                    </h3>
                    <p className="text-xs text-slate-500">Origen e impacto geográfico de asistentes conectados (Web, Android, iOS)</p>
                  </div>
                </div>

                <div className="bg-[#071021] border border-slate-800 p-2">
                  <svg viewBox="0 0 600 260" className="w-full h-52">
                    {[65, 130, 195].map((y) => (
                      <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="rgba(148,163,184,0.18)" strokeDasharray="3 3" />
                    ))}
                    {[150, 300, 450].map((x) => (
                      <line key={x} x1={x} y1="0" x2={x} y2="260" stroke="rgba(148,163,184,0.18)" strokeDasharray="3 3" />
                    ))}
                    <path d="M70,45 L175,45 L195,95 L155,140 L125,130 L95,95 Z" fill="#132A4A" stroke="#334155" />
                    <path d="M165,142 L215,142 L230,195 L190,235 L170,190 Z" fill="#132A4A" stroke="#334155" />
                    <path d="M275,48 L355,48 L365,92 L290,95 Z" fill="#132A4A" stroke="#334155" />
                    <path d="M365,55 L520,55 L535,145 L420,145 Z" fill="#132A4A" stroke="#334155" />

                    {participants.map((p) => {
                      const pt = projectPoint(p.lat, p.lng);
                      return (
                        <g key={p.id} onClick={() => setSelectedParticipantId(p.id)} className="cursor-pointer">
                          <circle cx={pt.x} cy={pt.y} r="9" fill="rgba(56,189,248,0.25)" />
                          <circle cx={pt.x} cy={pt.y} r="4.5" fill={p.onlineNow ? '#34D399' : '#38BDF8'} stroke="#FFFFFF" strokeWidth="1" />
                          <text x={pt.x + 7} y={pt.y + 3} fill="#E2E8F0" fontSize="9" fontFamily="monospace">
                            {p.city.split(',')[0]}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="space-y-1.5 text-xs">
                  {participants.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-2 border border-slate-100 bg-slate-50">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A]">
                        <MapPin className="w-3.5 h-3.5 text-[#0066CC]" />
                        {p.city}, {p.country}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-600">
                        {p.lat.toFixed(2)}, {p.lng.toFixed(2)} · {p.deviceType}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'encuestas' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <ClipboardCheck className="w-5 h-5 text-[#0066CC]" />
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Encuestas de Satisfacción (Antes, Durante, Al Término y Seguimiento)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Para Asistentes e Instructores, con envío opcional automático al Jefe Inmediato.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitSurvey} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Nombre completo"
                    value={surveyForm.respondentName}
                    onChange={(e) => setSurveyForm({ ...surveyForm, respondentName: e.target.value })}
                    className="px-3 py-2 border border-slate-300"
                  />
                  <input
                    type="email"
                    placeholder="Correo electrónico"
                    value={surveyForm.respondentEmail}
                    onChange={(e) => setSurveyForm({ ...surveyForm, respondentEmail: e.target.value })}
                    className="px-3 py-2 border border-slate-300"
                  />
                  <select
                    value={surveyForm.respondentRole}
                    onChange={(e) => setSurveyForm({ ...surveyForm, respondentRole: e.target.value as 'Asistente' | 'Instructor' })}
                    className="px-3 py-2 border border-slate-300 bg-white"
                  >
                    <option value="Asistente">Rol: Asistente / Participante</option>
                    <option value="Instructor">Rol: Instructor / Expositor</option>
                  </select>
                  <select
                    value={surveyForm.phase}
                    onChange={(e) => setSurveyForm({ ...surveyForm, phase: e.target.value as ConferenceSurvey['phase'] })}
                    className="px-3 py-2 border border-slate-300 bg-white"
                  >
                    <option value="Antes">Momento: Antes del Curso</option>
                    <option value="Durante">Momento: Durante la Sesión</option>
                    <option value="Al Término">Momento: Al Término</option>
                    <option value="Seguimiento">Momento: Seguimiento Posterior</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Satisfacción (1-5)</label>
                    <input type="number" min={1} max={5} value={surveyForm.satisfactionScore} onChange={(e) => setSurveyForm({ ...surveyForm, satisfactionScore: Number(e.target.value) })} className="w-full px-2 py-1 border border-slate-300 bg-white font-mono-tabular" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Claridad (1-5)</label>
                    <input type="number" min={1} max={5} value={surveyForm.clarityScore} onChange={(e) => setSurveyForm({ ...surveyForm, clarityScore: Number(e.target.value) })} className="w-full px-2 py-1 border border-slate-300 bg-white font-mono-tabular" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Plataforma (1-5)</label>
                    <input type="number" min={1} max={5} value={surveyForm.platformScore} onChange={(e) => setSurveyForm({ ...surveyForm, platformScore: Number(e.target.value) })} className="w-full px-2 py-1 border border-slate-300 bg-white font-mono-tabular" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">NPS (1-10)</label>
                    <input type="number" min={1} max={10} value={surveyForm.recommendationNps} onChange={(e) => setSurveyForm({ ...surveyForm, recommendationNps: Number(e.target.value) })} className="w-full px-2 py-1 border border-slate-300 bg-white font-mono-tabular" />
                  </div>
                </div>

                <textarea
                  rows={2}
                  placeholder="Comentarios y retroalimentación sobre la capacitación..."
                  value={surveyForm.comments}
                  onChange={(e) => setSurveyForm({ ...surveyForm, comments: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300"
                />

                <label className="inline-flex items-center gap-2 text-slate-700">
                  <input type="checkbox" checked={surveyForm.sendToSupervisor} onChange={(e) => setSurveyForm({ ...surveyForm, sendToSupervisor: e.target.checked })} />
                  Remitir automáticamente resultados de la encuesta al Jefe Inmediato
                </label>

                <button type="submit" className="w-full py-2.5 bg-[#00355F] text-white font-semibold hover:bg-[#00223E]">
                  Guardar Evaluación en Expediente
                </button>
              </form>

              {surveyFeedback && (
                <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 p-2.5">
                  {surveyFeedback}
                </p>
              )}

              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-[#0066CC]" />
                  <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                    Resultados Recientes Registrados ({surveys.length})
                  </h3>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {surveys.map((s) => (
                    <div key={s.id} className="p-3 border border-slate-200 bg-slate-50 text-xs space-y-1">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="font-bold text-[#0F172A]">
                          {s.respondentName} ({s.respondentRole}) · Fase: {s.phase}
                        </span>
                        <span className="font-mono-tabular text-[#0066CC]">
                          Satisfacción {s.satisfactionScore}/5 · NPS {s.recommendationNps}/10
                        </span>
                      </div>
                      <p className="text-slate-600">{s.comments}</p>
                      <p className="text-[11px] text-slate-500">
                        {s.createdAt} · {s.sentToSupervisor ? 'Enviada al Jefe Inmediato' : 'Solo expediente interno'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <Award className="w-5 h-5 text-[#0066CC]" />
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">Emisión de Constancias y Reconocimientos</h2>
                  <p className="text-xs text-slate-500">Validación criptográfica SHA-256 instantánea JJM</p>
                </div>
              </div>

              <form onSubmit={issueCertificate} className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Nombre completo</label>
                  <input
                    type="text"
                    required
                    value={certName}
                    onChange={(e) => setCertName(e.target.value)}
                    placeholder="Ej. Dra. Sofía Mendoza Aguilar"
                    className="w-full px-3 py-2 border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tipo de Reconocimiento</label>
                  <select value={certRole} onChange={(e) => setCertRole(e.target.value)} className="w-full px-3 py-2 border border-slate-300 bg-white">
                    <option value="Participante Ejecutivo Certificado">Constancia de Participación Ejecutiva</option>
                    <option value="Reconocimiento Honorífico de Ponente">Reconocimiento de Ponente Magistral</option>
                    <option value="Certificación de Competencia Técnica">Certificación de Competencia ISO / CMMI</option>
                    <option value="Mención Especial de Liderazgo">Reconocimiento de Liderazgo e Innovación</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Horas académicas acreditadas</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={certHours}
                    onChange={(e) => setCertHours(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono-tabular border border-slate-300"
                  />
                </div>
                <button type="submit" className="w-full py-2.5 bg-[#0066CC] text-white font-semibold hover:bg-[#0052A3]">
                  Generar Constancia Oficial
                </button>
              </form>

              {issuedCert && (
                <div className="p-4 border-2 border-[#0B162C] bg-slate-50 space-y-2 text-center">
                  <div className="flex items-center justify-center gap-1.5 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    Documento Emitido y Registrado
                  </div>
                  <p className="text-[11px] font-semibold text-[#0066CC]">JJM TECNOLOGÍAS INNOVADORAS, S.A. DE C.V.</p>
                  <p className="text-base font-bold text-[#0F172A]">{issuedCert.participantName}</p>
                  <p className="text-xs text-slate-600">{issuedCert.role} · {issuedCert.hours} horas</p>
                  <p className="text-[11px] text-slate-500">{issuedCert.eventName}</p>
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] font-mono-tabular text-slate-500">
                    <span>Folio: {issuedCert.folio}</span>
                    <span>Hash: {issuedCert.verificationHash}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-100"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Imprimir / Guardar PDF
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
