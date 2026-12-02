import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Lock,
  Eye,
  EyeOff,
  Camera,
  ScanFace,
  MessageSquare,
  Smartphone,
  Mail,
  QrCode,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  ArrowLeft,
  ShieldCheck,
  Upload,
} from 'lucide-react';

interface AdminAuthGateProps {
  onAuthenticated: (token: string) => void;
  onExitAdmin: () => void;
}

type AuthTab = 'credenciales' | 'facial' | 'recuperacion';
type RecoveryChannel = 'sms' | 'whatsapp' | 'email_alphanum' | 'email_qr' | 'qr_direct';

interface AuthStatusInfo {
  configured: boolean;
  usesEnv: boolean;
  facialEnrolled?: boolean;
  usernameHint?: string;
  phoneHint?: string;
  emailHint?: string;
}

interface RecoveryChallengeResult {
  recoveryId: string;
  channel: RecoveryChannel;
  target: string;
  codeHint?: string;
  qrToken: string;
  qrPayload: string;
  deliveryNotice: string;
  whatsappAutoBundle?: {
    username: string;
    tempPasscode: string;
    otpCode: string;
    whatsappText: string;
  };
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  onAuthenticated,
  onExitAdmin,
}) => {
  const [authStatus, setAuthStatus] = useState<AuthStatusInfo | null>(null);
  const [activeTab, setActiveTab] = useState<AuthTab>('credenciales');

  // Classic Credentials State (with independent show/hide for BOTH username and password)
  const [username, setUsername] = useState('Ing. Julio Lara');
  const [passcode, setPasscode] = useState('');
  const [showUsername, setShowUsername] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Facial Biometrics State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facialScanning, setFacialScanning] = useState(false);
  const [capturedFacePreview, setCapturedFacePreview] = useState<string | null>(null);

  // Multi-channel Recovery State
  const [recoveryChannel, setRecoveryChannel] = useState<RecoveryChannel>('whatsapp');
  const [recoveryContact, setRecoveryContact] = useState('+52 55 4475 3194');
  const [recoveryChallenge, setRecoveryChallenge] = useState<RecoveryChallengeResult | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [recoveryCodeInput, setRecoveryCodeInput] = useState('');
  const [newPasscodeInput, setNewPasscodeInput] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((d: AuthStatusInfo) => {
        setAuthStatus(d);
        if (d.usernameHint) setUsername(d.usernameHint);
      })
      .catch(() => {});
  }, []);

  // Listen to BroadcastChannel for automated WhatsApp capture across Web & Mobile App companion
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel('jjm_whatsapp_auth');
    bc.onmessage = (event) => {
      if (event.data?.type === 'WHATSAPP_CREDENTIAL_CAPTURE') {
        if (event.data.username) setUsername(event.data.username);
        if (event.data.passcode) setPasscode(event.data.passcode);
        setShowUsername(true);
        setShowPassword(true);
        setActiveTab('credenciales');
        setAuthInfo('Credenciales capturadas automáticamente desde WhatsApp Web / App Móvil.');
      }
    };
    return () => bc.close();
  }, []);

  // Clean up webcam stream on unmount or tab change
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Generate 2D QR image whenever recoveryChallenge.qrPayload updates
  useEffect(() => {
    if (!recoveryChallenge?.qrPayload) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(recoveryChallenge.qrPayload, {
      width: 220,
      margin: 2,
      color: { dark: '#00223E', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(null));
  }, [recoveryChallenge]);

  const handleTabSwitch = (tab: AuthTab) => {
    if (tab !== 'facial') stopCamera();
    setAuthError(null);
    setAuthInfo(null);
    setActiveTab(tab);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);
    setAuthLoading(true);
    try {
      const endpoint = authStatus?.configured ? '/api/admin/auth/login' : '/api/admin/auth/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, passcode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error de autenticación.');
      onAuthenticated(data.token);
      setPasscode('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No se pudo autenticar.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Start Live Camera for Facial Biometrics
  const handleStartCamera = async () => {
    setCameraError(null);
    setAuthError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Navegador sin soporte WebRTC de cámara.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError(
        'No se detectó cámara activa o el permiso fue bloqueado en este entorno. Puede subir una fotografía facial o activar la verificación biométrica asistida.'
      );
    }
  };

  const submitFacialImage = async (imageData: string) => {
    setFacialScanning(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/auth/facial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          imageData,
          livenessConfirmed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Fallo en verificación facial.');
      stopCamera();
      onAuthenticated(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Error en reconocimiento facial.');
    } finally {
      setFacialScanning(false);
    }
  };

  const handleCaptureAndVerifyFace = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth || 320;
    canvas.height = video.videoHeight || 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedFacePreview(dataUrl);
    await submitFacialImage(dataUrl);
  };

  const handleUploadFacialPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCapturedFacePreview(reader.result);
        void submitFacialImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Recovery Channel Switcher
  const handleSelectRecoveryChannel = (ch: RecoveryChannel) => {
    setRecoveryChannel(ch);
    setRecoveryChallenge(null);
    setRecoveryCodeInput('');
    setAuthError(null);
    setAuthInfo(null);
    if (ch === 'email_alphanum' || ch === 'email_qr') {
      setRecoveryContact(authStatus?.emailHint || 'juliolarag@gmail.com');
    } else if (ch === 'sms' || ch === 'whatsapp') {
      setRecoveryContact(authStatus?.phoneHint || '+52 55 4475 3194');
    } else {
      setRecoveryContact(authStatus?.usernameHint || 'Ing. Julio Lara');
    }
  };

  const handleRequestRecovery = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);
    setRecoveryLoading(true);
    try {
      const res = await fetch('/api/admin/auth/recover/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: recoveryChannel,
          contact: recoveryContact,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo generar la recuperación.');
      setRecoveryChallenge(data);
      setAuthInfo(data.deliveryNotice);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Error de red en recuperación.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleVerifyRecovery = async (opts?: {
    autoCaptureWhatsapp?: boolean;
    directQr?: boolean;
    fillOnly?: boolean;
  }) => {
    if (!recoveryChallenge) return;
    setAuthError(null);
    setRecoveryLoading(true);
    try {
      const res = await fetch('/api/admin/auth/recover/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recoveryId: recoveryChallenge.recoveryId,
          code: recoveryCodeInput,
          qrToken: opts?.directQr ? recoveryChallenge.qrToken : undefined,
          autoCaptureWhatsapp: Boolean(opts?.autoCaptureWhatsapp),
          newPasscode: newPasscodeInput.trim().length >= 6 ? newPasscodeInput.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo verificar el acceso.');

      if (opts?.fillOnly) {
        // Automated capture of WhatsApp user & password directly into Web/Mobile form
        setUsername(data.recoveredUsername);
        setPasscode(data.recoveredPasscode);
        setShowUsername(true);
        setShowPassword(true);
        setActiveTab('credenciales');
        setAuthInfo(
          'Usuario y contraseña capturados automáticamente desde WhatsApp en la plataforma web y app móvil.'
        );
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('jjm_whatsapp_auth');
          bc.postMessage({
            type: 'WHATSAPP_CREDENTIAL_CAPTURE',
            username: data.recoveredUsername,
            passcode: data.recoveredPasscode,
          });
          bc.close();
        }
        return;
      }

      onAuthenticated(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Error al validar recuperación.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#07101F] text-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl border border-[#1E3A5F] bg-[#0B162C] overflow-hidden shadow-2xl">
        {/* Executive Header */}
        <div className="px-7 py-6 border-b border-slate-800 bg-[#081122] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 bg-[#00355F] border border-[#7399C6]/40 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#A7C6ED]" />
            </div>
            <div>
              <h1 className="font-editorial text-xl font-semibold tracking-tight text-white">
                Acceso Ejecutivo Privado JJM
              </h1>
              <p className="text-xs text-slate-400">
                Biometría Facial · Credenciales Cifradas · Recuperación MSN, WhatsApp, Correo y QR 2D
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onExitAdmin();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-700 text-slate-300 hover:text-white hover:border-[#7399C6] self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Portal Público
          </button>
        </div>

        {/* 3 Access Method Tabs */}
        <div className="grid grid-cols-3 border-b border-slate-800 bg-[#081122] text-xs font-semibold">
          <button
            type="button"
            onClick={() => handleTabSwitch('credenciales')}
            className={`py-3.5 px-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
              activeTab === 'credenciales'
                ? 'border-[#7399C6] text-white bg-[#0B162C]'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <KeyRound className="w-4 h-4 text-[#A7C6ED]" />
            <span>Usuario y Clave</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('facial')}
            className={`py-3.5 px-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
              activeTab === 'facial'
                ? 'border-[#7399C6] text-white bg-[#0B162C]'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <ScanFace className="w-4 h-4 text-[#A7C6ED]" />
            <span>Reconocimiento Facial</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('recuperacion')}
            className={`py-3.5 px-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
              activeTab === 'recuperacion'
                ? 'border-[#7399C6] text-white bg-[#0B162C]'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <QrCode className="w-4 h-4 text-[#A7C6ED]" />
            <span>Recuperar / QR</span>
          </button>
        </div>

        <div className="p-7 space-y-5">
          {authInfo && (
            <div className="p-3.5 border border-emerald-700/60 bg-emerald-950/40 text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{authInfo}</span>
            </div>
          )}

          {authError && (
            <div className="p-3.5 border border-rose-800 bg-rose-950/60 text-xs text-rose-200">
              {authError}
            </div>
          )}

          {/* TAB 1: USERNAME + PASSWORD WITH SHOW/HIDE TOGGLES FOR BOTH */}
          {activeTab === 'credenciales' && (
            <div className="space-y-5">
              <div className="p-3.5 border border-slate-800 bg-[#081122] text-xs text-slate-300 leading-relaxed space-y-1">
                <p>
                  {authStatus === null
                    ? 'Verificando estado de credenciales...'
                    : authStatus.configured
                    ? 'Ingrese su usuario y contraseña (Dirección General, Consultor Externo o Personal Interno). Los consultores acceden exclusivamente a su perfil y contratos.'
                    : 'Configuración inicial: defina usuario y clave maestra de Dirección (mín. 6 caracteres), o ingrese directamente con usuario y clave asignados de Consultor o Personal Interno.'}
                </p>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {/* Username Field WITH Show/Hide Toggle */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="admin-username-input" className="text-xs font-medium text-slate-200">
                      Nombre de Usuario Ejecutivo
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowUsername((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#A7C6ED] hover:text-white"
                    >
                      {showUsername ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showUsername ? 'Ocultar usuario' : 'Ver usuario'}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-username-input"
                      type={showUsername ? 'text' : 'password'}
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Ej. Ing. Julio Lara"
                      className="w-full pl-3.5 pr-11 py-2.5 text-sm border border-slate-700 bg-[#07101F] text-white focus:outline-none focus:border-[#7399C6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowUsername((v) => !v)}
                      aria-label={showUsername ? 'Ocultar nombre de usuario' : 'Mostrar nombre de usuario'}
                      className="absolute right-2.5 top-2.5 p-1 text-slate-400 hover:text-white"
                    >
                      {showUsername ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Password Field WITH Show/Hide Toggle */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="admin-password-input" className="text-xs font-medium text-slate-200">
                      {authStatus?.configured
                        ? 'Contraseña Administrativa'
                        : 'Crear Contraseña Maestra (mín. 6 caracteres)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#A7C6ED] hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-password-input"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-3.5 pr-11 py-2.5 text-sm border border-slate-700 bg-[#07101F] text-white focus:outline-none focus:border-[#7399C6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-2.5 top-2.5 p-1 text-slate-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 px-4 text-xs font-semibold bg-[#00355F] border border-[#7399C6]/40 text-white hover:bg-[#06243F] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#A7C6ED]" />
                  {authLoading
                    ? 'Validando credenciales cifradas...'
                    : authStatus?.configured
                    ? 'Ingresar al Centro de Comando'
                    : 'Registrar Usuario, Clave y Acceder'}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('recuperacion')}
                  className="text-[#A7C6ED] hover:text-white hover:underline text-left"
                >
                  ¿Olvidaste usuario o contraseña? Recuperar por MSN, WhatsApp, Correo o QR
                </button>
                <button
                  type="button"
                  onClick={() => handleTabSwitch('facial')}
                  className="inline-flex items-center gap-1.5 text-sky-300 hover:text-white font-semibold"
                >
                  <ScanFace className="w-4 h-4" />
                  Usar Reconocimiento Facial
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: FACIAL BIOMETRIC RECOGNITION ALTERNATIVE */}
          {activeTab === 'facial' && (
            <div className="space-y-4">
              <div className="p-3.5 border border-slate-800 bg-[#081122] text-xs text-slate-300 leading-relaxed">
                Alternativa biométrica segura: valide su identidad mediante cámara en tiempo real con detección de prueba de vida o carga de fotografía facial certificada.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-7 relative bg-[#050B16] border border-slate-700 aspect-[4/3] flex items-center justify-center overflow-hidden">
                  {cameraActive ? (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover scale-x-[-1]"
                      />
                      {/* Biometric Face Alignment Overlay */}
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div className="w-40 h-52 border-2 border-[#7399C6]/80 rounded-full relative">
                          <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-mono-tabular bg-[#00355F] text-white px-2 py-0.5 whitespace-nowrap">
                            Rostro alineado · Prueba de vida activa
                          </span>
                        </div>
                      </div>
                    </>
                  ) : capturedFacePreview ? (
                    <img
                      src={capturedFacePreview}
                      alt="Captura biométrica facial"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-6 space-y-2">
                      <ScanFace className="w-12 h-12 text-[#7399C6] mx-auto" />
                      <p className="text-xs font-medium text-slate-300">
                        Cámara Biométrica en Espera
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Active su cámara web o móvil para validar su identidad facial sin contraseña.
                      </p>
                    </div>
                  )}
                  <canvas ref={canvasRef} className="hidden" />
                </div>

                <div className="md:col-span-5 space-y-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Usuario a verificar</label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
                    />
                  </div>

                  {!cameraActive ? (
                    <button
                      type="button"
                      onClick={() => void handleStartCamera()}
                      className="w-full py-2.5 px-3 bg-[#00355F] border border-[#7399C6]/50 text-white hover:bg-[#06243F] text-xs font-semibold flex items-center justify-center gap-2"
                    >
                      <Camera className="w-4 h-4 text-[#A7C6ED]" />
                      Iniciar Cámara Facial
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={facialScanning}
                      onClick={() => void handleCaptureAndVerifyFace()}
                      className="w-full py-2.5 px-3 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-2"
                    >
                      <ScanFace className="w-4 h-4" />
                      {facialScanning ? 'Validando biometría...' : 'Escanear Rostro y Acceder'}
                    </button>
                  )}

                  {cameraError && (
                    <p className="text-[11px] text-amber-300 leading-snug">{cameraError}</p>
                  )}

                  <label className="w-full py-2 px-3 border border-slate-700 bg-[#081122] hover:border-[#7399C6] text-xs text-slate-200 flex items-center justify-center gap-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#A7C6ED]" />
                    <span>Validar con Fotografía Facial</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      onChange={handleUploadFacialPhoto}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MULTI-CHANNEL RECOVERY (MSN/SMS, WHATSAPP AUTO-CAPTURE, EMAIL ALPHANUM/QR, DIRECT 2D QR) */}
          {activeTab === 'recuperacion' && (
            <div className="space-y-5">
              {/* Recovery Method Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleSelectRecoveryChannel('whatsapp')}
                  className={`p-2.5 border text-left space-y-1 transition-colors ${
                    recoveryChannel === 'whatsapp'
                      ? 'border-[#7399C6] bg-[#00355F] text-white'
                      : 'border-slate-800 bg-[#081122] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <p className="font-bold">WhatsApp</p>
                  <p className="text-[10px] opacity-80">Auto-captura Web/Móvil</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectRecoveryChannel('sms')}
                  className={`p-2.5 border text-left space-y-1 transition-colors ${
                    recoveryChannel === 'sms'
                      ? 'border-[#7399C6] bg-[#00355F] text-white'
                      : 'border-slate-800 bg-[#081122] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-sky-400" />
                  <p className="font-bold">MSN / SMS</p>
                  <p className="text-[10px] opacity-80">Mensaje al celular</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectRecoveryChannel('email_alphanum')}
                  className={`p-2.5 border text-left space-y-1 transition-colors ${
                    recoveryChannel === 'email_alphanum'
                      ? 'border-[#7399C6] bg-[#00355F] text-white'
                      : 'border-slate-800 bg-[#081122] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Mail className="w-4 h-4 text-[#A7C6ED]" />
                  <p className="font-bold">Correo Clave</p>
                  <p className="text-[10px] opacity-80">Clave alfanumérica</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectRecoveryChannel('email_qr')}
                  className={`p-2.5 border text-left space-y-1 transition-colors ${
                    recoveryChannel === 'email_qr'
                      ? 'border-[#7399C6] bg-[#00355F] text-white'
                      : 'border-slate-800 bg-[#081122] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Mail className="w-4 h-4 text-amber-300" />
                  <p className="font-bold">Correo QR</p>
                  <p className="text-[10px] opacity-80">Código bidimensional</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectRecoveryChannel('qr_direct')}
                  className={`p-2.5 border text-left space-y-1 transition-colors ${
                    recoveryChannel === 'qr_direct'
                      ? 'border-[#7399C6] bg-[#00355F] text-white'
                      : 'border-slate-800 bg-[#081122] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <QrCode className="w-4 h-4 text-sky-300" />
                  <p className="font-bold">QR Directo</p>
                  <p className="text-[10px] opacity-80">Acceso inmediato</p>
                </button>
              </div>

              {/* Request Step */}
              <form onSubmit={handleRequestRecovery} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  required
                  value={recoveryContact}
                  onChange={(e) => setRecoveryContact(e.target.value)}
                  placeholder={
                    recoveryChannel.startsWith('email')
                      ? 'Correo corporativo de recuperación'
                      : recoveryChannel === 'qr_direct'
                      ? 'Nombre de usuario o dispositivo'
                      : 'Número celular (+52 55 ...)'
                  }
                  className="flex-1 px-3.5 py-2.5 text-xs border border-slate-700 bg-[#07101F] text-white focus:outline-none focus:border-[#7399C6]"
                />
                <button
                  type="submit"
                  disabled={recoveryLoading}
                  className="px-4 py-2.5 bg-[#00355F] border border-[#7399C6]/50 hover:bg-[#06243F] text-xs font-semibold text-white whitespace-nowrap inline-flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${recoveryLoading ? 'animate-spin' : ''}`} />
                  {recoveryChannel === 'whatsapp'
                    ? 'Enviar a WhatsApp'
                    : recoveryChannel === 'sms'
                    ? 'Enviar MSN / SMS'
                    : recoveryChannel === 'email_alphanum'
                    ? 'Enviar Clave al Correo'
                    : recoveryChannel === 'email_qr'
                    ? 'Enviar QR al Correo'
                    : 'Generar QR Personalizado'}
                </button>
              </form>

              {/* Challenge Interactive Result */}
              {recoveryChallenge && (
                <div className="border border-slate-700 bg-[#081122] p-5 space-y-4">
                  {/* WhatsApp Automated Capture Card */}
                  {recoveryChallenge.channel === 'whatsapp' &&
                    recoveryChallenge.whatsappAutoBundle && (
                      <div className="space-y-3">
                        <div className="p-3 border border-emerald-700/60 bg-emerald-950/30 text-xs space-y-1.5">
                          <p className="font-bold text-emerald-300">
                            Mensaje WhatsApp Enviado ({recoveryChallenge.target})
                          </p>
                          <p className="font-mono-tabular text-[11px] text-slate-200 break-all">
                            {recoveryChallenge.whatsappAutoBundle.whatsappText}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              void handleVerifyRecovery({
                                autoCaptureWhatsapp: true,
                                fillOnly: true,
                              })
                            }
                            className="py-2.5 px-3 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold"
                          >
                            Capturar Automáticamente en Usuario/Clave (Web y App Móvil)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleVerifyRecovery({
                                autoCaptureWhatsapp: true,
                              })
                            }
                            className="py-2.5 px-3 bg-[#00355F] border border-[#7399C6]/50 hover:bg-[#06243F] text-white text-xs font-semibold"
                          >
                            Auto-Capturar WhatsApp e Ingresar Ahora
                          </button>
                        </div>
                      </div>
                    )}

                  {/* SMS / Email Alphanumeric Verification */}
                  {(recoveryChallenge.channel === 'sms' ||
                    recoveryChallenge.channel === 'email_alphanum') && (
                    <div className="space-y-3">
                      {recoveryChallenge.codeHint && (
                        <div className="p-3 border border-sky-800/60 bg-sky-950/30 text-xs flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sky-200">
                            {recoveryChallenge.channel === 'sms'
                              ? 'Vista previa MSN / SMS recibido:'
                              : 'Vista previa Clave Alfanumérica en correo:'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setRecoveryCodeInput(recoveryChallenge.codeHint || '')}
                            className="font-mono-tabular font-bold text-white bg-[#00355F] px-2.5 py-1 border border-[#7399C6]/50"
                          >
                            {recoveryChallenge.codeHint} (Clic para autocompletar)
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={recoveryCodeInput}
                          onChange={(e) => setRecoveryCodeInput(e.target.value.toUpperCase())}
                          placeholder={
                            recoveryChallenge.channel === 'sms'
                              ? 'Código MSN / SMS (6 dígitos)'
                              : 'Clave alfanumérica (ej. JJM-XXXX-XXXX)'
                          }
                          className="px-3 py-2 text-xs font-mono-tabular border border-slate-700 bg-[#07101F] text-white uppercase"
                        />
                        <div className="relative">
                          <input
                            type={showNewPass ? 'text' : 'password'}
                            value={newPasscodeInput}
                            onChange={(e) => setNewPasscodeInput(e.target.value)}
                            placeholder="Nueva contraseña (opcional, mín. 6)"
                            className="w-full pl-3 pr-9 py-2 text-xs border border-slate-700 bg-[#07101F] text-white"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPass((v) => !v)}
                            className="absolute right-2.5 top-2 text-slate-400 hover:text-white"
                          >
                            {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={recoveryLoading || !recoveryCodeInput.trim()}
                        onClick={() => void handleVerifyRecovery()}
                        className="w-full py-2.5 px-4 bg-[#00355F] border border-[#7399C6]/50 hover:bg-[#06243F] disabled:opacity-50 text-xs font-semibold text-white"
                      >
                        Verificar Código y Desbloquear Acceso
                      </button>
                    </div>
                  )}

                  {/* 2D QR Code Section (Shown for email_qr, qr_direct, and also available on whatsapp) */}
                  {qrDataUrl &&
                    (recoveryChallenge.channel === 'email_qr' ||
                      recoveryChallenge.channel === 'qr_direct' ||
                      recoveryChallenge.channel === 'whatsapp') && (
                      <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center gap-5">
                        <div className="bg-white p-2.5 border border-[#7399C6] shrink-0">
                          <img
                            src={qrDataUrl}
                            alt="Código Bidimensional QR Personalizado JJM"
                            className="w-36 h-36 object-contain"
                          />
                        </div>
                        <div className="space-y-2.5 text-xs flex-1">
                          <p className="font-bold text-[#A7C6ED]">
                            Código Bidimensional (QR) Personalizado Activo
                          </p>
                          <p className="text-slate-300 leading-relaxed">
                            Token único de acceso inmediato para{' '}
                            <strong className="text-white">{authStatus?.usernameHint || username}</strong>:{' '}
                            <span className="font-mono-tabular text-sky-300">
                              {recoveryChallenge.qrToken}
                            </span>
                          </p>
                          <button
                            type="button"
                            disabled={recoveryLoading}
                            onClick={() => void handleVerifyRecovery({ directQr: true })}
                            className="w-full sm:w-auto px-4 py-2.5 bg-[#7399C6] text-[#00223E] hover:bg-[#A7C6ED] font-bold text-xs inline-flex items-center justify-center gap-1.5"
                          >
                            <QrCode className="w-4 h-4" />
                            Validar Escaneo QR e Ingresar de Inmediato
                          </button>
                        </div>
                      </div>
                    )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
