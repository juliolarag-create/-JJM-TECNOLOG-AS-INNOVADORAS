import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calculator,
  Eraser,
  Image as ImageIcon,
  Mic,
  MicOff,
  MonitorUp,
  Pause,
  PenTool,
  PieChart,
  Play,
  RotateCcw,
  Sparkles,
  Video,
  Volume2,
} from 'lucide-react';
import type { ScientificBoardResult, WhiteboardStroke } from '../types';

// Safe mathematical expression parser (no eval)
function evaluateMathSafely(rawExpr: string): number {
  const normalized = rawExpr
    .replace(/π|pi/gi, String(Math.PI))
    .replace(/\be\b/g, String(Math.E))
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\^/g, '**')
    .replace(/√\(/g, 'sqrt(');

  let pos = 0;
  const str = normalized.replace(/\s+/g, '');

  function parseExpression(): number {
    let val = parseTerm();
    while (pos < str.length && (str[pos] === '+' || str[pos] === '-')) {
      const op = str[pos++];
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parsePower();
    while (pos < str.length && (str[pos] === '*' || str[pos] === '/')) {
      const op = str[pos++];
      const right = parsePower();
      val = op === '*' ? val * right : val / right;
    }
    return val;
  }

  function parsePower(): number {
    let val = parseFactor();
    if (str.slice(pos, pos + 2) === '**') {
      pos += 2;
      const right = parsePower();
      val = Math.pow(val, right);
    }
    return val;
  }

  function parseFactor(): number {
    if (str[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (str[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (str[pos] === '(') {
      pos++;
      const v = parseExpression();
      if (str[pos] === ')') pos++;
      return v;
    }
    const fnMatch = /^(sin|cos|tan|log|ln|sqrt|abs)\(/i.exec(str.slice(pos));
    if (fnMatch) {
      const fn = fnMatch[1].toLowerCase();
      pos += fn.length + 1;
      const arg = parseExpression();
      if (str[pos] === ')') pos++;
      if (fn === 'sin') return Math.sin((arg * Math.PI) / 180);
      if (fn === 'cos') return Math.cos((arg * Math.PI) / 180);
      if (fn === 'tan') return Math.tan((arg * Math.PI) / 180);
      if (fn === 'log') return Math.log10(arg);
      if (fn === 'ln') return Math.log(arg);
      if (fn === 'sqrt') return Math.sqrt(arg);
      if (fn === 'abs') return Math.abs(arg);
    }
    const numMatch = /^[0-9]+(\.[0-9]+)?/.exec(str.slice(pos));
    if (numMatch) {
      pos += numMatch[0].length;
      return parseFloat(numMatch[0]);
    }
    throw new Error('Expresión matemática inválida');
  }

  const res = parseExpression();
  if (Number.isNaN(res) || !Number.isFinite(res)) {
    throw new Error('Resultado indefinido');
  }
  return Math.round(res * 1000000) / 1000000;
}

function voiceSpokenToMath(spoken: string): string {
  return spoken
    .toLowerCase()
    .replace(/más|mas/g, '+')
    .replace(/menos/g, '-')
    .replace(/por|multiplicado por/g, '*')
    .replace(/entre|dividido por/g, '/')
    .replace(/raíz cuadrada de|raiz cuadrada de|raíz de|raiz de/g, 'sqrt(')
    .replace(/seno de/g, 'sin(')
    .replace(/coseno de/g, 'cos(')
    .replace(/tangente de/g, 'tan(')
    .replace(/logaritmo de/g, 'log(')
    .replace(/al cuadrado/g, '^2')
    .replace(/pi/g, 'pi')
    .replace(/[^0-9+\-*/().^sincotalgqrpie]/g, '');
}

const DEFAULT_SCIENTIFIC_RESULT: ScientificBoardResult = {
  title: 'Simulación de Carrito en Pendiente (Velocidad y Aceleración)',
  authorOrOrigin: 'Galileo Galilei / Isaac Newton (Cinemática Clásica)',
  branch: 'Física Mecánica · Plano Inclinado',
  canonicalFormula: 'v = d / t  |  a = g · sen(θ)',
  variables: [
    { symbol: 'θ', label: 'Ángulo de la pendiente', defaultValue: 25, unit: '°', description: 'Inclinación de la rampa respecto a la horizontal' },
    { symbol: 'd', label: 'Distancia recorrida', defaultValue: 40, unit: 'm', description: 'Longitud total del trayecto en la pendiente' },
    { symbol: 't', label: 'Tiempo transcurrido', defaultValue: 4.4, unit: 's', description: 'Duración del descenso del carrito' },
    { symbol: 'm', label: 'Masa del carrito', defaultValue: 12, unit: 'kg', description: 'Masa del móvil sobre la pista' },
  ],
  stepByStepMovements: [
    {
      stepNumber: 1,
      operationTitle: 'Descomposición de la Fuerza Gravitacional',
      expressionBefore: 'F_neta = m · g · sen(θ) − F_fricción',
      movementExplanation: 'El peso vertical (m·g) se proyecta paralelo al plano multiplicando por sen(θ). Suponiendo pista sin fricción, F_fricción pasa a 0 y se cancela el término negativo.',
      expressionAfter: 'm · a = m · g · sen(θ)',
    },
    {
      stepNumber: 2,
      operationTitle: 'Despeje de la Aceleración (Cancelación de Masa)',
      expressionBefore: 'm · a = m · g · sen(θ)',
      movementExplanation: 'La masa "m" que multiplica del lado izquierdo pasa dividiendo al lado derecho (m / m = 1), simplificando la ecuación.',
      expressionAfter: 'a = g · sen(θ) = 9.81 · sen(25°) = 4.15 m/s²',
    },
    {
      stepNumber: 3,
      operationTitle: 'Despeje de Velocidad Media desde Distancia y Tiempo',
      expressionBefore: 'd = v · t',
      movementExplanation: 'El tiempo "t" que multiplica a la velocidad "v" en el lado derecho pasa dividiendo al lado izquierdo manteniendo el signo positivo.',
      expressionAfter: 'v = d / t = 40 / 4.4 = 9.09 m/s',
    },
    {
      stepNumber: 4,
      operationTitle: 'Cálculo de Velocidad Final Instantánea',
      expressionBefore: 'v_f = v_0 + a · t',
      movementExplanation: 'Partiendo del reposo (v_0 = 0), se suma el producto positivo de la aceleración por el tiempo para obtener la velocidad al pie de la pendiente.',
      expressionAfter: 'v_f = 0 + (4.15)(4.4) = 18.26 m/s',
    },
  ],
  simulationType: 'inclined_cart',
  simulationSummary: 'Observa cómo el carrito acelera por la pendiente conforme aumenta el ángulo θ y valida la relación v = d/t en tiempo real.',
  simulationParams: {
    angleDeg: 25,
    distanceM: 40,
    timeSec: 4.4,
    massKg: 12,
  },
  chartTitle: 'Velocidad Instantánea del Carrito por Segundo (m/s)',
  recommendedChartType: 'vertical',
  chartReason: 'La gráfica de barras verticales permite comparar directamente el incremento escalonado de velocidad (m/s) en cada segundo del descenso.',
  chartData: [
    { label: 't = 1s', value: 4.15, unit: 'm/s' },
    { label: 't = 2s', value: 8.3, unit: 'm/s' },
    { label: 't = 3s', value: 12.45, unit: 'm/s' },
    { label: 't = 4s', value: 16.6, unit: 'm/s' },
    { label: 't = 4.4s', value: 18.26, unit: 'm/s' },
  ],
  voiceExplanation:
    'Paso 1: Definimos el ángulo de inclinación de la pendiente y proyectamos el peso paralelo a la rampa. Paso 2: Dividimos ambos lados entre la masa para aislar la aceleración. Paso 3: Aplicamos velocidad igual a distancia sobre tiempo y simulamos el recorrido del carrito.',
};

const QUICK_SCIENTIFIC_TOPICS = [
  { label: 'Carrito en Pendiente (v=d/t)', prompt: 'Simular un carrito en una pendiente inclinada con velocidad v = d/t y aceleración gravitacional paso a paso' },
  { label: 'Parábola y Recta', prompt: 'Graficar y explicar paso a paso la parábola y = 2x^2 - 4x + 3 y su recta tangente' },
  { label: 'Logaritmos y Álgebra', prompt: 'Resolver y explicar paso a paso la ecuación logarítmica log(x + 3) + log(x - 1) = log(5) mostrando cada cambio de signo' },
  { label: 'Trigonometría y Cálculo', prompt: 'Derivada e integral de f(x) = 3*sin(2x) + x^2 con explicación paso a paso de signos y sustitución' },
  { label: 'Variable Compleja / Laplace', prompt: 'Transformada de Laplace L{e^(-2t) * cos(3t)} y representación en plano complejo paso a paso' },
  { label: 'Serie de Fourier', prompt: 'Serie de Fourier de onda cuadrada con 5 armónicos, coeficientes an y bn paso a paso' },
  { label: 'Línea de Ensamblaje', prompt: 'Simulación de línea de producción y ensamblaje de 5 estaciones con cuello de botella y flujo por hora' },
  { label: 'Comportamiento de Personas', prompt: 'Simulación de comportamiento humano y flujo de personas en centro de atención con tiempos de espera y aforo' },
];

interface ScientificWhiteboardAndSimProps {
  activeSessionId: string;
  userName: string;
  strokes: WhiteboardStroke[];
  wsRef: React.MutableRefObject<WebSocket | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onClearLocalStrokes: () => void;
}

export const ScientificWhiteboardAndSim: React.FC<ScientificWhiteboardAndSimProps> = ({
  activeSessionId,
  userName,
  strokes,
  wsRef,
  canvasRef,
  onClearLocalStrokes,
}) => {
  const [boardTab, setBoardTab] = useState<'normal' | 'cientifica'>('cientifica');

  // --- Normal Multimedia Whiteboard State ---
  const [penColor, setPenColor] = useState('#0066CC');
  const [penWidth, setPenWidth] = useState(3);
  const [eraserMode, setEraserMode] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const currentPointsRef = useRef<{ x: number; y: number }[]>([]);

  const [boardImageUrl, setBoardImageUrl] = useState<string | null>(null);
  const [boardVideoUrl, setBoardVideoUrl] = useState<string | null>(null);
  const [screenSharing, setScreenSharing] = useState(false);
  const screenVideoRef = useRef<HTMLVideoElement>(null);

  // --- Voice Pitch Recorder + AI Step Coach ---
  const [voicePrompt, setVoicePrompt] = useState(
    'Simula un carrito bajando por una pendiente de 25 grados, explica qué hacer y cómo hacerlo en cada despeje v = d/t.'
  );
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordedVoiceUrl, setRecordedVoiceUrl] = useState<string | null>(null);
  const [voicePitchHz, setVoicePitchHz] = useState<number>(0);
  const [voiceLevelPct, setVoiceLevelPct] = useState<number>(0);
  const [voiceWaveBars, setVoiceWaveBars] = useState<number[]>(Array(20).fill(12));
  const voiceAudioCtxRef = useRef<AudioContext | null>(null);
  const voiceStreamRef = useRef<MediaStream | null>(null);
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const voiceRafRef = useRef<number | null>(null);

  // --- Scientific AI Board + Interactive Simulation ---
  const [sciLoading, setSciLoading] = useState(false);
  const [sciError, setSciError] = useState('');
  const [sciResult, setSciResult] = useState<ScientificBoardResult>(DEFAULT_SCIENTIFIC_RESULT);
  const [varValues, setVarValues] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    DEFAULT_SCIENTIFIC_RESULT.variables.forEach((v) => {
      init[v.symbol] = v.defaultValue;
    });
    return init;
  });

  // Simulation Playback State
  const [simPlaying, setSimPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [simTime, setSimTime] = useState(0);
  const simCanvasRef = useRef<HTMLCanvasElement>(null);

  // Charts State
  const [chartType, setChartType] = useState<'vertical' | 'horizontal' | 'pie'>('vertical');

  // --- Voice Scientific Calculator ---
  const [calcExpr, setCalcExpr] = useState('sin(30) + sqrt(144)');
  const [calcResult, setCalcResult] = useState<string>('12.5');
  const [calcListening, setCalcListening] = useState(false);

  // Sync whiteboard strokes when strokes prop updates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const stroke of strokes) {
      if (stroke.points.length < 1) continue;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    }
  }, [strokes, activeSessionId, canvasRef]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
    const y = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
    setIsDrawing(true);
    currentPointsRef.current = [{ x, y }];
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
    const y = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
    const pts = currentPointsRef.current;
    pts.push({ x, y });
    const ctx = e.currentTarget.getContext('2d');
    if (ctx && pts.length >= 2) {
      if (eraserMode) {
        ctx.clearRect(x - penWidth * 2, y - penWidth * 2, penWidth * 4, penWidth * 4);
      } else {
        ctx.strokeStyle = penColor;
        ctx.lineWidth = penWidth;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[pts.length - 2].x, pts[pts.length - 2].y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
  };

  const handleCanvasPointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (!eraserMode && currentPointsRef.current.length > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
      const stroke: WhiteboardStroke = {
        id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sessionId: activeSessionId,
        userName,
        color: penColor,
        width: penWidth,
        tool: 'pen',
        points: currentPointsRef.current,
        timestamp: Date.now(),
      };
      wsRef.current.send(JSON.stringify({ type: 'whiteboard:stroke', stroke }));
    }
    currentPointsRef.current = [];
  };

  const clearWhiteboard = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    }
    onClearLocalStrokes();
    wsRef.current?.send(JSON.stringify({ type: 'whiteboard:clear' }));
  };

  const handleUploadBoardImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBoardImageUrl(reader.result);
        setBoardVideoUrl(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadBoardVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setBoardVideoUrl(url);
    setBoardImageUrl(null);
  };

  const toggleScreenShare = async () => {
    if (screenSharing) {
      const stream = screenVideoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      if (screenVideoRef.current) screenVideoRef.current.srcObject = null;
      setScreenSharing(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
      }
      stream.getVideoTracks()[0].onended = () => setScreenSharing(false);
      setScreenSharing(true);
      setBoardTab('normal');
    } catch {
      setScreenSharing(false);
    }
  };

  // --- Voice Tone Recorder + Speech-to-Text ---
  const stopVoiceToneRecorder = () => {
    if (voiceRafRef.current) cancelAnimationFrame(voiceRafRef.current);
    voiceRecorderRef.current?.stop();
    voiceStreamRef.current?.getTracks().forEach((t) => t.stop());
    void voiceAudioCtxRef.current?.close();
    setRecordingVoice(false);
    setVoiceLevelPct(0);
  };

  const startVoiceToneRecorder = async () => {
    if (recordingVoice) {
      stopVoiceToneRecorder();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      voiceAudioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);

      const dataArr = new Uint8Array(analyser.frequencyBinCount);
      const sampleLoop = () => {
        analyser.getByteFrequencyData(dataArr);
        let sum = 0;
        let maxIdx = 0;
        let maxVal = 0;
        for (let i = 0; i < dataArr.length; i++) {
          sum += dataArr[i];
          if (dataArr[i] > maxVal) {
            maxVal = dataArr[i];
            maxIdx = i;
          }
        }
        const avg = sum / dataArr.length;
        setVoiceLevelPct(Math.min(100, Math.round((avg / 128) * 100)));
        const nyquist = ctx.sampleRate / 2;
        const estHz = Math.round((maxIdx / analyser.frequencyBinCount) * nyquist);
        setVoicePitchHz(estHz);
        setVoiceWaveBars(Array.from({ length: 20 }, (_, k) => Math.max(10, Math.min(100, Math.round((dataArr[k * 3] || 10) / 2.2)))));
        voiceRafRef.current = requestAnimationFrame(sampleLoop);
      };
      sampleLoop();

      if (typeof MediaRecorder !== 'undefined') {
        voiceChunksRef.current = [];
        const mr = new MediaRecorder(stream);
        mr.ondataavailable = (ev) => {
          if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
        };
        mr.onstop = () => {
          const blob = new Blob(voiceChunksRef.current, { type: 'audio/webm' });
          setRecordedVoiceUrl(URL.createObjectURL(blob));
        };
        mr.start();
        voiceRecorderRef.current = mr;
      }

      // Simultaneous Speech Recognition if supported
      const SpeechRec =
        (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec() as {
          lang: string;
          onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
          start: () => void;
        };
        rec.lang = 'es-MX';
        rec.onresult = (event) => {
          const spoken = event.results?.[0]?.[0]?.transcript || '';
          if (spoken) {
            setVoicePrompt(spoken);
            void runScientificBoardAI(spoken, true);
          }
        };
        rec.start();
      }

      setRecordingVoice(true);
    } catch {
      setSciError('No se pudo acceder al micrófono del navegador. Puede escribir su instrucción abajo.');
    }
  };

  useEffect(() => {
    return () => {
      if (voiceRafRef.current) cancelAnimationFrame(voiceRafRef.current);
      voiceStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const speakGuidance = (text: string) => {
    if ('speechSynthesis' in window && text) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-MX';
      u.rate = 1;
      window.speechSynthesis.speak(u);
    }
  };

  const runScientificBoardAI = async (customPrompt?: string, speakAfter = true) => {
    const promptToSend = (customPrompt ?? voicePrompt).trim();
    if (!promptToSend || sciLoading) return;
    setSciLoading(true);
    setSciError('');
    try {
      const res = await fetch('/api/ai/scientific-board', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptToSend, voiceExplanationRequested: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSciError(data.error || 'Error procesando solicitud científica.');
        return;
      }
      const next = data.result as ScientificBoardResult;
      setSciResult(next);
      setChartType(next.recommendedChartType);
      const nextVars: Record<string, number> = {};
      (next.variables || []).forEach((v) => {
        nextVars[v.symbol] = v.defaultValue;
      });
      setVarValues(nextVars);
      setSimTime(0);
      setSimPlaying(true);
      setBoardTab('cientifica');
      if (speakAfter && next.voiceExplanation) {
        speakGuidance(next.voiceExplanation);
      }
    } catch {
      setSciError('Error de red al consultar la Pizarra Científica IA.');
    } finally {
      setSciLoading(false);
    }
  };

  // --- Simulation Animation Loop ---
  useEffect(() => {
    if (!simPlaying) return;
    let last = performance.now();
    let frameId = 0;
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * simSpeed;
      last = now;
      setSimTime((prev) => (prev > 12 ? 0 : prev + dt));
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [simPlaying, simSpeed]);

  // Dynamic metrics derived from variable sliders
  const liveTelemetry = useMemo(() => {
    const theta = varValues['θ'] ?? sciResult.simulationParams.angleDeg ?? 25;
    const d = varValues['d'] ?? sciResult.simulationParams.distanceM ?? 40;
    const tTotal = Math.max(0.5, varValues['t'] ?? sciResult.simulationParams.timeSec ?? 4.4);
    const m = varValues['m'] ?? sciResult.simulationParams.massKg ?? 12;
    const rad = (theta * Math.PI) / 180;
    const accel = 9.81 * Math.sin(rad);
    const avgVelocity = d / tTotal;
    const loopT = simTime % Math.max(2, tTotal);
    const instVel = accel * loopT;
    const instDist = Math.min(d, 0.5 * accel * loopT * loopT);
    return { theta, d, tTotal, m, accel, avgVelocity, loopT, instVel, instDist };
  }, [varValues, sciResult, simTime]);

  // Render Live Simulation on Canvas
  useEffect(() => {
    const canvas = simCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Background grid
    ctx.fillStyle = '#071021';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < W; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 0; gy < H; gy += 32) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    if (sciResult.simulationType === 'inclined_cart') {
      const { theta, d, instDist, instVel, avgVelocity, accel } = liveTelemetry;
      const rad = (Math.max(8, Math.min(55, theta)) * Math.PI) / 180;
      const baseX1 = 70;
      const baseY = H - 36;
      const rampLen = 420;
      const topX = baseX1;
      const topY = baseY - Math.sin(rad) * rampLen * 0.72;
      const botX = baseX1 + Math.cos(rad) * rampLen;
      const botY = baseY;

      // Draw wedge ramp
      ctx.fillStyle = '#1E3A5F';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.lineTo(botX, botY);
      ctx.lineTo(baseX1, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Angle arc
      ctx.strokeStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(botX, botY, 45, Math.PI, Math.PI + rad, false);
      ctx.stroke();
      ctx.fillStyle = '#FBBF24';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`θ=${theta.toFixed(0)}°`, botX - 88, botY - 10);

      // Cart progress along hypotenuse
      const progress = Math.min(1, instDist / Math.max(1, d));
      const cx = topX + (botX - topX) * progress;
      const cy = topY + (botY - topY) * progress;
      const slopeAngle = Math.atan2(botY - topY, botX - topX);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(slopeAngle);
      // Cart body
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(-22, -26, 44, 18);
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeRect(-22, -26, 44, 18);
      // Wheels
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(-13, -6, 5, 0, Math.PI * 2);
      ctx.arc(13, -6, 5, 0, Math.PI * 2);
      ctx.fill();
      // Velocity vector arrow
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(24, -17);
      ctx.lineTo(54 + Math.min(40, instVel * 2), -17);
      ctx.stroke();
      ctx.restore();

      // Telemetry HUD
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`v = d/t = ${avgVelocity.toFixed(2)} m/s`, 430, 34);
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(`v(t) = ${instVel.toFixed(2)} m/s`, 430, 56);
      ctx.fillStyle = '#34D399';
      ctx.fillText(`a = ${accel.toFixed(2)} m/s²`, 430, 78);
      ctx.fillStyle = '#FBBF24';
      ctx.fillText(`d(t) = ${instDist.toFixed(1)} / ${d} m`, 430, 100);
    } else if (sciResult.simulationType === 'production_line') {
      const stations = Math.max(3, Math.min(6, Math.round(sciResult.simulationParams.stationsCount || 5)));
      const flowRate = sciResult.simulationParams.flowRate || 28;
      // Conveyor belt
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(40, H / 2 + 12, W - 80, 16);
      ctx.strokeStyle = '#38BDF8';
      ctx.strokeRect(40, H / 2 + 12, W - 80, 16);

      const gap = (W - 120) / stations;
      for (let i = 0; i < stations; i++) {
        const sx = 60 + i * gap;
        const isBottleneck = i === 2;
        ctx.fillStyle = isBottleneck ? '#7C2D12' : '#0F294A';
        ctx.strokeStyle = isBottleneck ? '#F97316' : '#38BDF8';
        ctx.lineWidth = 2;
        ctx.fillRect(sx, H / 2 - 64, 72, 64);
        ctx.strokeRect(sx, H / 2 - 64, 72, 64);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(`Estación ${i + 1}`, sx + 8, H / 2 - 42);
        ctx.fillStyle = isBottleneck ? '#FDBA74' : '#7DD3FC';
        ctx.font = '10px monospace';
        ctx.fillText(isBottleneck ? 'Cuello Botella' : 'Óptima 96%', sx + 5, H / 2 - 20);
      }

      // Moving workpieces along conveyor
      for (let p = 0; p < 6; p++) {
        const px = 48 + ((simTime * 65 + p * 95) % (W - 110));
        ctx.fillStyle = '#34D399';
        ctx.fillRect(px, H / 2 - 4, 18, 14);
      }

      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`Flujo Línea de Ensamblaje: ${flowRate} unidades/hora · t=${simTime.toFixed(1)}s`, 40, 32);
    } else if (sciResult.simulationType === 'crowd_behavior') {
      const agents = Math.max(10, Math.min(45, Math.round(sciResult.simulationParams.agentsCount || 26)));
      // Zones
      ctx.strokeStyle = '#38BDF8';
      ctx.strokeRect(30, 48, 160, H - 72);
      ctx.strokeStyle = '#34D399';
      ctx.strokeRect(W - 190, 48, 160, H - 72);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '11px sans-serif';
      ctx.fillText('Zona de Acceso', 42, 68);
      ctx.fillText('Atención / Salida', W - 178, 68);

      for (let i = 0; i < agents; i++) {
        const speed = 28 + (i % 5) * 9;
        const x = 40 + ((simTime * speed + i * 37) % (W - 80));
        const laneY = 85 + ((i * 29) % (H - 115)) + Math.sin(simTime * 2 + i) * 7;
        ctx.fillStyle = i % 4 === 0 ? '#FBBF24' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(x, laneY, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`Agentes Activos: ${agents} personas · Densidad controlada`, 30, 30);
    } else {
      // Curve plotter: Parabolas, Logs, Trig, Calculus, Fourier, Laplace, Complex Plane
      const midY = H / 2 + 10;
      const midX = W / 2;
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(24, midY);
      ctx.lineTo(W - 24, midY);
      ctx.moveTo(midX, 24);
      ctx.lineTo(midX, H - 20);
      ctx.stroke();

      const firstVal = Object.values(varValues)[0] ?? 2;
      const secondVal = Object.values(varValues)[1] ?? 1;
      const isFourierOrTrig =
        sciResult.branch.toLowerCase().includes('fourier') ||
        sciResult.branch.toLowerCase().includes('trigo') ||
        sciResult.branch.toLowerCase().includes('laplace') ||
        sciResult.branch.toLowerCase().includes('complej');

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let px = 28; px < W - 28; px += 3) {
        const xNorm = (px - midX) / 42;
        let yVal = 0;
        if (isFourierOrTrig) {
          yVal =
            Math.sin(xNorm * Math.max(0.8, firstVal * 0.4) + simTime * 2) * 44 +
            (Math.sin(3 * (xNorm + simTime)) / 3) * 22;
        } else if (sciResult.branch.toLowerCase().includes('log')) {
          yVal = xNorm > -3.5 ? Math.log(xNorm + 4) * 32 : -80;
        } else {
          // Parabola / polynomial curve
          yVal = (firstVal * 0.15) * xNorm * xNorm - secondVal * 6 * xNorm - 20;
        }
        const py = midY - Math.max(-100, Math.min(100, yVal));
        if (px === 28) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Moving evaluation tracer point
      const tracerX = 28 + ((simTime * 70) % (W - 56));
      const txNorm = (tracerX - midX) / 42;
      const tyVal = isFourierOrTrig
        ? Math.sin(txNorm * Math.max(0.8, firstVal * 0.4) + simTime * 2) * 44 + (Math.sin(3 * (txNorm + simTime)) / 3) * 22
        : (firstVal * 0.15) * txNorm * txNorm - secondVal * 6 * txNorm - 20;
      const tracerY = midY - Math.max(-100, Math.min(100, tyVal));
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(tracerX, tracerY, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(sciResult.canonicalFormula, 28, 24);
    }
  }, [sciResult, liveTelemetry, simTime, varValues]);

  // Dynamic Chart Data linked to live variables
  const computedChartData = useMemo(() => {
    const scaleFactor =
      sciResult.variables.length > 0 && sciResult.variables[0].defaultValue !== 0
        ? (varValues[sciResult.variables[0].symbol] ?? sciResult.variables[0].defaultValue) /
          sciResult.variables[0].defaultValue
        : 1;
    return (sciResult.chartData || []).map((pt) => ({
      ...pt,
      value: Math.round(pt.value * Math.max(0.25, scaleFactor) * 100) / 100,
    }));
  }, [sciResult, varValues]);

  const maxChartVal = Math.max(1, ...computedChartData.map((d) => Math.abs(d.value)));
  const totalChartSum = Math.max(1, computedChartData.reduce((acc, d) => acc + Math.max(0.1, Math.abs(d.value)), 0));
  const PIE_COLORS = ['#0066CC', '#0EA5E9', '#10B981', '#F59E0B', '#6366F1', '#EC4899', '#14B8A6'];

  // Voice Scientific Calculator Handlers
  const computeCalc = (exprToEval?: string) => {
    const target = exprToEval ?? calcExpr;
    try {
      const val = evaluateMathSafely(target);
      setCalcResult(String(val));
    } catch {
      setCalcResult('Error de sintaxis');
    }
  };

  const startVoiceCalculator = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setCalcResult('Use Chrome/Edge para voz');
      return;
    }

    const recognition = new SpeechRecognition() as {
      lang: string;
      onstart: () => void;
      onend: () => void;
      onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
      start: () => void;
    };
    recognition.lang = 'es-MX';
    recognition.onstart = () => setCalcListening(true);
    recognition.onend = () => setCalcListening(false);
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || '';
      const parsed = voiceSpokenToMath(spoken);
      if (parsed) {
        setCalcExpr(parsed);
        computeCalc(parsed);
      }
    };
    recognition.start();
  };

  return (
    <div className="space-y-6">
      {/* Dual Whiteboard Switcher + Voice Tone Recorder Bar */}
      <div className="border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBoardTab('cientifica')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                boardTab === 'cientifica'
                  ? 'bg-[#00355F] text-white border-[#00355F]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Pizarra Científica IA y Simulaciones
            </button>
            <button
              type="button"
              onClick={() => setBoardTab('normal')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                boardTab === 'normal'
                  ? 'bg-[#00355F] text-white border-[#00355F]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              Pizarra Normal (Trazos, Fotos, Videos y Pantalla)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void toggleScreenShare()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border whitespace-nowrap shrink-0 ${
                screenSharing
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-[#00355F] border-slate-300 hover:bg-slate-100'
              }`}
            >
              <MonitorUp className="w-3.5 h-3.5" />
              {screenSharing ? 'Detener Pantalla Compartida' : 'Compartir Pantalla'}
            </button>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white text-[#00355F] hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0">
              <ImageIcon className="w-3.5 h-3.5" />
              Foto en Pizarra
              <input type="file" accept="image/*" onChange={handleUploadBoardImage} className="hidden" />
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white text-[#00355F] hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0">
              <Video className="w-3.5 h-3.5" />
              Video en Pizarra
              <input type="file" accept="video/*" onChange={handleUploadBoardVideo} className="hidden" />
            </label>
          </div>
        </div>

        {/* Voice Tone Recorder + AI Instructor Strip */}
        <div className="p-4 bg-[#0B162C] text-white border-b border-slate-800 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-sky-300 uppercase tracking-wider">
                Asistente IA por Voz · Grabación de Tono de Voz y Guía Paso a Paso
              </p>
              <p className="text-xs text-slate-300">
                Dicte o escriba qué problema desea resolver (pendiente con carrito, parábola, Laplace, Fourier, ensamblaje o flujo humano).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void startVoiceToneRecorder()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  recordingVoice ? 'bg-rose-600 text-white' : 'bg-[#0066CC] text-white hover:bg-[#0052A3]'
                }`}
              >
                {recordingVoice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {recordingVoice ? 'Detener Grabación de Voz' : 'Grabar Tono de Voz e Instrucción'}
              </button>
              {recordedVoiceUrl && (
                <audio controls src={recordedVoiceUrl} className="h-8 max-w-[200px]" />
              )}
            </div>
          </div>

          {/* Live Pitch & Waveform Visualizer */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center bg-[#071021] p-2.5 border border-slate-800">
            <div className="md:col-span-3 flex items-center justify-between text-[11px] font-mono-tabular px-2">
              <span className="text-slate-400">Frecuencia Vocal:</span>
              <span className="text-sky-300 font-bold">{voicePitchHz} Hz · {voiceLevelPct}%</span>
            </div>
            <div className="md:col-span-9 flex items-end gap-1 h-7 px-2">
              {voiceWaveBars.map((h, i) => (
                <div
                  key={i}
                  className="flex-1 bg-sky-400/80 transition-all duration-100"
                  style={{ height: `${recordingVoice ? h : 14}%` }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={voicePrompt}
              onChange={(e) => setVoicePrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void runScientificBoardAI();
              }}
              placeholder="Ej. Simular un carrito en una pendiente y explicar qué hacer paso a paso..."
              className="flex-1 px-3 py-2 text-xs bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => void runScientificBoardAI()}
              disabled={sciLoading}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {sciLoading ? 'Resolviendo con IA...' : 'Ejecutar en Pizarra + Explicar por Voz'}
            </button>
            <button
              type="button"
              onClick={() => speakGuidance(sciResult.voiceExplanation)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 text-sky-200 border border-slate-700 hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Repetir Audio
            </button>
          </div>
          {sciError && <p className="text-xs text-rose-300">{sciError}</p>}
        </div>

        {/* Quick Topic Presets */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
          {QUICK_SCIENTIFIC_TOPICS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setVoicePrompt(item.prompt);
                void runScientificBoardAI(item.prompt, true);
              }}
              className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 text-slate-700 hover:border-[#0066CC] hover:text-[#0066CC] whitespace-nowrap shrink-0"
            >
              {item.label}
            </button>
          ))}
        </div>

        {boardTab === 'normal' ? (
          /* NORMAL MULTIMEDIA WHITEBOARD (Drawing + Photos + Videos + Screen Share) */
          <div>
            <div className="px-4 py-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {['#0066CC', '#0F172A', '#DC2626', '#059669', '#D97706'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => {
                      setEraserMode(false);
                      setPenColor(c);
                    }}
                    className={`w-5 h-5 rounded-full border-2 ${
                      !eraserMode && penColor === c ? 'border-slate-900 scale-110' : 'border-slate-200'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setEraserMode((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border ${
                    eraserMode ? 'bg-[#00355F] text-white border-[#00355F]' : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Borrador
                </button>
                <select
                  aria-label="Grosor de trazo"
                  value={penWidth}
                  onChange={(e) => setPenWidth(Number(e.target.value))}
                  className="px-2 py-1 text-xs border border-slate-300 bg-white"
                >
                  <option value={2}>Fino (2px)</option>
                  <option value={4}>Medio (4px)</option>
                  <option value={8}>Marcador (8px)</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                {(boardImageUrl || boardVideoUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setBoardImageUrl(null);
                      setBoardVideoUrl(null);
                    }}
                    className="px-2.5 py-1 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-100"
                  >
                    Quitar Multimedia
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearWhiteboard}
                  className="px-2.5 py-1 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-100"
                >
                  Limpiar Trazos
                </button>
              </div>
            </div>

            <div className="relative bg-white min-h-[340px] flex items-center justify-center overflow-hidden">
              {screenSharing && (
                <video
                  ref={screenVideoRef}
                  autoPlay
                  playsInline
                  className="absolute inset-0 w-full h-full object-contain bg-black"
                />
              )}
              {!screenSharing && boardImageUrl && (
                <img
                  src={boardImageUrl}
                  alt="Imagen proyectada en pizarra"
                  className="absolute inset-0 w-full h-full object-contain bg-slate-100"
                />
              )}
              {!screenSharing && boardVideoUrl && (
                <video
                  src={boardVideoUrl}
                  controls
                  className="relative z-20 max-h-[340px] w-full bg-black"
                />
              )}
              <canvas
                ref={canvasRef}
                width={880}
                height={380}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerLeave={handleCanvasPointerUp}
                className={`relative z-10 w-full h-[340px] touch-none cursor-crosshair ${
                  boardImageUrl || screenSharing ? 'bg-transparent' : 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px]'
                }`}
              />
            </div>
          </div>
        ) : (
          /* SCIENTIFIC AI BOARD + SIMULATION SANDBOX + STEP-BY-STEP + CHARTS */
          <div className="p-5 space-y-5 bg-white">
            {/* Formula Header */}
            <div className="p-4 border border-slate-200 bg-[#F6F7F9] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-[#0066CC] uppercase tracking-wider">
                  {sciResult.branch} · Autor / Principio: {sciResult.authorOrOrigin}
                </p>
                <h3 className="text-base font-bold text-[#0F172A]">{sciResult.title}</h3>
              </div>
              <div className="px-3.5 py-2 bg-[#0B162C] text-sky-300 font-mono-tabular text-xs font-bold shrink-0">
                {sciResult.canonicalFormula}
              </div>
            </div>

            {/* Two-Zone Simulation Sandbox (Interactive Canvas Left + Variable Sliders Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8 space-y-2">
                <div className="border border-slate-300 overflow-hidden bg-[#071021]">
                  <canvas ref={simCanvasRef} width={660} height={270} className="w-full h-auto block" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSimPlaying((p) => !p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold bg-[#00355F] text-white hover:bg-[#00223E]"
                    >
                      {simPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {simPlaying ? 'Pausar Simulación' : 'Iniciar Simulación'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimTime(0)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium border border-slate-300 bg-white text-slate-700"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reiniciar
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 font-medium">Velocidad:</span>
                    {[0.5, 1, 2].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setSimSpeed(spd)}
                        className={`px-2 py-1 font-mono-tabular border ${
                          simSpeed === spd ? 'bg-[#0066CC] text-white border-[#0066CC]' : 'bg-white border-slate-300 text-slate-700'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-slate-600">{sciResult.simulationSummary}</p>
              </div>

              {/* Editable Scientific Variables */}
              <div className="lg:col-span-4 border border-slate-200 p-4 bg-slate-50 space-y-3">
                <h4 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Variables Editables en Tiempo Real
                </h4>
                {sciResult.variables.map((v) => {
                  const val = varValues[v.symbol] ?? v.defaultValue;
                  const maxRange = Math.max(10, Math.abs(v.defaultValue) * 3 || 100);
                  return (
                    <div key={v.symbol} className="space-y-1 bg-white p-2.5 border border-slate-200">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#0F172A]">
                          {v.symbol} · {v.label}
                        </span>
                        <span className="font-mono-tabular font-bold text-[#0066CC]">
                          {val} {v.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={maxRange}
                        step={v.defaultValue < 5 ? 0.1 : 1}
                        value={val}
                        onChange={(e) =>
                          setVarValues((prev) => ({ ...prev, [v.symbol]: Number(e.target.value) }))
                        }
                        className="w-full accent-[#0066CC]"
                      />
                      <p className="text-[11px] text-slate-500">{v.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detailed Step-by-Step Algebraic Movements (Every sign flip / addition / substitution) */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                Desarrollo Detallado Paso a Paso (Cada Signo, Suma, Resta y Despeje)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {sciResult.stepByStepMovements.map((st) => (
                  <div key={st.stepNumber} className="p-3.5 border border-slate-200 bg-white space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#00355F]">
                        Paso {st.stepNumber}: {st.operationTitle}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-tabular text-slate-500 bg-slate-50 px-2 py-1 border border-slate-100">
                      Antes: {st.expressionBefore}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{st.movementExplanation}</p>
                    <div className="text-xs font-mono-tabular font-bold text-emerald-800 bg-emerald-50 px-2 py-1 border border-emerald-200">
                      Resultado: {st.expressionAfter}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Recommended Charts (Vertical Bar / Horizontal Bar / Pie) */}
            <div className="border border-slate-200 p-4 bg-white space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#0066CC]" />
                    <h4 className="text-sm font-bold text-[#0F172A]">{sciResult.chartTitle}</h4>
                  </div>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    Recomendación IA ({sciResult.recommendedChartType === 'vertical' ? 'Barras Verticales' : sciResult.recommendedChartType === 'horizontal' ? 'Barras Horizontales' : 'Gráfica de Pay'}): {sciResult.chartReason}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {[
                    { id: 'vertical' as const, label: 'Barras Verticales', Icon: BarChart3 },
                    { id: 'horizontal' as const, label: 'Barras Horizontales', Icon: BarChart3 },
                    { id: 'pie' as const, label: 'Gráfica de Pay', Icon: PieChart },
                  ].map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setChartType(id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap shrink-0 ${
                        chartType === id
                          ? 'bg-[#00355F] text-white border-[#00355F]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {chartType === 'vertical' && (
                <div className="grid grid-cols-5 sm:grid-cols-7 gap-3 items-end h-44 pt-4 px-2 border-b border-slate-200">
                  {computedChartData.map((pt, idx) => {
                    const hPct = Math.max(10, Math.round((Math.abs(pt.value) / maxChartVal) * 100));
                    return (
                      <div key={pt.label} className="flex flex-col items-center justify-end h-full gap-1">
                        <span className="text-[11px] font-mono-tabular font-bold text-[#0F172A]">
                          {pt.value} {pt.unit}
                        </span>
                        <div
                          className="w-full max-w-[44px] transition-all duration-300"
                          style={{
                            height: `${hPct}%`,
                            backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                          }}
                        />
                        <span className="text-[10px] text-slate-600 text-center truncate w-full">{pt.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {chartType === 'horizontal' && (
                <div className="space-y-2.5">
                  {computedChartData.map((pt, idx) => {
                    const wPct = Math.max(8, Math.round((Math.abs(pt.value) / maxChartVal) * 100));
                    return (
                      <div key={pt.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                        <span className="col-span-3 truncate font-medium text-slate-700">{pt.label}</span>
                        <div className="col-span-7 h-5 bg-slate-100 overflow-hidden">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${wPct}%`,
                              backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                            }}
                          />
                        </div>
                        <span className="col-span-2 text-right font-mono-tabular font-bold text-[#0F172A]">
                          {pt.value} {pt.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {chartType === 'pie' && (
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <svg viewBox="0 0 120 120" className="w-40 h-40 shrink-0 -rotate-90">
                    {(() => {
                      let offset = 0;
                      return computedChartData.map((pt, idx) => {
                        const pct = Math.max(0.1, Math.abs(pt.value)) / totalChartSum;
                        const circ = 2 * Math.PI * 40;
                        const dash = pct * circ;
                        const el = (
                          <circle
                            key={pt.label}
                            cx="60"
                            cy="60"
                            r="40"
                            fill="transparent"
                            stroke={PIE_COLORS[idx % PIE_COLORS.length]}
                            strokeWidth="26"
                            strokeDasharray={`${dash} ${circ}`}
                            strokeDashoffset={-offset}
                          />
                        );
                        offset += dash;
                        return el;
                      });
                    })()}
                  </svg>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 w-full text-xs">
                    {computedChartData.map((pt, idx) => {
                      const pct = ((Math.max(0.1, Math.abs(pt.value)) / totalChartSum) * 100).toFixed(1);
                      return (
                        <div key={pt.label} className="flex items-center justify-between p-2 border border-slate-200">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 shrink-0"
                              style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                            />
                            <span className="truncate text-slate-700">{pt.label}</span>
                          </div>
                          <span className="font-mono-tabular font-bold text-[#0F172A] ml-2">
                            {pct}% ({pt.value})
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Voice-Operated Scientific Calculator */}
      <div className="border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#0066CC]" />
            <h3 className="text-sm font-bold text-[#0F172A]">Calculadora Científica Operada por Voz</h3>
          </div>
          <button
            type="button"
            onClick={startVoiceCalculator}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              calcListening ? 'bg-rose-600 text-white' : 'bg-[#0066CC] text-white hover:bg-[#0052A3]'
            }`}
          >
            {calcListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {calcListening ? 'Escuchando...' : 'Dictar Operación por Voz'}
          </button>
        </div>

        <div className="p-3.5 bg-[#0B162C] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <input
            type="text"
            value={calcExpr}
            onChange={(e) => setCalcExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') computeCalc();
            }}
            className="bg-transparent text-sm font-mono-tabular text-sky-300 focus:outline-none flex-1"
            placeholder="Ej. sin(30) + sqrt(144)"
          />
          <div className="text-xl font-bold font-mono-tabular text-white">= {calcResult}</div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
          {[
            'sin(', 'cos(', 'tan(', 'sqrt(', 'log(', 'ln(', '^',
            '7', '8', '9', '/', '(', ')', 'pi',
            '4', '5', '6', '*', '1', '2', '3',
            '0', '.', '+', '-', 'C', '=',
          ].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                if (key === 'C') {
                  setCalcExpr('');
                  setCalcResult('0');
                } else if (key === '=') {
                  computeCalc();
                } else {
                  setCalcExpr((prev) => prev + key);
                }
              }}
              className={`py-2 text-xs font-mono-tabular font-semibold border transition-colors ${
                key === '='
                  ? 'col-span-2 bg-[#0066CC] text-white border-[#0066CC]'
                  : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
