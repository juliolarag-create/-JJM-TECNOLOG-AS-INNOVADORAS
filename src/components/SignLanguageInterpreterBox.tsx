import React, { useEffect, useState } from 'react';
import { Eye, Hand, Accessibility, Pause, Play, Sparkles } from 'lucide-react';

export interface SignGlossStep {
  gloss: string;
  gestureType: string;
}

interface SignLanguageInterpreterBoxProps {
  glosses: SignGlossStep[];
  subtitleText: string;
  targetLanguageName?: string;
  isSpeaking?: boolean;
  compact?: boolean;
  mood?: string;
  mimicryAction?: string;
}

const FINGERSPELL_HINT: Record<string, string> = {
  A: 'Puño cerrado, pulgar lateral',
  B: 'Palma abierta, dedos juntos arriba',
  C: 'Mano curva en forma de C',
  D: 'Índice arriba, pulgar y dedos en círculo',
  E: 'Dedos flexionados sobre pulgar',
  G: 'Índice y pulgar paralelos apuntando al frente',
  I: 'Meñique extendido hacia arriba',
  J: 'Meñique traza curva hacia abajo',
  L: 'Índice arriba y pulgar en L',
  M: 'Tres dedos sobre el pulgar',
  O: 'Todos los dedos formando círculo',
  S: 'Puño cerrado, pulgar al frente',
  V: 'Índice y medio en V abierta',
};

const MOOD_MIMICRY_LABEL: Record<string, string> = {
  alegria: 'Mímica: ¡Alegría y sonrisa radiante! Saludo entusiasta de muy buenos días',
  saludo: 'Mímica: Sonrisa amplia + saludo cordial con mano alzada',
  explicando: 'Mímica: Asentimiento pausado + manos abiertas explicando claro',
  cotizando: 'Mímica: Postura firme + ademán de propuesta y contratación',
  escuchando: 'Mímica: Cabeza inclinada atenta + escucha activa visual',
  empatico: 'Mímica: Expresión cálida y serena + mano al pecho de apoyo',
};

export const SignLanguageInterpreterBox: React.FC<SignLanguageInterpreterBoxProps> = ({
  glosses,
  subtitleText,
  targetLanguageName = 'Lengua de Señas Mexicana / Internacional',
  isSpeaking = false,
  compact = false,
  mood = 'alegria',
  mimicryAction,
}) => {
  const safeGlosses: SignGlossStep[] =
    glosses.length > 0
      ? glosses
      : [
          { gloss: 'HOLA', gestureType: 'saludo' },
          { gloss: 'AGENTE J2M', gestureType: 'concepto' },
          { gloss: 'EXPLICACIÓN', gestureType: 'concepto' },
          { gloss: 'CONTRATAR', gestureType: 'accion' },
        ];

  const [stepIdx, setStepIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [speedFactor, setSpeedFactor] = useState<number>(1);
  const [fingerspellMode, setFingerspellMode] = useState(false);
  const [highContrastSubs, setHighContrastSubs] = useState(true);
  const [letterIdx, setLetterIdx] = useState(0);

  useEffect(() => {
    setStepIdx(0);
    setLetterIdx(0);
  }, [glosses]);

  useEffect(() => {
    if (paused) return;
    const ms = Math.round(1150 / speedFactor);
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % safeGlosses.length);
    }, ms);
    return () => clearInterval(timer);
  }, [paused, speedFactor, safeGlosses.length]);

  const currentStep = safeGlosses[stepIdx % safeGlosses.length];
  const letters = currentStep.gloss.replace(/[^A-ZÁÉÍÓÚÑ0-9]/gi, '').split('');

  useEffect(() => {
    if (!fingerspellMode || paused || letters.length === 0) return;
    const timer = setInterval(() => {
      setLetterIdx((prev) => (prev + 1) % letters.length);
    }, Math.round(520 / speedFactor));
    return () => clearInterval(timer);
  }, [fingerspellMode, paused, speedFactor, letters.length]);

  const currentLetter = letters[letterIdx % Math.max(1, letters.length)] || 'A';

  // Articulated arm/hand + facial mimicry pose keyed to mood & gestureType
  const phase = stepIdx % 2 === 0 ? 1 : -1;
  const gType = currentStep.gestureType.toLowerCase();
  const normalizedMood = (mood || 'alegria').toLowerCase();

  const leftHandOffset =
    normalizedMood === 'empatico'
      ? { x: 14, y: -14 }
      : gType === 'saludo' || normalizedMood === 'saludo' || normalizedMood === 'alegria'
      ? { x: -13 * phase, y: -20 }
      : gType === 'tecnologia'
      ? { x: -5, y: -8 * phase }
      : gType === 'accion' || normalizedMood === 'cotizando'
      ? { x: -12, y: -12 * phase }
      : { x: -7 * phase, y: -6 };

  const rightHandOffset =
    normalizedMood === 'escuchando'
      ? { x: -10, y: -26 }
      : gType === 'saludo' || normalizedMood === 'saludo' || normalizedMood === 'alegria'
      ? { x: 13 * phase, y: -26 }
      : gType === 'tecnologia'
      ? { x: 9 * phase, y: -10 }
      : gType === 'accion' || normalizedMood === 'cotizando'
      ? { x: 11, y: -14 * phase }
      : { x: 7 * phase, y: -9 };

  const headTiltDeg =
    normalizedMood === 'escuchando'
      ? -7
      : normalizedMood === 'saludo' || normalizedMood === 'alegria'
      ? 5 * phase
      : normalizedMood === 'empatico'
      ? 5
      : 2 * phase;

  const activeMimicryLabel =
    mimicryAction ||
    MOOD_MIMICRY_LABEL[normalizedMood] ||
    MOOD_MIMICRY_LABEL.explicando;

  return (
    <div
      className={`border ${
        isSpeaking ? 'border-emerald-400 ring-1 ring-emerald-400/50' : 'border-sky-400/50'
      } bg-[#061226] text-white overflow-hidden`}
    >
      {/* Header */}
      <div className="px-3 py-2 bg-[#00355F] border-b border-sky-400/30 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Accessibility className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-[11px] font-bold tracking-tight truncate">
            Intérprete Señas LSM/ASL y Mímica Inclusiva
          </span>
        </div>
        <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 bg-[#061226] text-sky-300 border border-sky-400/40 shrink-0">
          {currentStep.gloss}
        </span>
      </div>

      <div className={`p-3 ${compact ? 'space-y-2' : 'space-y-3'}`}>
        {/* Facial & Body Mimicry Strip */}
        <div className="px-2.5 py-1 bg-[#0A1D3B] border border-sky-400/30 text-[10px] text-amber-200 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
          <span className="truncate">{activeMimicryLabel}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Articulated Human Sign & Mimicry Interpreter Figure */}
          <div className="relative shrink-0 bg-[#0A1D3B] border border-sky-400/40 p-1.5">
            <svg
              viewBox="0 0 120 120"
              className={compact ? 'w-20 h-20' : 'w-28 h-28'}
              aria-label={`Intérprete realizando seña y mímica ${currentStep.gloss}`}
            >
              {/* Head group with expressive tilt & eyebrows/smile mimicry */}
              <g
                style={{
                  transformOrigin: '60px 36px',
                  transform: `rotate(${headTiltDeg}deg)`,
                  transition: 'transform 0.35s ease-out',
                }}
              >
                <circle cx="60" cy="28" r="14" fill="#F1C27D" />
                <path d="M46 24 C46 12, 74 12, 74 24 C74 18, 46 18, 46 24 Z" fill="#1E293B" />
                {/* Expressive Eyebrows */}
                <line
                  x1="52"
                  y1={normalizedMood === 'saludo' || normalizedMood === 'alegria' || normalizedMood === 'cotizando' ? 20 : 23}
                  x2="58"
                  y2={normalizedMood === 'empatico' ? 22 : 23}
                  stroke="#0F172A"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <line
                  x1="62"
                  y1={normalizedMood === 'empatico' ? 22 : 23}
                  x2="68"
                  y2={normalizedMood === 'saludo' || normalizedMood === 'alegria' || normalizedMood === 'cotizando' ? 20 : 23}
                  stroke="#0F172A"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                {/* Eyes */}
                <circle cx="55" cy="27" r="1.8" fill="#0F172A" />
                <circle cx="65" cy="27" r="1.8" fill="#0F172A" />
                {/* Expressive Mouth (Joyful Smile vs Speaking Lip-Reading) */}
                {(normalizedMood === 'saludo' || normalizedMood === 'alegria') && !isSpeaking ? (
                  <path d="M53 33 Q60 40 67 33" fill="none" stroke="#991B1B" strokeWidth="2.1" strokeLinecap="round" />
                ) : (
                  <ellipse
                    cx="60"
                    cy="34"
                    rx="4.2"
                    ry={isSpeaking || phase > 0 ? 2.5 : 1.1}
                    fill="#991B1B"
                  />
                )}
              </g>

              {/* Interpreter Executive Blazer Torso */}
              <path d="M32 72 C32 48, 88 48, 88 72 L90 112 L30 112 Z" fill="#00355F" stroke="#38BDF8" strokeWidth="1" />
              <path d="M52 50 L60 68 L68 50 Z" fill="#E0F2FE" />

              {/* Left Articulated Arm & Hand */}
              <g
                style={{
                  transform: `translate(${leftHandOffset.x}px, ${leftHandOffset.y}px)`,
                  transition: 'transform 0.32s ease-out',
                }}
              >
                <line x1="36" y1="62" x2="28" y2="82" stroke="#00223E" strokeWidth="7" strokeLinecap="round" />
                <circle cx="28" cy="82" r="7" fill="#F1C27D" stroke="#38BDF8" strokeWidth="1.5" />
                <line x1="25" y1="77" x2="23" y2="71" stroke="#F1C27D" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="29" y1="76" x2="29" y2="70" stroke="#F1C27D" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="33" y1="78" x2="35" y2="72" stroke="#F1C27D" strokeWidth="2.2" strokeLinecap="round" />
              </g>

              {/* Right Articulated Arm & Hand */}
              <g
                style={{
                  transform: `translate(${rightHandOffset.x}px, ${rightHandOffset.y}px)`,
                  transition: 'transform 0.32s ease-out',
                }}
              >
                <line x1="84" y1="62" x2="92" y2="80" stroke="#00223E" strokeWidth="7" strokeLinecap="round" />
                <circle cx="92" cy="80" r="7" fill="#F1C27D" stroke="#34D399" strokeWidth="1.5" />
                <line x1="89" y1="75" x2="87" y2="69" stroke="#F1C27D" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="93" y1="74" x2="93" y2="68" stroke="#F1C27D" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="97" y1="76" x2="99" y2="70" stroke="#F1C27D" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            </svg>
            <span className="block text-center text-[9px] font-bold text-amber-300 mt-0.5">
              SEÑAS + MÍMICA
            </span>
          </div>

          {/* Subtitles + Gloss Timeline + Accessibility Controls */}
          <div className="flex-1 min-w-0 space-y-2">
            <div
              className={`p-2 text-xs leading-snug border ${
                highContrastSubs
                  ? 'bg-black text-amber-300 border-amber-400/70 font-semibold'
                  : 'bg-slate-900 text-slate-100 border-slate-700'
              }`}
            >
              {subtitleText || 'Interpretando contenido y mímica inclusiva en tiempo real...'}
            </div>

            <div className="flex flex-wrap gap-1">
              {safeGlosses.map((g, idx) => (
                <button
                  key={`${g.gloss}-${idx}`}
                  type="button"
                  onClick={() => {
                    setStepIdx(idx);
                    setLetterIdx(0);
                  }}
                  className={`px-1.5 py-0.5 text-[10px] font-mono-tabular border ${
                    idx === stepIdx
                      ? 'bg-[#0066CC] text-white border-sky-300 font-bold'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  {g.gloss}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Fingerspelling (Dactilología) Strip */}
        {fingerspellMode && letters.length > 0 && (
          <div className="p-2 bg-[#0A1D3B] border border-sky-400/40 text-[11px] space-y-1">
            <div className="flex items-center justify-between text-sky-300 font-bold">
              <span>Dactilología Letra por Letra: {currentStep.gloss}</span>
              <span className="font-mono-tabular text-amber-300">Letra: {currentLetter}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {letters.map((ch, idx) => (
                <span
                  key={`${ch}-${idx}`}
                  className={`w-6 h-6 inline-flex items-center justify-center font-mono-tabular font-bold border ${
                    idx === letterIdx % letters.length
                      ? 'bg-amber-400 text-[#071021] border-white'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  {ch}
                </span>
              ))}
            </div>
            <p className="text-[10px] text-slate-300">
              Posición manual: {FINGERSPELL_HINT[currentLetter.toUpperCase()] || 'Seña alfabética estándar LSM/ASL'}
            </p>
          </div>
        )}

        {/* Accessibility Tool Strip */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-white/10 text-[10px]">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white border border-slate-600"
            >
              {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              {paused ? 'Reanudar' : 'Pausar'}
            </button>
            <button
              type="button"
              onClick={() => setFingerspellMode((f) => !f)}
              className={`inline-flex items-center gap-1 px-2 py-1 border ${
                fingerspellMode ? 'bg-amber-500 text-black border-amber-300 font-bold' : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}
            >
              <Hand className="w-3 h-3" />
              Dactilología
            </button>
            <button
              type="button"
              onClick={() => setHighContrastSubs((h) => !h)}
              className={`inline-flex items-center gap-1 px-2 py-1 border ${
                highContrastSubs ? 'bg-[#0066CC] text-white border-sky-300' : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}
            >
              <Eye className="w-3 h-3" />
              Alto Contraste
            </button>
          </div>

          <select
            aria-label="Velocidad de intérprete de señas"
            value={speedFactor}
            onChange={(e) => setSpeedFactor(Number(e.target.value))}
            className="px-2 py-1 bg-slate-900 text-sky-200 border border-slate-600 font-mono-tabular"
          >
            <option value={0.75}>0.75x Lento ({targetLanguageName.slice(0, 12)})</option>
            <option value={1}>1.0x Normal</option>
            <option value={1.25}>1.25x Ágil</option>
          </select>
        </div>
      </div>
    </div>
  );
};
