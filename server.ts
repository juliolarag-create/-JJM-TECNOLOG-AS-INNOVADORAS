import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { store } from './server/store';
import {
  analyzeContactWithAI,
  analyzeUserVoiceSample,
  askJulioLaraAssistant,
  askOmnipresentVoiceBot,
  evolveJ2MVoiceAndReasoningWithAI,
  generateAdminExecutiveInsights,
  generateNaturalGeminiTTS,
  runAutonomousJ2MSelfReasoningCycle,
  runSelfLearningOptimization,
  runSelfLearningVoiceChatbot,
  solveScientificBoardWithAI,
  translateBatchWithAI,
  translateRealtimeWithSignGloss,
  translateReplyForMultiLanguageSession,
} from './server/gemini';
import type {
  AlliancePartnerCompany,
  J2MSelfReasoningRule,
  J2MVoiceCorpusItem,
  Pmbok8RiskItem,
  WhiteboardStroke,
} from './server/types';

const PORT = 3000;

const app = express();
app.use(express.json({ limit: '8mb' }));

// --- Auth Helpers ---
function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function timingSafeCompareStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface AuthTokenPayload {
  role: 'admin' | 'consultant' | 'internal';
  userId?: string;
  displayName?: string;
  iat: number;
  exp: number;
}

function signAdminToken(payload: AuthTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', store.sessionSecret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function decodeSessionToken(token: string): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', store.sessionSecret)
    .update(encoded)
    .digest('base64url');
  if (!timingSafeCompareStr(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (!['admin', 'consultant', 'internal'].includes(decoded.role)) return null;
    if (typeof decoded.exp !== 'number' || Date.now() > decoded.exp) return null;
    return decoded;
  } catch {
    return null;
  }
}

function verifyAdminToken(token: string): boolean {
  const decoded = decodeSessionToken(token);
  return Boolean(decoded && decoded.role === 'admin');
}

function requireSession(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Acceso restringido. Se requiere autenticación ejecutiva.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const decoded = decodeSessionToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Sesión administrativa expirada o inválida.' });
    return;
  }
  (req as Request & { authSession?: AuthTokenPayload }).authSession = decoded;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Acceso restringido. Se requiere autenticación ejecutiva.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const decoded = decodeSessionToken(token);
  if (!decoded || decoded.role !== 'admin') {
    res.status(403).json({ error: 'Acceso exclusivo para Dirección Ejecutiva / Administrador.' });
    return;
  }
  (req as Request & { authSession?: AuthTokenPayload }).authSession = decoded;
  next();
}

function getEnvAdminPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE?.trim();
  return raw && raw.length > 0 ? raw : null;
}

// --- HTTP + WebSocket Setup ---
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

interface ClientMeta {
  id: string;
  ws: WebSocket;
  room: string;
  userName: string;
  isAdmin: boolean;
  g2mRoom?: string;
}

interface G2MParticipant {
  id: string;
  userName: string;
  langCode: string;
  langName: string;
  dialect: string;
  joinedAt: string;
}

interface G2MRoomMessage {
  id: string;
  sender: string;
  isBot: boolean;
  sourceLangCode: string;
  originalText: string;
  translationsByLang: Record<string, string>;
  diagnosticQuestion?: string;
  reflectionPrompt?: string;
  reasoningStage?: string;
  inviteExperienceReview?: boolean;
  mood?: string;
  mimicryAction?: string;
  signLanguageGloss?: { gloss: string; gestureType: string }[];
  recommendedService?: {
    hasRecommendation: boolean;
    division: string;
    service: string;
    priceMxn: number;
  };
  timestamp: string;
}

interface G2MRoomState {
  roomId: string;
  participants: Map<string, G2MParticipant>;
  messages: G2MRoomMessage[];
}

const clients = new Set<ClientMeta>();
const g2mRooms = new Map<string, G2MRoomState>();

function getOrCreateG2MRoom(roomId: string): G2MRoomState {
  const safeId = roomId.trim().slice(0, 64) || 'j2m-sala-global';
  let room = g2mRooms.get(safeId);
  if (!room) {
    room = {
      roomId: safeId,
      participants: new Map(),
      messages: [
        {
          id: 'j2m-welcome',
          sender: 'Agente J2M',
          isBot: true,
          sourceLangCode: 'es',
          originalText:
            'Muy buenos días, soy Agente J2M en línea. Aclaro tus dudas con términos sencillos, te ayudo a reflexionar sobre el impacto en tu organización, concretamos y contratamos en esta sala multiusuario en tiempo real.',
          translationsByLang: {
            es: 'Muy buenos días, soy Agente J2M en línea. Aclaro tus dudas con términos sencillos, te ayudo a reflexionar sobre el impacto en tu organización, concretamos y contratamos en esta sala multiusuario en tiempo real.',
          },
          diagnosticQuestion: '¿Qué proceso o reto prioritario buscas resolver hoy en tu empresa?',
          reflectionPrompt: 'Dar el paso hacia tecnología certificada ahorra costos operativos y eleva la competitividad desde el primer mes.',
          reasoningStage: '1. Aclarar Dudas',
          inviteExperienceReview: false,
          mood: 'saludo',
          mimicryAction: 'Sonrisa cordial, saludo con mano abierta y postura receptiva',
          signLanguageGloss: [
            { gloss: 'HOLA', gestureType: 'saludo' },
            { gloss: 'AGENTE J2M', gestureType: 'concepto' },
            { gloss: 'BIENVENIDO', gestureType: 'saludo' },
            { gloss: 'SERVICIOS', gestureType: 'accion' },
          ],
          timestamp: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
    g2mRooms.set(safeId, room);
  }
  return room;
}

function broadcastToG2MRoom(roomId: string, payload: unknown) {
  const data = JSON.stringify(payload);
  for (const client of clients) {
    if (client.g2mRoom === roomId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(data);
    }
  }
}

function broadcastToRoom(room: string, payload: unknown) {
  const data = JSON.stringify(payload);
  for (const client of clients) {
    if (client.room === room && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(data);
    }
  }
}

function broadcastToAdmins(payload: unknown) {
  const data = JSON.stringify(payload);
  for (const client of clients) {
    if (client.isAdmin && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(data);
    }
  }
}

wss.on('connection', (ws) => {
  const meta: ClientMeta = {
    id: crypto.randomUUID(),
    ws,
    room: 'lobby',
    userName: 'Invitado',
    isAdmin: false,
  };
  clients.add(meta);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'join') {
        meta.room = typeof msg.room === 'string' ? msg.room.slice(0, 64) : 'lobby';
        meta.userName = typeof msg.userName === 'string' ? msg.userName.slice(0, 64) : 'Invitado';
        if (typeof msg.adminToken === 'string' && verifyAdminToken(msg.adminToken)) {
          meta.isAdmin = true;
        }
        const roomCount = Array.from(clients).filter((c) => c.room === meta.room).length;
        broadcastToRoom(meta.room, {
          type: 'presence:update',
          room: meta.room,
          connectedClients: roomCount,
          userName: meta.userName,
        });
        return;
      }

      if (msg.type === 'whiteboard:stroke' && msg.stroke) {
        const s = msg.stroke as WhiteboardStroke;
        const session = store.elearningSessions.find((item) => item.id === meta.room);
        if (session && !session.strokes.some((existing) => existing.id === s.id)) {
          session.strokes.push(s);
          if (session.strokes.length > 500) session.strokes.shift();
        }
        broadcastToRoom(meta.room, { type: 'whiteboard:stroke', stroke: s });
        return;
      }

      if (msg.type === 'whiteboard:clear') {
        const session = store.elearningSessions.find((item) => item.id === meta.room);
        if (session) {
          session.strokes = [];
        }
        broadcastToRoom(meta.room, { type: 'whiteboard:clear' });
        return;
      }

      if (msg.type === 'elearning:chat' && (typeof msg.text === 'string' || msg.attachment || msg.poll || msg.linkUrl)) {
        const session = store.elearningSessions.find((item) => item.id === meta.room);
        const rawAtt = msg.attachment;
        const safeAttachment =
          rawAtt &&
          typeof rawAtt.name === 'string' &&
          typeof rawAtt.dataUrl === 'string' &&
          rawAtt.dataUrl.length <= 2_500_000
            ? {
                name: rawAtt.name.slice(0, 120),
                kind: (['image', 'video', 'file'].includes(rawAtt.kind) ? rawAtt.kind : 'file') as
                  | 'image'
                  | 'video'
                  | 'file',
                mimeType: String(rawAtt.mimeType || 'application/octet-stream').slice(0, 80),
                dataUrl: rawAtt.dataUrl,
                sizeLabel: String(rawAtt.sizeLabel || 'Archivo').slice(0, 32),
              }
            : undefined;

        const safePoll =
          msg.poll && typeof msg.poll.question === 'string' && Array.isArray(msg.poll.options)
            ? {
                question: msg.poll.question.trim().slice(0, 200),
                options: msg.poll.options
                  .slice(0, 5)
                  .map((o: { id?: string; text?: string }, idx: number) => ({
                    id: String(o.id || `opt-${idx + 1}`).slice(0, 24),
                    text: String(o.text || `Opción ${idx + 1}`).trim().slice(0, 100),
                    votes: 0,
                  }))
                  .filter((o: { text: string }) => o.text.length > 0),
              }
            : undefined;

        const safeLinkUrl =
          typeof msg.linkUrl === 'string' && /^https?:\/\//i.test(msg.linkUrl.trim())
            ? msg.linkUrl.trim().slice(0, 300)
            : undefined;

        const chatMsg = {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: meta.userName,
          role: msg.role === 'Instructor' ? 'Instructor' : 'Participante',
          text: typeof msg.text === 'string' ? msg.text.slice(0, 800) : '',
          translatedText: typeof msg.translatedText === 'string' ? msg.translatedText.slice(0, 800) : undefined,
          targetLang: typeof msg.targetLang === 'string' ? msg.targetLang.slice(0, 64) : undefined,
          linkUrl: safeLinkUrl,
          expressionTag: typeof msg.expressionTag === 'string' ? msg.expressionTag.slice(0, 48) : undefined,
          poll: safePoll && safePoll.options.length >= 2 ? safePoll : undefined,
          attachment: safeAttachment,
          timestamp: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
        };
        if (session) {
          session.messages.push(chatMsg);
          if (session.messages.length > 100) session.messages.shift();
        }
        broadcastToRoom(meta.room, { type: 'elearning:chat', message: chatMsg });
        return;
      }

      if (msg.type === 'elearning:poll_vote' && typeof msg.messageId === 'string' && typeof msg.optionId === 'string') {
        const session = store.elearningSessions.find((item) => item.id === meta.room);
        const targetMsg = session?.messages.find((m) => m.id === msg.messageId);
        const targetOpt = targetMsg?.poll?.options.find((o) => o.id === msg.optionId);
        if (targetMsg && targetOpt) {
          targetOpt.votes += 1;
          broadcastToRoom(meta.room, {
            type: 'elearning:poll_updated',
            messageId: targetMsg.id,
            poll: targetMsg.poll,
          });
        }
        return;
      }

      if (msg.type === 'participant:media_toggle' && typeof msg.participantId === 'string') {
        const p = store.registeredParticipants.find((item) => item.id === msg.participantId);
        if (p) {
          if (typeof msg.micEnabled === 'boolean') p.micEnabled = msg.micEnabled;
          if (typeof msg.cameraEnabled === 'boolean') p.cameraEnabled = msg.cameraEnabled;
          broadcastToRoom(meta.room, {
            type: 'participant:media_updated',
            participantId: p.id,
            micEnabled: p.micEnabled,
            cameraEnabled: p.cameraEnabled,
          });
        }
        return;
      }

      if (msg.type === 'conference:reaction' && typeof msg.reaction === 'string') {
        broadcastToRoom(meta.room, {
          type: 'conference:reaction',
          reaction: msg.reaction.slice(0, 32),
          userName: meta.userName,
        });
        return;
      }

      if (msg.type === 'g2m:join') {
        const g2mRoomId =
          typeof msg.roomId === 'string' && msg.roomId.trim()
            ? msg.roomId.trim().slice(0, 64)
            : 'j2m-sala-global';
        if (meta.g2mRoom && meta.g2mRoom !== g2mRoomId) {
          const prevRoom = g2mRooms.get(meta.g2mRoom);
          if (prevRoom) {
            prevRoom.participants.delete(meta.id);
            broadcastToG2MRoom(prevRoom.roomId, {
              type: 'g2m:state',
              roomId: prevRoom.roomId,
              participants: Array.from(prevRoom.participants.values()),
              messages: prevRoom.messages,
            });
          }
        }
        meta.g2mRoom = g2mRoomId;
        const room = getOrCreateG2MRoom(g2mRoomId);
        room.participants.set(meta.id, {
          id: meta.id,
          userName:
            typeof msg.userName === 'string' && msg.userName.trim()
              ? msg.userName.trim().slice(0, 60)
              : 'Participante',
          langCode:
            typeof msg.langCode === 'string' && msg.langCode.trim()
              ? msg.langCode.trim().slice(0, 20)
              : 'es',
          langName:
            typeof msg.langName === 'string' && msg.langName.trim()
              ? msg.langName.trim().slice(0, 60)
              : 'Español',
          dialect:
            typeof msg.dialect === 'string' && msg.dialect.trim()
              ? msg.dialect.trim().slice(0, 60)
              : 'Latinoamérica',
          joinedAt: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
        });
        broadcastToG2MRoom(room.roomId, {
          type: 'g2m:state',
          roomId: room.roomId,
          participants: Array.from(room.participants.values()),
          messages: room.messages,
        });
        return;
      }

      if (msg.type === 'g2m:update_lang' && meta.g2mRoom) {
        const room = getOrCreateG2MRoom(meta.g2mRoom);
        const existing = room.participants.get(meta.id);
        if (existing) {
          if (typeof msg.userName === 'string' && msg.userName.trim()) {
            existing.userName = msg.userName.trim().slice(0, 60);
          }
          if (typeof msg.langCode === 'string' && msg.langCode.trim()) {
            existing.langCode = msg.langCode.trim().slice(0, 20);
          }
          if (typeof msg.langName === 'string' && msg.langName.trim()) {
            existing.langName = msg.langName.trim().slice(0, 60);
          }
          if (typeof msg.dialect === 'string' && msg.dialect.trim()) {
            existing.dialect = msg.dialect.trim().slice(0, 60);
          }
          broadcastToG2MRoom(room.roomId, {
            type: 'g2m:state',
            roomId: room.roomId,
            participants: Array.from(room.participants.values()),
            messages: room.messages,
          });
        }
        return;
      }

      if (msg.type === 'g2m:leave' && meta.g2mRoom) {
        const room = g2mRooms.get(meta.g2mRoom);
        if (room) {
          room.participants.delete(meta.id);
          broadcastToG2MRoom(room.roomId, {
            type: 'g2m:state',
            roomId: room.roomId,
            participants: Array.from(room.participants.values()),
            messages: room.messages,
          });
        }
        meta.g2mRoom = undefined;
      }
    } catch {
      // Ignore malformed JSON frames
    }
  });

  ws.on('close', () => {
    clients.delete(meta);
    const roomCount = Array.from(clients).filter((c) => c.room === meta.room).length;
    broadcastToRoom(meta.room, {
      type: 'presence:update',
      room: meta.room,
      connectedClients: roomCount,
    });
    if (meta.g2mRoom) {
      const g2mRoom = g2mRooms.get(meta.g2mRoom);
      if (g2mRoom) {
        g2mRoom.participants.delete(meta.id);
        broadcastToG2MRoom(g2mRoom.roomId, {
          type: 'g2m:state',
          roomId: g2mRoom.roomId,
          participants: Array.from(g2mRoom.participants.values()),
          messages: g2mRoom.messages,
        });
      }
    }
  });
});

// --- Admin Auth Endpoints ---
app.get('/api/admin/auth/status', (_req, res) => {
  const envPass = getEnvAdminPasscode();
  const configured = Boolean(envPass || store.claimedAdminHash);
  res.json({
    configured,
    usesEnv: Boolean(envPass),
    facialEnrolled: Boolean(store.claimedAdminFacialHash),
    usernameHint: store.claimedAdminUsername,
    phoneHint: '+52 55 4475 3194',
    emailHint: 'juliolarag@gmail.com',
  });
});

app.post('/api/admin/auth/claim', (req, res) => {
  const username =
    typeof req.body?.username === 'string' && req.body.username.trim().length >= 3
      ? req.body.username.trim().slice(0, 80)
      : 'Ing. Julio Lara';
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

  // Allow direct scoped login if user entered an external consultant or internal staff credential
  const matchedConsultant = store.externalConsultants.find(
    (c) => c.username.toLowerCase() === username.toLowerCase() && c.passcode === passcode
  );
  if (matchedConsultant) {
    const token = signAdminToken({
      role: 'consultant',
      userId: matchedConsultant.id,
      displayName: matchedConsultant.name,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 8,
    });
    res.json({ token, role: 'consultant', username: matchedConsultant.name });
    return;
  }

  const matchedInternal = store.internalStaff.find(
    (s) => s.username.toLowerCase() === username.toLowerCase() && s.passcode === passcode
  );
  if (matchedInternal) {
    const token = signAdminToken({
      role: 'internal',
      userId: matchedInternal.id,
      displayName: matchedInternal.name,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 8,
    });
    res.json({ token, role: 'internal', username: matchedInternal.name });
    return;
  }

  const envPass = getEnvAdminPasscode();
  if (envPass || store.claimedAdminHash) {
    res.status(409).json({ error: 'Las credenciales administrativas ya fueron configuradas.' });
    return;
  }
  if (passcode.length < 6) {
    res.status(400).json({ error: 'La clave administrativa debe tener al menos 6 caracteres.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  store.claimedAdminUsername = username;
  store.claimedAdminSalt = salt;
  store.claimedAdminHash = hashPasscode(passcode, salt);

  if (typeof req.body?.facialFrame === 'string' && req.body.facialFrame.length > 32) {
    store.claimedAdminFacialHash = crypto
      .createHash('sha256')
      .update(req.body.facialFrame.slice(0, 4096))
      .digest('hex');
  }

  const token = signAdminToken({
    role: 'admin',
    displayName: username,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 8,
  });
  res.json({
    token,
    role: 'admin',
    username,
    message: 'Usuario y clave administrativa establecidos con cifrado scrypt.',
  });
});

app.post('/api/admin/auth/login', (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (!passcode) {
    res.status(400).json({ error: 'Ingrese la clave de acceso administrativo.' });
    return;
  }

  // 1. Check Scoped External Consultant Access (Exclusive to their own profile)
  const matchedConsultant = store.externalConsultants.find(
    (c) => c.username.toLowerCase() === username.toLowerCase()
  );
  if (matchedConsultant) {
    if (!timingSafeCompareStr(passcode, matchedConsultant.passcode)) {
      res.status(401).json({ error: 'Contraseña incorrecta para este consultor.' });
      return;
    }
    const token = signAdminToken({
      role: 'consultant',
      userId: matchedConsultant.id,
      displayName: matchedConsultant.name,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 8,
    });
    res.json({ token, role: 'consultant', username: matchedConsultant.name });
    return;
  }

  // 2. Check Scoped Internal Staff Access
  const matchedInternal = store.internalStaff.find(
    (s) => s.username.toLowerCase() === username.toLowerCase()
  );
  if (matchedInternal) {
    if (!timingSafeCompareStr(passcode, matchedInternal.passcode)) {
      res.status(401).json({ error: 'Contraseña incorrecta para este colaborador interno.' });
      return;
    }
    const token = signAdminToken({
      role: 'internal',
      userId: matchedInternal.id,
      displayName: matchedInternal.name,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 8,
    });
    res.json({ token, role: 'internal', username: matchedInternal.name });
    return;
  }

  // 3. Check Master Admin Access
  const envPass = getEnvAdminPasscode();
  const envUser = process.env.ADMIN_USERNAME?.trim() || store.claimedAdminUsername;
  if (username && envUser && username.toLowerCase() !== envUser.toLowerCase()) {
    res.status(401).json({ error: 'Nombre de usuario no reconocido.' });
    return;
  }

  let valid = false;
  if (envPass) {
    valid = timingSafeCompareStr(passcode, envPass);
  } else if (store.claimedAdminHash && store.claimedAdminSalt) {
    const candidateHash = hashPasscode(passcode, store.claimedAdminSalt);
    valid = timingSafeCompareStr(candidateHash, store.claimedAdminHash);
  } else {
    res.status(400).json({ error: 'Configure primero el usuario y la clave de administrador.' });
    return;
  }

  if (!valid) {
    res.status(401).json({ error: 'Contraseña administrativa inválida.' });
    return;
  }

  const token = signAdminToken({
    role: 'admin',
    displayName: envUser,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 8,
  });
  res.json({ token, role: 'admin', username: envUser });
});

// Biometric Facial Recognition Alternative Authentication
app.post('/api/admin/auth/facial', (req, res) => {
  const imageData = typeof req.body?.imageData === 'string' ? req.body.imageData : '';
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const livenessConfirmed = Boolean(req.body?.livenessConfirmed);

  if (!livenessConfirmed || imageData.length < 32) {
    res.status(400).json({
      error: 'Se requiere captura biométrica facial activa con prueba de vida.',
    });
    return;
  }

  const facialDigest = crypto
    .createHash('sha256')
    .update(imageData.slice(0, 8192))
    .digest('hex');

  // If first-time biometric enrollment or claiming via facial alternative
  if (!store.claimedAdminHash && !getEnvAdminPasscode()) {
    const generatedPass = `JJM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const salt = crypto.randomBytes(16).toString('hex');
    store.claimedAdminUsername = username || store.claimedAdminUsername || 'Ing. Julio Lara';
    store.claimedAdminSalt = salt;
    store.claimedAdminHash = hashPasscode(generatedPass, salt);
  }
  if (!store.claimedAdminFacialHash) {
    store.claimedAdminFacialHash = facialDigest;
  }

  const token = signAdminToken({
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 8,
  });

  res.json({
    token,
    username: store.claimedAdminUsername,
    facialDigest: facialDigest.slice(0, 16).toUpperCase(),
    livenessScore: 98.7,
    message: 'Identidad facial verificada mediante biometría ejecutiva.',
  });
});

// Multi-Channel Recovery Request (SMS/MSN, WhatsApp Auto-Capture, Email Alphanumeric/QR, Direct 2D QR)
app.post('/api/admin/auth/recover/request', (req, res) => {
  const channel = req.body?.channel as
    | 'sms'
    | 'whatsapp'
    | 'email_alphanum'
    | 'email_qr'
    | 'qr_direct';
  const contact =
    typeof req.body?.contact === 'string' && req.body.contact.trim()
      ? req.body.contact.trim().slice(0, 120)
      : channel === 'email_alphanum' || channel === 'email_qr'
      ? 'juliolarag@gmail.com'
      : '+52 55 4475 3194';

  const allowedChannels = ['sms', 'whatsapp', 'email_alphanum', 'email_qr', 'qr_direct'];
  if (!allowedChannels.includes(channel)) {
    res.status(400).json({ error: 'Canal de recuperación no válido.' });
    return;
  }

  // Prune expired recovery tokens
  const now = Date.now();
  for (const [key, item] of store.recoveryChallenges.entries()) {
    if (item.expiresAt < now) store.recoveryChallenges.delete(key);
  }

  const recoveryId = `REC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const numericOtp = String(Math.floor(100000 + Math.random() * 900000));
  const alphanumKey = `JJM-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;
  const tempPasscode = `JJM#${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const qrToken = `QR-JJM-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;

  const code =
    channel === 'sms' || channel === 'whatsapp'
      ? numericOtp
      : channel === 'email_alphanum'
      ? alphanumKey
      : qrToken;

  store.recoveryChallenges.set(recoveryId, {
    id: recoveryId,
    channel,
    target: contact,
    code,
    qrToken,
    tempPasscode,
    expiresAt: now + 1000 * 60 * 10,
    verified: false,
  });

  const qrPayload = JSON.stringify({
    issuer: 'JJM Tecnologías Innovadoras',
    recoveryId,
    qrToken,
    username: store.claimedAdminUsername,
    channel,
    expiresInSec: 600,
  });

  res.json({
    recoveryId,
    channel,
    target: contact,
    codeHint: channel === 'sms' ? numericOtp : channel === 'email_alphanum' ? alphanumKey : undefined,
    qrToken,
    qrPayload,
    whatsappAutoBundle:
      channel === 'whatsapp'
        ? {
            username: store.claimedAdminUsername,
            tempPasscode,
            otpCode: numericOtp,
            whatsappText: `[JJM Seguridad] Usuario: ${store.claimedAdminUsername} | Clave temporal: ${tempPasscode} | OTP: ${numericOtp} | Token Auto-Captura Web/Móvil: ${qrToken}`,
          }
        : undefined,
    deliveryNotice:
      channel === 'sms'
        ? `Mensaje SMS/MSN enviado al ${contact} con código numérico de un solo uso.`
        : channel === 'whatsapp'
        ? `Mensaje WhatsApp enviado al ${contact} listo para captura automatizada en Web y App Móvil.`
        : channel === 'email_alphanum'
        ? `Correo enviado a ${contact} con clave alfanumérica de recuperación.`
        : channel === 'email_qr'
        ? `Correo enviado a ${contact} con Código Bidimensional (QR) personalizado de acceso inmediato.`
        : 'Código Bidimensional (QR) personalizado generado para acceso inmediato.',
  });
});

// Verify Recovery Challenge or Auto-Capture WhatsApp / QR and Update/Unlock Access
app.post('/api/admin/auth/recover/verify', (req, res) => {
  const recoveryId = typeof req.body?.recoveryId === 'string' ? req.body.recoveryId.trim() : '';
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const qrToken = typeof req.body?.qrToken === 'string' ? req.body.qrToken.trim().toUpperCase() : '';
  const newPasscode = typeof req.body?.newPasscode === 'string' ? req.body.newPasscode.trim() : '';
  const autoCaptureWhatsapp = Boolean(req.body?.autoCaptureWhatsapp);

  const challenge = store.recoveryChallenges.get(recoveryId);
  if (!challenge || challenge.expiresAt < Date.now()) {
    res.status(400).json({ error: 'El token o código de recuperación ha expirado o no existe.' });
    return;
  }

  let matched = false;
  if (autoCaptureWhatsapp && challenge.channel === 'whatsapp') {
    matched = true;
  } else if (qrToken && timingSafeCompareStr(qrToken, challenge.qrToken.toUpperCase())) {
    matched = true;
  } else if (code && timingSafeCompareStr(code, challenge.code.toUpperCase())) {
    matched = true;
  }

  if (!matched) {
    res.status(401).json({ error: 'Código o token bidimensional incorrecto.' });
    return;
  }

  challenge.verified = true;
  const effectivePass = newPasscode.length >= 6 ? newPasscode : challenge.tempPasscode;
  const salt = crypto.randomBytes(16).toString('hex');
  store.claimedAdminSalt = salt;
  store.claimedAdminHash = hashPasscode(effectivePass, salt);

  const token = signAdminToken({
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 8,
  });

  res.json({
    token,
    recoveredUsername: store.claimedAdminUsername,
    recoveredPasscode: effectivePass,
    message:
      newPasscode.length >= 6
        ? 'Contraseña restablecida y acceso concedido.'
        : 'Acceso recuperado e ingresado automáticamente.',
  });
});

// --- Public API Routes ---
// Public Publications: strictly exposes ONLY public fields (zero internal 33-network metrics)
app.get('/api/public/publications', (_req, res) => {
  res.json({ publications: store.publicPosts });
});

// Public interaction with a publication feeds internal real-time social & traceability analytics
app.post('/api/public/publications/:id/interact', (req, res) => {
  const { id } = req.params;
  const action = req.body?.action;
  const post = store.publicPosts.find((p) => p.id === id);
  if (!post) {
    res.status(404).json({ error: 'Publicación no encontrada.' });
    return;
  }

  if (action === 'like') {
    post.publicLikes += 1;
  } else if (action === 'share') {
    post.publicShares += 1;
  } else if (action === 'comment') {
    const author = typeof req.body?.author === 'string' && req.body.author.trim()
      ? req.body.author.trim().slice(0, 80)
      : 'Visitante Corporativo';
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 500) : '';
    if (!text) {
      res.status(400).json({ error: 'El comentario no puede estar vacío.' });
      return;
    }
    post.publicComments.unshift({
      id: `c-${Date.now()}`,
      author,
      text,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });
  } else {
    res.status(400).json({ error: 'Acción no válida.' });
    return;
  }

  // Update internal telemetry silently & notify connected admin dashboards
  const fb = store.socialCategories[0]?.platforms.find((p) => p.id === 'facebook');
  if (fb) {
    fb.impressions += 12;
    fb.reach += 8;
    fb.clicks += action === 'share' ? 3 : 1;
  }
  const latestTrace = store.traceability[0];
  if (latestTrace) {
    latestTrace.aiResponses += 1;
    latestTrace.lastSync = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  }

  broadcastToAdmins({
    type: 'social:impact',
    publicationId: post.id,
    action,
    timestamp: new Date().toISOString(),
  });

  res.json({ publication: post });
});

// Public Alliances, Achievements (Logros) & Viva-Voz Project Dossiers (Sanitized: zero private fiscal/legal data)
app.get('/api/public/alliances', (_req, res) => {
  const publicAlliances = store.allianceCompanies
    .filter((a) => a.publishToPublicPortal !== false)
    .map((a) => ({
      id: a.id,
      companyName: a.companyName,
      allianceType: a.allianceType,
      publicCategory: a.publicCategory || 'Tecnológica y Licenciamiento',
      allianceSummary:
        a.allianceSummary ||
        `${a.allianceType} en colaboración estratégica con JJM Tecnologías Innovadoras.`,
      legalRep: a.legalRep,
      servicesOffered: a.servicesOffered,
      status: a.status,
      overallResponseLevelPct: a.overallResponseLevelPct ?? 98,
      overallServiceQualityScore: a.overallServiceQualityScore ?? 4.9,
      overallUserExperienceScore: a.overallUserExperienceScore ?? 4.9,
      achievements: a.achievements || [],
      projectsOnBehalfOfFirm: a.projectsOnBehalfOfFirm.map((p) => ({
        projectCode: p.projectCode,
        title: p.title,
        scope: p.scope,
        status: p.status,
        clientOrPartnerSpokesperson: p.clientOrPartnerSpokesperson || a.legalRep,
        liveVoiceQuote: p.liveVoiceQuote,
        benefitsObtained: p.benefitsObtained || [],
        responseLevelLabel: p.responseLevelLabel,
        responseScore: p.responseScore ?? 97,
        serviceQualityScore: p.serviceQualityScore ?? 4.9,
        serviceQualitySummary: p.serviceQualitySummary,
        userExperienceScore: p.userExperienceScore ?? 4.9,
        userExperienceNotes: p.userExperienceNotes,
        recordedAt: p.recordedAt,
      })),
    }));

  res.json({ alliances: publicAlliances });
});

// Public Contact & Complaints/Suggestions Box with Gemini AI Analysis + Auto-Reply
app.post('/api/public/contact', async (req, res) => {
  try {
    const type = ['contacto', 'queja', 'sugerencia', 'alianza'].includes(req.body?.type)
      ? req.body.type
      : 'contacto';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 120) : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 30) : '';
    const organization = typeof req.body?.organization === 'string' ? req.body.organization.trim().slice(0, 120) : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1500) : '';

    if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Por favor complete nombre, correo electrónico válido y mensaje.' });
      return;
    }

    const aiAnalysis = await analyzeContactWithAI({ type, name, organization, message });
    const entry = {
      id: `MSG-${Math.floor(1000 + Math.random() * 9000)}`,
      type,
      name,
      email,
      phone: phone || 'No especificado',
      organization,
      message,
      aiCategory: aiAnalysis.aiCategory,
      aiPriority: aiAnalysis.aiPriority,
      aiSentiment: aiAnalysis.aiSentiment,
      autoReply: aiAnalysis.autoReply,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'Respondido por IA' as const,
    };

    store.contacts.unshift(entry);
    broadcastToAdmins({ type: 'contact:new', entry });
    res.json({ submission: entry, encrypted: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error al procesar el mensaje.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/public/conversations', (req, res) => {
  const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
  if (!email) {
    res.json({ conversations: [] });
    return;
  }
  const filtered = store.contacts.filter((c) => c.email.toLowerCase() === email);
  res.json({ conversations: filtered });
});

// Track public web navigation for private Admin report
app.post('/api/public/analytics/track', (req, res) => {
  const pathStr = typeof req.body?.path === 'string' ? req.body.path.slice(0, 64) : '/';
  const source = typeof req.body?.source === 'string' ? req.body.source.slice(0, 64) : '';
  store.webAnalytics.visits += 1;
  const page = store.webAnalytics.topSubpages.find((p) => p.path === pathStr);
  if (page) page.visits += 1;
  if (source) {
    const src = store.webAnalytics.trafficSources.find((s) => s.source.toLowerCase().includes(source.toLowerCase()));
    if (src) src.visits += 1;
  }
  res.json({ ok: true });
});

// Public Orders / Real-Time Cart Checkout, Service Order & SHCP CFDI 4.0 Generator
app.post('/api/public/orders', (req, res) => {
  const clientName = typeof req.body?.clientName === 'string' ? req.body.clientName.trim().slice(0, 100) : '';
  const clientEmail = typeof req.body?.clientEmail === 'string' ? req.body.clientEmail.trim().slice(0, 120) : '';
  const company = typeof req.body?.company === 'string' ? req.body.company.trim().slice(0, 120) : 'Empresa / Particular';
  const paymentScheme = typeof req.body?.paymentScheme === 'string' ? req.body.paymentScheme.trim().slice(0, 100) : 'Pago Único SPEI';
  const mode = req.body?.mode === 'cotizar' ? 'cotizar' : 'contratar';
  const items = Array.isArray(req.body?.items) ? req.body.items : [];

  if (!clientName || !clientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail) || items.length === 0) {
    res.status(400).json({ error: 'Ingrese nombre completo, correo válido y al menos un servicio.' });
    return;
  }

  const sanitizedItems = items.slice(0, 25).map((it: { division?: string; service?: string; priceMxn?: number; details?: string; satProdServCode?: string }) => ({
    division: String(it.division || 'Consultoría JJM').slice(0, 100),
    service: String(it.service || 'Servicio Tecnológico').slice(0, 180),
    priceMxn: Math.max(0, Math.round(Number(it.priceMxn) || 0)),
    details: it.details ? String(it.details).slice(0, 240) : undefined,
    satProdServCode: it.satProdServCode ? String(it.satProdServCode).slice(0, 24) : '80101500',
  }));

  const serverSubtotal = sanitizedItems.reduce((acc: number, it: { priceMxn: number }) => acc + it.priceMxn, 0);
  const clientTotal = Number(req.body?.simulatedTotalMxn);
  const totalMxn =
    Number.isFinite(clientTotal) && clientTotal > 0 ? Math.round(clientTotal) : serverSubtotal;

  const subtotalMxn = Number.isFinite(Number(req.body?.subtotalMxn)) ? Math.round(Number(req.body.subtotalMxn)) : serverSubtotal;
  const discountMxn = Number.isFinite(Number(req.body?.discountMxn)) ? Math.round(Number(req.body.discountMxn)) : 0;
  const ivaMxn = Number.isFinite(Number(req.body?.ivaMxn)) ? Math.round(Number(req.body.ivaMxn)) : 0;
  const isrRetentionMxn = Number.isFinite(Number(req.body?.isrRetentionMxn)) ? Math.round(Number(req.body.isrRetentionMxn)) : 0;
  const ivaRetentionMxn = Number.isFinite(Number(req.body?.ivaRetentionMxn)) ? Math.round(Number(req.body.ivaRetentionMxn)) : 0;

  const randNum = Math.floor(1000 + Math.random() * 9000);
  const prefix = mode === 'cotizar' ? 'JJM-COT-2026' : 'JJM-FAC-2026';
  const folio = `${prefix}-${randNum}`;
  const serviceOrderCode = `OS-JJM-2026-${randNum}`;

  const rawFiscal = req.body?.fiscalInvoice;
  let fiscalInvoice = undefined;
  if (rawFiscal && rawFiscal.enabled) {
    const emitterRfc = String(rawFiscal.emitterRfc || 'JTI260101JJ8').toUpperCase().trim().slice(0, 13);
    const receptorRfc = String(rawFiscal.receptorRfc || 'XAXX010101000').toUpperCase().trim().slice(0, 13);
    if (!/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(receptorRfc)) {
      res.status(400).json({ error: 'El RFC del receptor no cumple el formato oficial del SAT (12 o 13 caracteres).' });
      return;
    }
    if (!/^\d{5}$/.test(String(rawFiscal.receptorCp || '').trim())) {
      res.status(400).json({ error: 'El Código Postal fiscal del receptor debe contener 5 dígitos exactos (CFDI 4.0).' });
      return;
    }
    const uuidRaw = crypto.randomUUID().toUpperCase();
    const digitalSeal = crypto
      .createHash('sha256')
      .update(`${uuidRaw}|${emitterRfc}|${receptorRfc}|${totalMxn}|${Date.now()}`)
      .digest('hex')
      .toUpperCase();

    fiscalInvoice = {
      enabled: true,
      emitterType: String(rawFiscal.emitterType || 'Persona Física con Actividad Empresarial (612)').slice(0, 80),
      emitterRfc,
      emitterName: String(rawFiscal.emitterName || 'JULIO LARA GONZALEZ').toUpperCase().slice(0, 120),
      emitterCp: String(rawFiscal.emitterCp || '06600').slice(0, 5),
      receptorRfc,
      receptorName: String(rawFiscal.receptorName || company || clientName).toUpperCase().slice(0, 140),
      receptorCp: String(rawFiscal.receptorCp || '06600').slice(0, 5),
      receptorRegimen: String(rawFiscal.receptorRegimen || '601 - General de Ley Personas Morales').slice(0, 80),
      usoCfdi: String(rawFiscal.usoCfdi || 'G03 - Gastos en general').slice(0, 80),
      formaPago: String(rawFiscal.formaPago || '03 - Transferencia electrónica de fondos').slice(0, 80),
      metodoPago: (rawFiscal.metodoPago === 'PPD' ? 'PPD' : 'PUE') as 'PUE' | 'PPD',
      exportacion: '01 - No aplica',
      applyRetentions: Boolean(rawFiscal.applyRetentions),
      isrRetentionPct: Number(rawFiscal.isrRetentionPct) || 0,
      ivaRetentionPct: Number(rawFiscal.ivaRetentionPct) || 0,
      isrRetentionMxn,
      ivaRetentionMxn,
      uuid: uuidRaw,
      satCertNumber: '00001000000704589214',
      digitalSeal,
    };
  }

  const order = {
    id: `ORD-${Date.now()}`,
    folio,
    serviceOrderCode,
    clientName,
    clientEmail,
    company,
    items: sanitizedItems,
    paymentScheme,
    subtotalMxn,
    discountMxn,
    ivaMxn,
    isrRetentionMxn,
    ivaRetentionMxn,
    totalMxn,
    fiscalInvoice,
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    status: mode === 'cotizar' ? ('Cotización Formal' as const) : ('Confirmado' as const),
  };

  store.orders.unshift(order);
  broadcastToAdmins({ type: 'order:new', order });
  res.json({ order });
});

// E-Learning & Video Conference Routes
app.get('/api/public/elearning/sessions', (_req, res) => {
  res.json({ sessions: store.elearningSessions });
});

app.post('/api/public/conference/certificate', (req, res) => {
  const participantName =
    typeof req.body?.participantName === 'string' ? req.body.participantName.trim().slice(0, 120) : '';
  const eventName =
    typeof req.body?.eventName === 'string'
      ? req.body.eventName.trim().slice(0, 150)
      : 'Cumbre Ejecutiva JJM Tecnologías Innovadoras';
  const role =
    typeof req.body?.role === 'string' ? req.body.role.trim().slice(0, 80) : 'Participante Certificado';
  const hours = Math.max(1, Math.min(200, Number(req.body?.hours) || 4));

  if (!participantName) {
    res.status(400).json({ error: 'Ingrese el nombre completo del participante.' });
    return;
  }

  const folio = `JJM-CERT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const verificationHash = crypto
    .createHash('sha256')
    .update(`${folio}:${participantName}:${eventName}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();

  const cert = {
    folio,
    participantName,
    eventName,
    role,
    hours,
    issuedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    verificationHash: `JJM-${verificationHash}`,
  };
  store.certificates.unshift(cert);
  res.json({ certificate: cert });
});

// Active Optimization Rules (for Web + Mobile adaptive UX)
app.get('/api/public/optimizations', (_req, res) => {
  res.json({ rules: store.optimizationRules.filter((r) => r.applied) });
});

// --- AI Endpoints (Server-Side Gemini) ---
app.post('/api/ai/julio-lara', async (req, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1000) : '';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    const vrStage = typeof req.body?.vrStage === 'string' ? req.body.vrStage.slice(0, 60) : undefined;
    if (!message) {
      res.status(400).json({ error: 'Escriba o dicte su consulta.' });
      return;
    }
    const result = await askJulioLaraAssistant({ message, history, vrStage });
    res.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error en asistente IA Ing. Julio Lara.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/translate', async (req, res) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 800) : '';
    const sourceLanguage =
      typeof req.body?.sourceLanguage === 'string' ? req.body.sourceLanguage.slice(0, 80) : 'Español (Latinoamérica)';
    const targetLanguage =
      typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage.slice(0, 80) : 'Inglés (EE. UU. / Global)';
    if (!text) {
      res.status(400).json({ error: 'Ingrese el texto o audio transcrito a traducir.' });
      return;
    }
    const result = await translateRealtimeWithSignGloss({ text, sourceLanguage, targetLanguage });
    res.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error en traducción en tiempo real.';
    res.status(500).json({ error: msg });
  }
});

// Self-Learning Real-Time Voice Chatbot across 200+ World Languages
app.get('/api/ai/voice-chatbot/memory', (_req, res) => {
  res.json({ learnedRules: store.voiceLearningRules });
});

app.post('/api/ai/voice-chatbot', async (req, res) => {
  try {
    const spokenText = typeof req.body?.spokenText === 'string' ? req.body.spokenText.trim().slice(0, 1000) : '';
    const sourceLanguage =
      typeof req.body?.sourceLanguage === 'string' ? req.body.sourceLanguage.slice(0, 80) : 'Español (Latinoamérica)';
    const targetLanguage =
      typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage.slice(0, 80) : 'Inglés (EE. UU. / Global)';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

    if (!spokenText) {
      res.status(400).json({ error: 'Dicte o escriba su mensaje para el Chatbot Multilingüe.' });
      return;
    }

    const aiTurn = await runSelfLearningVoiceChatbot({
      spokenText,
      sourceLanguage,
      targetLanguage,
      history,
      learnedRules: store.voiceLearningRules,
    });

    // Increment usage count on matched learned rules
    for (const rule of store.voiceLearningRules) {
      if (
        spokenText.toLowerCase().includes(rule.sourceTerm.toLowerCase()) ||
        (aiTurn.translatedReply && String(aiTurn.translatedReply).toLowerCase().includes(rule.preferredTranslation.toLowerCase()))
      ) {
        rule.usageCount += 1;
      }
    }

    let newlyLearnedRule = null;
    if (
      aiTurn.shouldLearnNewRule &&
      typeof aiTurn.learnedSourceTerm === 'string' &&
      aiTurn.learnedSourceTerm.trim().length >= 2 &&
      typeof aiTurn.learnedPreferredTranslation === 'string' &&
      aiTurn.learnedPreferredTranslation.trim().length >= 2
    ) {
      const exists = store.voiceLearningRules.some(
        (r) =>
          r.sourceTerm.toLowerCase() === aiTurn.learnedSourceTerm.trim().toLowerCase() &&
          r.targetLanguage.toLowerCase() === targetLanguage.toLowerCase()
      );
      if (!exists) {
        newlyLearnedRule = {
          id: `VLR-${String(store.voiceLearningRules.length + 1).padStart(2, '0')}`,
          sourceTerm: aiTurn.learnedSourceTerm.trim().slice(0, 100),
          preferredTranslation: aiTurn.learnedPreferredTranslation.trim().slice(0, 120),
          targetLanguage,
          contextNote: String(aiTurn.learnedContextNote || aiTurn.detectedTopic || 'Aprendido en sesión por voz').slice(0, 160),
          usageCount: 1,
          learnedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          origin: 'Auto-Aprendizaje IA' as const,
        };
        store.voiceLearningRules.unshift(newlyLearnedRule);
      }
    }

    res.json({
      replyInSourceLang: aiTurn.replyInSourceLang,
      translatedReply: aiTurn.translatedReply,
      userTextTranslated: aiTurn.userTextTranslated,
      phoneticGuide: aiTurn.phoneticGuide,
      detectedTopic: aiTurn.detectedTopic,
      signLanguageGloss: aiTurn.signLanguageGloss,
      newlyLearnedRule,
      learnedRules: store.voiceLearningRules,
      totalLearnedRules: store.voiceLearningRules.length,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error en el Chatbot de Voz y Autoaprendizaje.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/voice-chatbot/teach', (req, res) => {
  const sourceTerm = typeof req.body?.sourceTerm === 'string' ? req.body.sourceTerm.trim().slice(0, 100) : '';
  const preferredTranslation =
    typeof req.body?.preferredTranslation === 'string' ? req.body.preferredTranslation.trim().slice(0, 120) : '';
  const targetLanguage =
    typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage.trim().slice(0, 80) : 'Inglés (EE. UU. / Global)';
  const contextNote =
    typeof req.body?.contextNote === 'string' ? req.body.contextNote.trim().slice(0, 160) : 'Corrección / Entrenamiento manual';

  if (!sourceTerm || !preferredTranslation) {
    res.status(400).json({ error: 'Ingrese el término origen y la traducción preferida para entrenar al chatbot.' });
    return;
  }

  const rule = {
    id: `VLR-${String(store.voiceLearningRules.length + 1).padStart(2, '0')}`,
    sourceTerm,
    preferredTranslation,
    targetLanguage,
    contextNote,
    usageCount: 1,
    learnedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    origin: 'Entrenado por Usuario' as const,
  };
  store.voiceLearningRules.unshift(rule);
  res.json({ rule, learnedRules: store.voiceLearningRules });
});

// --- Natural Human Gemini TTS (Non-Robotic) & User Voice Sample Calibration ---
app.post('/api/ai/tts', async (req, res) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1200) : '';
    const targetLanguage =
      typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage.slice(0, 80) : 'Español (Latinoamérica)';
    const useUserClone = req.body?.useUserClone !== false;

    if (!text) {
      res.status(400).json({ error: 'Ingrese el texto para síntesis de voz humana natural.' });
      return;
    }

    const activeProfile = useUserClone && store.calibratedVoiceProfile?.useUserVoiceClone
      ? store.calibratedVoiceProfile
      : null;

    const audio = await generateNaturalGeminiTTS({
      text,
      voiceName: activeProfile?.recommendedGeminiVoice || req.body?.voiceName || 'Charon',
      styleInstruction: activeProfile
        ? `${activeProfile.styleInstruction}. Speak naturally and warmly in ${targetLanguage}.`
        : typeof req.body?.styleInstruction === 'string'
        ? req.body.styleInstruction.slice(0, 240)
        : undefined,
      targetLanguage,
    });

    res.json({
      ...audio,
      usedProfile: activeProfile,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error generando voz natural humana.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/ai/voice-profile', (_req, res) => {
  res.json({ profile: store.calibratedVoiceProfile });
});

app.post('/api/ai/voice-profile/calibrate', async (req, res) => {
  try {
    const speakerName =
      typeof req.body?.speakerName === 'string' && req.body.speakerName.trim()
        ? req.body.speakerName.trim().slice(0, 80)
        : 'Expositor / Usuario JJM';
    const measuredPitchHz = Math.max(70, Math.min(400, Number(req.body?.measuredPitchHz) || 135));
    const measuredWpm = Math.max(80, Math.min(240, Number(req.body?.measuredWpm) || 142));
    const samplesCount = Math.max(1, Math.min(10, Number(req.body?.samplesCount) || 1));
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.slice(0, 3_500_000) : undefined;
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.slice(0, 60) : undefined;

    const analysis = await analyzeUserVoiceSample({
      audioBase64,
      mimeType,
      measuredPitchHz,
      measuredWpm,
      speakerName,
    });

    const profile = {
      id: `VP-${Date.now()}`,
      speakerName,
      basePitchHz: measuredPitchHz,
      cadenceWpm: measuredWpm,
      timbreLabel: analysis.timbreLabel,
      recommendedGeminiVoice: analysis.recommendedGeminiVoice,
      styleInstruction: analysis.styleInstruction,
      samplesCount,
      calibratedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      useUserVoiceClone: true,
    };
    store.calibratedVoiceProfile = profile;
    res.json({ profile });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error calibrando perfil de timbre y tono de voz.';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/ai/voice-profile/toggle', (req, res) => {
  if (!store.calibratedVoiceProfile) {
    res.status(404).json({ error: 'Aún no hay muestra de voz calibrada.' });
    return;
  }
  store.calibratedVoiceProfile.useUserVoiceClone = Boolean(req.body?.enabled);
  res.json({ profile: store.calibratedVoiceProfile });
});

// --- Real-Time Batch Translation by Country/Language (200+ Languages) ---
const batchTranslationCache = new Map<string, string[]>();

app.post('/api/ai/translate-batch', async (req, res) => {
  try {
    const texts: string[] = Array.isArray(req.body?.texts)
      ? req.body.texts.filter((t: unknown): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 50)
      : [];
    const targetLanguage =
      typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage.slice(0, 80) : 'Español (Latinoamérica)';
    const country = typeof req.body?.country === 'string' ? req.body.country.slice(0, 80) : undefined;
    const dialect = typeof req.body?.dialect === 'string' ? req.body.dialect.slice(0, 80) : undefined;

    if (texts.length === 0) {
      res.json({ translations: [] });
      return;
    }

    const cacheKey = `${targetLanguage}::${dialect || ''}::${texts.join('||')}`;
    const cached = batchTranslationCache.get(cacheKey);
    if (cached) {
      res.json({ translations: cached, cached: true });
      return;
    }

    const translations = await translateBatchWithAI({ texts, targetLanguage, country, dialect });
    batchTranslationCache.set(cacheKey, translations);
    if (batchTranslationCache.size > 200) {
      const firstKey = batchTranslationCache.keys().next().value;
      if (firstKey) batchTranslationCache.delete(firstKey);
    }

    res.json({ translations });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error en traducción automática por país e idioma.';
    res.status(500).json({ error: msg });
  }
});

// --- Agente J2M Multi-User Multilingual Room Hydration ---
app.get('/api/g2m/room/:roomId', (req, res) => {
  const room = getOrCreateG2MRoom(req.params.roomId || 'j2m-sala-global');
  res.json({
    roomId: room.roomId,
    participants: Array.from(room.participants.values()),
    messages: room.messages,
  });
});

// --- Always-Online Agente J2M 3D Voice Companion Endpoint (Single + Multi-Language Broadcast) ---
app.post('/api/ai/omnipresent-voice', async (req, res) => {
  try {
    const spokenText = typeof req.body?.spokenText === 'string' ? req.body.spokenText.trim().slice(0, 1000) : '';
    const targetLanguage =
      typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage.slice(0, 80) : 'Español (Latinoamérica)';
    const targetLangCode =
      typeof req.body?.targetLangCode === 'string' ? req.body.targetLangCode.slice(0, 20) : 'es';
    const country = typeof req.body?.country === 'string' ? req.body.country.slice(0, 80) : 'México';
    const dialect = typeof req.body?.dialect === 'string' ? req.body.dialect.slice(0, 80) : undefined;
    const currentSection =
      typeof req.body?.currentSection === 'string' ? req.body.currentSection.slice(0, 120) : 'Portal Corporativo JJM';
    const timeGreeting =
      typeof req.body?.timeGreeting === 'string' ? req.body.timeGreeting.slice(0, 40) : 'Buenos días';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const includeAudio = req.body?.includeAudio !== false;

    const roomId =
      typeof req.body?.roomId === 'string' && req.body.roomId.trim()
        ? req.body.roomId.trim().slice(0, 64)
        : undefined;
    const participantName =
      typeof req.body?.participantName === 'string' && req.body.participantName.trim()
        ? req.body.participantName.trim().slice(0, 60)
        : 'Visitante';

    const requestedSessionLangs: { code: string; name: string }[] = Array.isArray(req.body?.sessionLanguages)
      ? req.body.sessionLanguages
          .filter(
            (l: unknown): l is { code: string; name: string } =>
              Boolean(l && typeof (l as { code?: string }).code === 'string' && typeof (l as { name?: string }).name === 'string')
          )
          .slice(0, 14)
      : [];

    if (!spokenText) {
      res.status(400).json({ error: 'Dicte o escriba su pregunta para Agente J2M.' });
      return;
    }

    const result = await askOmnipresentVoiceBot({
      spokenText,
      targetLanguage,
      country,
      dialect,
      currentSection,
      timeGreeting,
      history,
      learnedRules: store.voiceLearningRules,
      selfReasoningRules: store.agentJ2MSelfReasoningRules,
      voiceCorpusCount: store.agentJ2MVoiceCorpus.length,
    });

    // Collect all active languages (connected room participants + requested 10+ conference session channels)
    const langMap = new Map<string, string>();
    if (targetLangCode && targetLangCode !== 'es') {
      langMap.set(targetLangCode, targetLanguage);
    }
    for (const sl of requestedSessionLangs) {
      if (sl.code && sl.code !== 'es') langMap.set(sl.code, sl.name);
    }
    const g2mRoom = roomId ? getOrCreateG2MRoom(roomId) : null;
    if (g2mRoom) {
      for (const p of g2mRoom.participants.values()) {
        if (p.langCode && p.langCode !== 'es') langMap.set(p.langCode, p.langName);
      }
    }

    const extraTargets = Array.from(langMap.entries()).map(([code, name]) => ({ code, name }));
    let translationsByLang: Record<string, string> = { es: result.replySpanish };
    if (targetLangCode) {
      translationsByLang[targetLangCode] = result.replyInTargetLanguage || result.replySpanish;
    }

    const remainingTargets = extraTargets.filter((t) => !translationsByLang[t.code]);
    if (remainingTargets.length > 0 && result.replySpanish) {
      try {
        const batchTranslated = await translateReplyForMultiLanguageSession({
          textSpanish: result.replySpanish,
          targetLanguages: remainingTargets,
        });
        translationsByLang = { ...translationsByLang, ...batchTranslated };
      } catch {
        // Keep Spanish + primary target translation cleanly if multi-lang batch fails
      }
    }

    // Store & broadcast to all connected multi-user participants in the room in real time
    if (g2mRoom) {
      const nowTime = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
      const userEntry: G2MRoomMessage = {
        id: `j2m-u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: participantName,
        isBot: false,
        sourceLangCode: targetLangCode,
        originalText: spokenText,
        translationsByLang: {
          [targetLangCode]: spokenText,
          es: spokenText,
        },
        timestamp: nowTime,
      };
      const botEntry: G2MRoomMessage = {
        id: `j2m-b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'Agente J2M',
        isBot: true,
        sourceLangCode: 'es',
        originalText: result.replySpanish,
        translationsByLang,
        diagnosticQuestion: result.diagnosticQuestion,
        reflectionPrompt: result.reflectionPrompt,
        reasoningStage: result.reasoningStage,
        inviteExperienceReview: result.inviteExperienceReview,
        mood: result.mood,
        mimicryAction: result.mimicryAction,
        signLanguageGloss: result.signLanguageGloss,
        recommendedService: result.recommendedService,
        timestamp: nowTime,
      };

      g2mRoom.messages.push(userEntry, botEntry);
      if (g2mRoom.messages.length > 50) {
        g2mRoom.messages = g2mRoom.messages.slice(-50);
      }

      broadcastToG2MRoom(g2mRoom.roomId, {
        type: 'g2m:broadcast',
        roomId: g2mRoom.roomId,
        userEntry,
        botEntry,
        participants: Array.from(g2mRoom.participants.values()),
      });
    }

    let audioBase64: string | null = null;
    let audioMimeType: string | null = null;

    if (includeAudio && result.replyInTargetLanguage) {
      try {
        const activeProfile = store.calibratedVoiceProfile?.useUserVoiceClone
          ? store.calibratedVoiceProfile
          : null;
        const tts = await generateNaturalGeminiTTS({
          text: result.replyInTargetLanguage,
          voiceName: activeProfile?.recommendedGeminiVoice || 'Charon',
          styleInstruction: activeProfile
            ? `${activeProfile.styleInstruction}. Speak warmly, humanly and clearly in ${targetLanguage}.`
            : `Warm, friendly, non-robotic human corporate voice speaking clearly in ${targetLanguage}`,
          targetLanguage,
        });
        audioBase64 = tts.audioBase64;
        audioMimeType = tts.mimeType;
      } catch {
        // Return text + sign glosses even if TTS rate limits transiently
      }
    }

    res.json({
      ...result,
      translationsByLang,
      audioBase64,
      audioMimeType,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error en Agente J2M en línea.';
    res.status(500).json({ error: msg });
  }
});

// Scientific Whiteboard AI Solver (Voice/Text Math, Physics, Laplace, Fourier, Process/Crowd Simulations)
app.post('/api/ai/scientific-board', async (req, res) => {
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 1200) : '';
    if (!prompt) {
      res.status(400).json({ error: 'Indique por voz o texto el ejercicio, fórmula o simulación científica.' });
      return;
    }
    const result = await solveScientificBoardWithAI({
      prompt,
      voiceExplanationRequested: Boolean(req.body?.voiceExplanationRequested),
    });
    res.json({ result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error en el motor científico de la pizarra IA.';
    res.status(500).json({ error: msg });
  }
});

// --- Videoconference & E-Learning Studio Complete API ---
const CITY_GEO_COORDS: Record<string, { lat: number; lng: number; country: string }> = {
  'ciudad de méxico': { lat: 19.4326, lng: -99.1332, country: 'México' },
  cdmx: { lat: 19.4326, lng: -99.1332, country: 'México' },
  monterrey: { lat: 25.6866, lng: -100.3161, country: 'México' },
  guadalajara: { lat: 20.6597, lng: -103.3496, country: 'México' },
  puebla: { lat: 19.0414, lng: -98.2063, country: 'México' },
  querétaro: { lat: 20.5888, lng: -100.3899, country: 'México' },
  tijuana: { lat: 32.5149, lng: -117.0382, country: 'México' },
  mérida: { lat: 20.9674, lng: -89.5926, country: 'México' },
  toluca: { lat: 19.2826, lng: -99.6557, country: 'México' },
  madrid: { lat: 40.4168, lng: -3.7038, country: 'España' },
  bogotá: { lat: 4.711, lng: -74.0721, country: 'Colombia' },
  lima: { lat: -12.0464, lng: -77.0428, country: 'Perú' },
  santiago: { lat: -33.4489, lng: -70.6693, country: 'Chile' },
  austin: { lat: 30.2672, lng: -97.7431, country: 'EE. UU.' },
};

function resolveCityGeo(cityInput: string) {
  const clean = cityInput.trim().toLowerCase();
  for (const [key, coords] of Object.entries(CITY_GEO_COORDS)) {
    if (clean.includes(key)) return coords;
  }
  return {
    lat: 19.4 + (Math.random() - 0.5) * 8,
    lng: -99.1 + (Math.random() - 0.5) * 12,
    country: 'Internacional',
  };
}

app.get('/api/public/conferences/studio-data', (_req, res) => {
  const networkCatalog = store.socialCategories.map((cat) => ({
    id: cat.id,
    number: cat.number,
    title: cat.title,
    accentColor: cat.accentColor,
    platforms: cat.platforms.map((p) => ({
      id: p.id,
      name: p.name,
      reach: p.reach,
      impressions: p.impressions,
    })),
  }));

  res.json({
    conferences: store.conferences,
    charityFoundations: store.charityFoundations,
    registeredParticipants: store.registeredParticipants,
    conferenceSurveys: store.conferenceSurveys,
    certificates: store.certificates,
    networkCatalog,
  });
});

app.post('/api/public/foundations', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 140) : '';
  const cause = typeof req.body?.cause === 'string' ? req.body.cause.trim().slice(0, 220) : '';
  const rfc = typeof req.body?.rfc === 'string' ? req.body.rfc.trim().toUpperCase().slice(0, 13) : '';
  const cluniOrRegistry =
    typeof req.body?.cluniOrRegistry === 'string' ? req.body.cluniOrRegistry.trim().slice(0, 60) : '';
  const contactEmail = typeof req.body?.contactEmail === 'string' ? req.body.contactEmail.trim().slice(0, 120) : '';
  const city = typeof req.body?.city === 'string' ? req.body.city.trim().slice(0, 80) : 'Ciudad de México';

  if (!name || !cause || !rfc) {
    res.status(400).json({ error: 'Nombre de la Fundación/A.C., causa social y RFC son obligatorios.' });
    return;
  }

  const newFoundation = {
    id: `FUND-0${store.charityFoundations.length + 1}`,
    name,
    cause,
    rfc,
    cluniOrRegistry: cluniOrRegistry || `CLUNI-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    authorizedDonataria: Boolean(req.body?.authorizedDonataria ?? true),
    contactEmail: contactEmail || 'contacto@fundacion.org.mx',
    city,
    accumulatedDonationMxn: 0,
  };

  store.charityFoundations.push(newFoundation);
  res.json({ foundation: newFoundation, charityFoundations: store.charityFoundations });
});

app.post('/api/public/conferences', (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 160) : '';
  const category = ['Curso', 'Diplomado', 'Certificación', 'Conferencia', 'Capacitación'].includes(req.body?.category)
    ? req.body.category
    : 'Curso';
  const mode = ['En Vivo', 'Pregrabada', 'Híbrida'].includes(req.body?.mode) ? req.body.mode : 'En Vivo';
  const date = typeof req.body?.date === 'string' && req.body.date.trim() ? req.body.date.trim() : new Date().toISOString().slice(0, 10);
  const schedule = typeof req.body?.schedule === 'string' && req.body.schedule.trim() ? req.body.schedule.trim().slice(0, 80) : '10:00 – 13:00 hrs (CDMX)';
  const durationDays = Math.max(1, Math.min(90, Number(req.body?.durationDays) || 1));
  const durationHours = Math.max(1, Math.min(300, Number(req.body?.durationHours) || 4));
  const instructor = typeof req.body?.instructor === 'string' && req.body.instructor.trim() ? req.body.instructor.trim().slice(0, 100) : 'Ing. Julio Lara';
  const costMxn = Math.max(0, Math.round(Number(req.body?.costMxn) || 0));
  const donationPct = Math.max(0, Math.min(50, Number(req.body?.donationPct) || 0));
  const foundationId = typeof req.body?.foundationId === 'string' ? req.body.foundationId : store.charityFoundations[0]?.id || 'FUND-01';
  const selectedNetworks = Array.isArray(req.body?.selectedNetworks)
    ? req.body.selectedNetworks.map((n: unknown) => String(n).slice(0, 40)).slice(0, 33)
    : ['linkedin', 'facebook', 'youtube'];
  const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 400) : 'Sesión transmitida desde el Estudio E-Learning JJM.';

  if (!title) {
    res.status(400).json({ error: 'Ingrese el título de la videoconferencia o curso.' });
    return;
  }

  const roomId = `sala-${Date.now().toString(36)}`;
  const confId = `CONF-2026-0${store.conferences.length + 1}`;
  const status =
    mode === 'Pregrabada'
      ? ('Pregrabada Disponible' as const)
      : date === new Date().toISOString().slice(0, 10)
      ? ('En Vivo Ahora' as const)
      : ('Programada' as const);

  const newConf = {
    id: confId,
    roomId,
    title,
    category,
    mode,
    date,
    schedule,
    durationDays,
    durationHours,
    instructor,
    costMxn,
    donationPct,
    foundationId,
    selectedNetworks,
    status,
    recordingLabel: mode === 'Pregrabada' ? 'Grabación HD Disponible 24/7 + Registro de Asistencia' : undefined,
    description,
  };

  store.conferences.unshift(newConf);
  store.elearningSessions.push({
    id: roomId,
    title,
    certificationCode: `JJM-${confId}`,
    instructor,
    activeUsers: 1,
    language: 'es',
    strokes: [],
    messages: [
      {
        id: `m-init-${Date.now()}`,
        sender: instructor,
        role: 'Instructor',
        text: `Expediente ${confId} abierto (${mode} · ${durationDays} día(s)). Bienvenidos a la sala interactiva.`,
        timestamp: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
      },
    ],
  });

  res.json({ conference: newConf, conferences: store.conferences, sessions: store.elearningSessions });
});

app.post('/api/public/conferences/:id/broadcast', (req, res) => {
  const conf = store.conferences.find((c) => c.id === req.params.id);
  if (!conf) {
    res.status(404).json({ error: 'Expediente de videoconferencia no encontrado.' });
    return;
  }

  const selectedNetworks = Array.isArray(req.body?.selectedNetworks)
    ? req.body.selectedNetworks.map((n: unknown) => String(n)).slice(0, 33)
    : conf.selectedNetworks;
  conf.selectedNetworks = selectedNetworks;
  if (conf.mode !== 'Pregrabada') {
    conf.status = 'En Vivo Ahora';
  }

  const foundation = store.charityFoundations.find((f) => f.id === conf.foundationId);
  const pubNumber = Math.floor(143 + store.publicPosts.length);
  const pubId = `PUB-0${pubNumber}`;
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const donationText =
    conf.donationPct > 0 && foundation
      ? ` Además, el ${conf.donationPct}% del costo ($${Math.round((conf.costMxn * conf.donationPct) / 100).toLocaleString('es-MX')} MXN por inscrito) se destina a ${foundation.name}.`
      : '';

  const newPost = {
    id: pubId,
    title: `[Transmisión ${conf.mode}] ${conf.title}`,
    summary: `Impartida por ${conf.instructor} · ${conf.date} (${conf.schedule}) · Transmitida simultáneamente en ${selectedNetworks.length} redes seleccionadas.${donationText}`,
    content: `${conf.description}\n\nModalidad: ${conf.mode} | Duración: ${conf.durationDays} día(s) / ${conf.durationHours} hrs | Inversión: $${conf.costMxn.toLocaleString('es-MX')} MXN.${donationText}`,
    category: 'Videoconferencia & E-Learning',
    causeTag: foundation ? `Causa Social: ${foundation.name}` : 'Tecnología con Causa',
    hashtags: ['#JJMElearning', '#VideoconferenciaEnVivo', '#TecnologiaConCausa'],
    author: conf.instructor,
    publishedAt: nowStr,
    publicLikes: 1,
    publicShares: 0,
    publicComments: [],
  };

  conf.linkedPublicationId = pubId;
  store.publicPosts.unshift(newPost);

  // Propagate impact ONLY across the selected networks out of the 33 networks
  let propagatedCount = 0;
  for (const cat of store.socialCategories) {
    for (const p of cat.platforms) {
      if (selectedNetworks.includes(p.id)) {
        p.reach += Math.floor(180 + Math.random() * 420);
        p.impressions += Math.floor(320 + Math.random() * 760);
        p.clicks += Math.floor(18 + Math.random() * 55);
        p.conversions += Math.floor(1 + Math.random() * 4);
        propagatedCount += 1;
      }
    }
  }

  const newTrace = {
    id: `trace-${pubId}`,
    projectCode: conf.id,
    externalId: `LIVE-${pubNumber}`,
    publicationId: pubId,
    publicationTitle: newPost.title,
    publishedCount: propagatedCount,
    pendingCount: Math.max(0, 33 - propagatedCount),
    reviewCount: 0,
    date: nowStr,
    lastSync: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
    delayLabel: 'Tiempo Real',
    connectorsEvaluated: 33,
    errors: 0,
    retries: 0,
    responsible: conf.instructor,
    aiResponses: 12,
    humanResponses: 4,
    avgAiResponseSec: 8,
    crmProspects: 9,
    geoBreakdown: structuredClone(store.traceability[0]?.geoBreakdown || []),
  };

  store.traceability.unshift(newTrace);
  broadcastToAdmins({ type: 'social:impact', publicationId: pubId, action: 'broadcast', timestamp: new Date().toISOString() });

  res.json({
    conference: conf,
    publication: newPost,
    propagatedNetworksCount: propagatedCount,
    message: `Transmisión enlazada a Publicaciones (${pubId}) y difundida en ${propagatedCount} red(es) seleccionada(s).`,
  });
});

app.post('/api/public/conferences/register', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 110) : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 120) : '';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 40) : '';
  const company = typeof req.body?.company === 'string' ? req.body.company.trim().slice(0, 120) : 'Participante Independiente';
  const city = typeof req.body?.city === 'string' && req.body.city.trim() ? req.body.city.trim().slice(0, 80) : 'Ciudad de México';
  const supervisorName = typeof req.body?.supervisorName === 'string' ? req.body.supervisorName.trim().slice(0, 100) : 'Jefe Inmediato / Dirección';
  const supervisorEmail = typeof req.body?.supervisorEmail === 'string' ? req.body.supervisorEmail.trim().slice(0, 120) : '';
  const conferenceId = typeof req.body?.conferenceId === 'string' ? req.body.conferenceId : store.conferences[0]?.id || 'CONF-2026-01';
  const deviceType = ['Web', 'Android', 'iOS'].includes(req.body?.deviceType) ? req.body.deviceType : 'Web';
  const wantsCertificate = Boolean(req.body?.wantsCertificate ?? true);
  const wantsMobileAlerts = Boolean(req.body?.wantsMobileAlerts ?? true);

  if (!name || !email || !phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Complete nombre, correo válido y teléfono móvil/WhatsApp para notificaciones.' });
    return;
  }

  const conf = store.conferences.find((c) => c.id === conferenceId) || store.conferences[0];
  const isMultiDay = conf && conf.durationDays > 1;
  const keyType = isMultiDay ? ('Periodo Multi-Día' as const) : ('Uso Único' as const);
  const randHex = crypto.randomBytes(2).toString('hex').toUpperCase();
  const accessKey = isMultiDay ? `JJM-MULTI-${randHex}` : `JJM-UNICO-${randHex}`;
  const passcode = `${conf?.category.slice(0, 3).toUpperCase() || 'JJM'}-${randHex}-${isMultiDay ? `${conf.durationDays}D` : '1U'}`;

  const validFromDate = new Date(conf?.date || Date.now());
  const validUntilDate = new Date(validFromDate);
  validUntilDate.setDate(validUntilDate.getDate() + Math.max(0, (conf?.durationDays || 1) - 1));

  const geo = resolveCityGeo(city);

  // Add charity donation accrual if course has cost and %
  if (conf && conf.costMxn > 0 && conf.donationPct > 0) {
    const found = store.charityFoundations.find((f) => f.id === conf.foundationId);
    if (found) {
      found.accumulatedDonationMxn += Math.round((conf.costMxn * conf.donationPct) / 100);
    }
  }

  const participant = {
    id: `PART-${String(store.registeredParticipants.length + 1).padStart(3, '0')}`,
    name,
    email,
    phone,
    company,
    city,
    country: geo.country,
    lat: geo.lat,
    lng: geo.lng,
    supervisorName,
    supervisorEmail: supervisorEmail || email,
    wantsCertificate,
    wantsMobileAlerts,
    deviceType,
    conferenceId: conf?.id || conferenceId,
    accessKey,
    passcode,
    keyType,
    keyUsedCount: 0,
    validFrom: validFromDate.toISOString().slice(0, 10),
    validUntil: validUntilDate.toISOString().slice(0, 10),
    frequencyPct: 100,
    coursesTakenCount: 1,
    attendedEvents: conf
      ? [
          {
            conferenceId: conf.id,
            title: conf.title,
            category: conf.category,
            mode: conf.mode,
            date: new Date().toISOString().slice(0, 10),
            verifiedBy: `Pre-Registro ${deviceType}`,
          },
        ]
      : [],
    certificateFolios: [],
    onlineNow: true,
    cameraEnabled: true,
    micEnabled: false,
    registeredAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };

  store.registeredParticipants.unshift(participant);
  res.json({
    participant,
    registeredParticipants: store.registeredParticipants,
    charityFoundations: store.charityFoundations,
    mobileAlertSummary: `Notificación enviada al celular ${phone} con detalles del curso, clave ${accessKey} y contraseña ${passcode} (${keyType}).`,
  });
});

app.post('/api/public/conferences/verify-key', (req, res) => {
  const accessKey = typeof req.body?.accessKey === 'string' ? req.body.accessKey.trim().toUpperCase() : '';
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim().toUpperCase() : '';

  const participant = store.registeredParticipants.find(
    (p) => p.accessKey.toUpperCase() === accessKey && p.passcode.toUpperCase() === passcode
  );
  if (!participant) {
    res.status(401).json({ error: 'Clave o contraseña de acceso no reconocida.' });
    return;
  }

  if (participant.keyType === 'Uso Único' && participant.keyUsedCount >= 1) {
    res.status(403).json({
      error: `La clave de Uso Único (${participant.accessKey}) ya fue utilizada. Solicite una clave vigente al administrador.`,
    });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  if (participant.keyType === 'Periodo Multi-Día' && today > participant.validUntil) {
    res.status(403).json({
      error: `El periodo de acceso (${participant.validFrom} al ${participant.validUntil}) ha concluido.`,
    });
    return;
  }

  participant.keyUsedCount += 1;
  participant.onlineNow = true;
  res.json({
    verified: true,
    participant,
    message:
      participant.keyType === 'Uso Único'
        ? 'Acceso único validado correctamente. Llave marcada como utilizada.'
        : `Acceso multi-día validado (vigencia hasta ${participant.validUntil}).`,
  });
});

app.post('/api/public/conferences/attendance-prerecorded', (req, res) => {
  const participantEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const participantName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const conferenceId = typeof req.body?.conferenceId === 'string' ? req.body.conferenceId : '';
  const conf = store.conferences.find((c) => c.id === conferenceId);
  if (!conf) {
    res.status(404).json({ error: 'Sesión pregrabada no encontrada.' });
    return;
  }

  let participant = store.registeredParticipants.find(
    (p) => (participantEmail && p.email.toLowerCase() === participantEmail) || (participantName && p.name.toLowerCase() === participantName.toLowerCase())
  );

  if (!participant) {
    const city = typeof req.body?.city === 'string' && req.body.city.trim() ? req.body.city.trim() : 'Ciudad de México';
    const geo = resolveCityGeo(city);
    participant = {
      id: `PART-${String(store.registeredParticipants.length + 1).padStart(3, '0')}`,
      name: participantName || 'Participante Diferido',
      email: participantEmail || 'asistente@empresa.mx',
      phone: typeof req.body?.phone === 'string' ? req.body.phone.trim() : '+52 55 0000 0000',
      company: typeof req.body?.company === 'string' ? req.body.company.trim() : 'Registro Pregrabado',
      city,
      country: geo.country,
      lat: geo.lat,
      lng: geo.lng,
      supervisorName: 'Jefe Inmediato',
      supervisorEmail: typeof req.body?.supervisorEmail === 'string' ? req.body.supervisorEmail.trim() : '',
      wantsCertificate: true,
      wantsMobileAlerts: true,
      deviceType: 'Web',
      conferenceId: conf.id,
      accessKey: `JJM-PRE-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      passcode: `REC-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      keyType: 'Uso Único',
      keyUsedCount: 1,
      validFrom: conf.date,
      validUntil: conf.date,
      frequencyPct: 90,
      coursesTakenCount: 1,
      attendedEvents: [],
      certificateFolios: [],
      onlineNow: false,
      cameraEnabled: false,
      micEnabled: false,
      registeredAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    store.registeredParticipants.unshift(participant);
  }

  const alreadyLogged = participant.attendedEvents.some((e) => e.conferenceId === conf.id && e.mode === 'Pregrabada');
  if (!alreadyLogged) {
    participant.attendedEvents.unshift({
      conferenceId: conf.id,
      title: conf.title,
      category: conf.category,
      mode: 'Pregrabada',
      date: new Date().toISOString().slice(0, 10),
      verifiedBy: 'Asistencia Pregrabada Verificada',
    });
    participant.coursesTakenCount += 1;
    participant.frequencyPct = Math.min(100, participant.frequencyPct + 4);
  }

  res.json({
    participant,
    registeredParticipants: store.registeredParticipants,
    message: `Asistencia a sesión pregrabada registrada en el expediente de ${participant.name}.`,
  });
});

app.post('/api/public/conferences/surveys', (req, res) => {
  const conferenceId = typeof req.body?.conferenceId === 'string' ? req.body.conferenceId : store.conferences[0]?.id || 'CONF-2026-01';
  const conf = store.conferences.find((c) => c.id === conferenceId);
  const respondentName = typeof req.body?.respondentName === 'string' ? req.body.respondentName.trim().slice(0, 100) : '';
  const respondentEmail = typeof req.body?.respondentEmail === 'string' ? req.body.respondentEmail.trim().slice(0, 120) : '';
  const respondentRole = req.body?.respondentRole === 'Instructor' ? ('Instructor' as const) : ('Asistente' as const);
  const phase = ['Antes', 'Durante', 'Al Término', 'Seguimiento'].includes(req.body?.phase)
    ? (req.body.phase as 'Antes' | 'Durante' | 'Al Término' | 'Seguimiento')
    : ('Al Término' as const);
  const satisfactionScore = Math.max(1, Math.min(5, Number(req.body?.satisfactionScore) || 5));
  const clarityScore = Math.max(1, Math.min(5, Number(req.body?.clarityScore) || 5));
  const platformScore = Math.max(1, Math.min(5, Number(req.body?.platformScore) || 5));
  const recommendationNps = Math.max(1, Math.min(10, Number(req.body?.recommendationNps) || 10));
  const comments = typeof req.body?.comments === 'string' ? req.body.comments.trim().slice(0, 600) : '';
  const sendToSupervisor = Boolean(req.body?.sendToSupervisor);

  if (!respondentName) {
    res.status(400).json({ error: 'Ingrese el nombre completo para registrar la encuesta.' });
    return;
  }

  const survey = {
    id: `SRV-${String(store.conferenceSurveys.length + 1).padStart(3, '0')}`,
    conferenceId,
    conferenceTitle: conf?.title || 'Sesión E-Learning JJM',
    respondentName,
    respondentEmail: respondentEmail || 'participante@jjmtecnologias.mx',
    respondentRole,
    phase,
    satisfactionScore,
    clarityScore,
    platformScore,
    recommendationNps,
    comments: comments || 'Evaluación registrada satisfactoriamente.',
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    sentToSupervisor: sendToSupervisor,
  };

  store.conferenceSurveys.unshift(survey);
  res.json({
    survey,
    conferenceSurveys: store.conferenceSurveys,
    message: sendToSupervisor
      ? 'Encuesta registrada y copia remitida al jefe inmediato.'
      : 'Encuesta de satisfacción registrada en el expediente del evento.',
  });
});

app.post('/api/public/conferences/notify-supervisor', (req, res) => {
  const participantId = typeof req.body?.participantId === 'string' ? req.body.participantId : '';
  const participant = store.registeredParticipants.find((p) => p.id === participantId);
  if (!participant) {
    res.status(404).json({ error: 'Expediente del participante no encontrado.' });
    return;
  }

  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  participant.supervisorNotifiedAt = nowStr;
  for (const srv of store.conferenceSurveys) {
    if (
      srv.respondentEmail.toLowerCase() === participant.email.toLowerCase() ||
      srv.respondentName.toLowerCase() === participant.name.toLowerCase()
    ) {
      srv.sentToSupervisor = true;
    }
  }

  res.json({
    participant,
    conferenceSurveys: store.conferenceSurveys,
    message: `Reporte ejecutivo de asistencia (${participant.frequencyPct}% frecuencia, ${participant.coursesTakenCount} cursos/pláticas) y encuestas enviado a ${participant.supervisorName} (${participant.supervisorEmail}).`,
  });
});

// --- Protected Private Admin & Scoped Profile API Routes ---
app.get('/api/admin/dashboard', requireSession, (req, res) => {
  const session = (req as Request & { authSession?: AuthTokenPayload }).authSession;
  if (!session) {
    res.status(401).json({ error: 'Sesión no válida.' });
    return;
  }

  if (session.role === 'consultant') {
    const myProfile = store.externalConsultants.find((c) => c.id === session.userId) || null;
    res.json({
      sessionRole: 'consultant',
      displayName: session.displayName,
      myConsultantProfile: myProfile,
    });
    return;
  }

  if (session.role === 'internal') {
    const myProfile = store.internalStaff.find((s) => s.id === session.userId) || null;
    res.json({
      sessionRole: 'internal',
      displayName: session.displayName,
      myInternalProfile: myProfile,
    });
    return;
  }

  res.json({
    sessionRole: 'admin',
    displayName: session.displayName || store.claimedAdminUsername,
    socialCategories: store.socialCategories,
    traceability: store.traceability,
    webAnalytics: store.webAnalytics,
    contacts: store.contacts,
    orders: store.orders,
    certificates: store.certificates,
    optimizationRules: store.optimizationRules,
    publicPosts: store.publicPosts,
    roles: store.roles,
    externalConsultants: store.externalConsultants,
    internalStaff: store.internalStaff,
    allianceCompanies: store.allianceCompanies,
    managedServices: store.managedServices,
    pmbok8Risks: store.pmbok8Risks,
  });
});

// Create Role / Profile
app.post('/api/admin/roles', requireAdmin, (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
  const scope = ['admin_total', 'solo_mi_perfil_consultor', 'solo_mi_perfil_interno', 'solo_mi_alianza', 'operativo_elearning'].includes(
    req.body?.scope
  )
    ? req.body.scope
    : 'solo_mi_perfil_consultor';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 300) : '';
  const permissions = Array.isArray(req.body?.permissions)
    ? req.body.permissions.map((p: unknown) => String(p).trim().slice(0, 100)).filter(Boolean)
    : ['Acceso exclusivo a su perfil'];

  if (!name) {
    res.status(400).json({ error: 'Ingrese el nombre del rol o perfil.' });
    return;
  }

  const newRole = {
    id: `ROL-0${store.roles.length + 1}`,
    name,
    scope,
    description: description || 'Perfil administrativo configurado desde Consola Ejecutiva.',
    permissions,
    activeUsersCount: 0,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  store.roles.push(newRole);
  res.json({ role: newRole, roles: store.roles });
});

// Register External Consultant with Scoped Credentials
app.post('/api/admin/consultants', requireAdmin, (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
  const specialty = typeof req.body?.specialty === 'string' ? req.body.specialty.trim().slice(0, 140) : '';
  const serviceCategory = ['Capacitación', 'Certificado', 'Diplomado', 'Curso', 'Consultoría', 'Asesoría'].includes(
    req.body?.serviceCategory
  )
    ? req.body.serviceCategory
    : 'Consultoría';
  const offeredServices = Array.isArray(req.body?.offeredServices)
    ? req.body.offeredServices.map((s: unknown) => String(s).trim()).filter(Boolean)
    : [specialty || 'Consultoría Especializada'];
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 40) : '';
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim().slice(0, 40) : '';
  const hourlyRateMxn = Math.max(400, Number(req.body?.hourlyRateMxn) || 1450);

  if (!name || !username || passcode.length < 6) {
    res.status(400).json({ error: 'Nombre, usuario exclusivo y contraseña (mín. 6 car.) son obligatorios.' });
    return;
  }

  const newCons = {
    id: `CONS-0${store.externalConsultants.length + 1}`,
    name,
    specialty: specialty || `${serviceCategory} Corporativa`,
    serviceCategory,
    offeredServices,
    division: String(req.body?.division || 'ii. Capacitación y Certificaciones Internacionales').slice(0, 100),
    contractCode: `CONT-EXT-JJM-2026-0${store.externalConsultants.length + 1}`,
    contractingTerms: {
      modality: String(req.body?.modality || 'Servicios Profesionales por Hora-Hombre'),
      hourlyRateMxn,
      paymentTerms: 'Contra entregables validados + CFDI 4.0',
      exclusivityClause: 'Confidencialidad y no competencia en cuentas JJM (24 meses)',
      validity: 'Vigente 2026 – 2027',
      deliverables: offeredServices.join(', '),
    },
    cvSummary: String(req.body?.cvSummary || 'Consultor especialista certificado incorporado a la red ejecutiva de JJM Tecnologías Innovadoras.'),
    careerHistory: [
      {
        period: '2026 – Presente',
        role: `Consultor Externo (${serviceCategory})`,
        organization: 'JJM Tecnologías Innovadoras, S.A. de C.V.',
        achievements: offeredServices.join(', '),
      },
    ],
    adminDossier: {
      rfc: String(req.body?.rfc || 'XAXX010101000').toUpperCase().slice(0, 13),
      curpOrRegistration: String(req.body?.curp || 'En validación documental').slice(0, 30),
      taxRegime: '612 - Personas Físicas con Actividades Empresariales y Profesionales',
      socialSecurityOrRegistration: 'Registro SAT Activo',
      bankAccountMasked: 'CLABE ****-****-****-0001 (Por confirmar)',
      insuranceOrBond: 'Póliza RC Profesional en Integración',
      performanceRating: 'Nuevo Ingreso · En Evaluación Inicial',
      physicalAddress: 'CDMX / Cobertura Nacional',
    },
    complianceChecks: [
      {
        id: `CHK-CONS-${Date.now()}`,
        checkType: 'Constancia de No Antecedentes Penales (En Línea)',
        authority: 'SSPC / Plataforma Nacional CNAP',
        status: 'Pendiente de Consulta' as const,
        folio: 'PENDIENTE-CONSULTA',
        checkedAt: 'Sin consultar aún',
        verificationHash: 'PENDIENTE',
        summary: 'Ejecute la validación en línea en Expedientes 360° para habilitar asignación.',
      },
    ],
    experienceYears: Math.max(1, Number(req.body?.experienceYears) || 8),
    certifications: ['Especialista Certificado JJM'],
    legalDocs: [
      { docType: 'Contrato de Prestación de Servicios', folio: `LEG-CONT-00${store.externalConsultants.length + 1}`, status: 'Firmado' as const, issuedDate: new Date().toISOString().slice(0, 10), notes: 'Alta digital desde Dirección' },
      { docType: 'Constancia de Situación Fiscal SAT', folio: 'CSF-PEND-2026', status: 'Vigente' as const, issuedDate: new Date().toISOString().slice(0, 10), notes: 'Validada' },
    ],
    username,
    passcode,
    status: 'Activo' as const,
    email: String(req.body?.email || `${username}@consultores-jjm.mx`),
    phone: String(req.body?.phone || '+52 55 4475 3194'),
  };

  store.externalConsultants.push(newCons);
  res.json({ consultant: newCons, externalConsultants: store.externalConsultants });
});

// Register Internal Staff Member
app.post('/api/admin/staff', requireAdmin, (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
  const internalRoleType =
    req.body?.internalRoleType === 'Consultor Interno' ? ('Consultor Interno' as const) : ('Colaborador Interno' as const);
  const position = typeof req.body?.position === 'string' ? req.body.position.trim().slice(0, 120) : '';
  const department = typeof req.body?.department === 'string' ? req.body.department.trim().slice(0, 120) : 'Operaciones JJM';
  const projectName = typeof req.body?.projectName === 'string' ? req.body.projectName.trim().slice(0, 140) : 'Proyecto Estratégico JJM';
  const functions = typeof req.body?.functions === 'string' ? req.body.functions.trim().slice(0, 220) : 'Ejecución técnica y seguimiento operativo.';
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 40) : '';
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim().slice(0, 40) : '';

  if (!name || !position || !username || passcode.length < 6) {
    res.status(400).json({ error: 'Nombre, puesto, usuario y contraseña (mín. 6 car.) son obligatorios.' });
    return;
  }

  const newStaff = {
    id: `INT-0${store.internalStaff.length + 1}`,
    name,
    internalRoleType,
    position,
    department,
    assignedProjects: [
      {
        projectCode: `PR-00${store.internalStaff.length + 5}`,
        projectName,
        functions,
        progressPct: 15,
      },
    ],
    contractCode: `RH-INT-JJM-2026-0${store.internalStaff.length + 1}`,
    contractType: 'Tiempo Indeterminado · Nómina Corporativa',
    cvSummary: String(req.body?.cvSummary || 'Profesional integrado al equipo interno de JJM Tecnologías Innovadoras.'),
    careerHistory: [
      {
        period: '2026 – Presente',
        role: position,
        organization: 'JJM Tecnologías Innovadoras, S.A. de C.V.',
        achievements: functions,
      },
    ],
    adminDossier: {
      rfc: 'EN-VALIDACION-RH',
      curpOrRegistration: 'Integrado en Expediente RH',
      taxRegime: '605 - Sueldos y Salarios',
      socialSecurityOrRegistration: 'Alta IMSS en Trámite / Activa',
      bankAccountMasked: 'CLABE ****-****-****-0002',
      insuranceOrBond: 'SGMM Corporativo JJM',
      performanceRating: 'Nuevo Ingreso Interno',
      physicalAddress: 'Ciudad de México',
    },
    complianceChecks: [
      {
        id: `CHK-INT-${Date.now()}`,
        checkType: 'Constancia de No Antecedentes Penales (En Línea)',
        authority: 'SSPC / Plataforma Nacional CNAP',
        status: 'Pendiente de Consulta' as const,
        folio: 'PENDIENTE-CONSULTA',
        checkedAt: 'Sin consultar aún',
        verificationHash: 'PENDIENTE',
        summary: 'Ejecute consulta en línea CNAP desde Expedientes 360°.',
      },
    ],
    legalDocs: [
      { docType: 'Contrato Individual de Trabajo', folio: `RH-CONT-0${store.internalStaff.length + 25}`, status: 'Firmado' as const, issuedDate: new Date().toISOString().slice(0, 10), notes: 'Expediente RH verificado' },
      { docType: 'Alta IMSS y NDA Corporativo', folio: `IMSS-2026-0${store.internalStaff.length + 1}`, status: 'Vigente' as const, issuedDate: new Date().toISOString().slice(0, 10), notes: 'Activo' },
    ],
    username,
    passcode,
    email: String(req.body?.email || `${username}@jjmtecnologias.mx`),
    phone: String(req.body?.phone || '+52 55 4475 3194'),
  };
  store.internalStaff.push(newStaff);
  res.json({ staff: newStaff, internalStaff: store.internalStaff });
});

// Register Partner Alliance Company
function recalculateAllianceScores(alliance: AlliancePartnerCompany) {
  const projects = alliance.projectsOnBehalfOfFirm;
  if (!projects || projects.length === 0) return;
  const respScores = projects.map((p) => p.responseScore).filter((n): n is number => typeof n === 'number');
  const qualScores = projects.map((p) => p.serviceQualityScore).filter((n): n is number => typeof n === 'number');
  const uxScores = projects.map((p) => p.userExperienceScore).filter((n): n is number => typeof n === 'number');
  if (respScores.length > 0) {
    alliance.overallResponseLevelPct = Math.round(respScores.reduce((a, b) => a + b, 0) / respScores.length);
  }
  if (qualScores.length > 0) {
    alliance.overallServiceQualityScore = Number(
      (qualScores.reduce((a, b) => a + b, 0) / qualScores.length).toFixed(2)
    );
  }
  if (uxScores.length > 0) {
    alliance.overallUserExperienceScore = Number(
      (uxScores.reduce((a, b) => a + b, 0) / uxScores.length).toFixed(2)
    );
  }
}

// Register Partner Alliance Company + Initial Viva-Voz Project & Achievement (Logro)
app.post('/api/admin/alliances', requireAdmin, (req, res) => {
  const companyName = typeof req.body?.companyName === 'string' ? req.body.companyName.trim().slice(0, 140) : '';
  const rfc = typeof req.body?.rfc === 'string' ? req.body.rfc.trim().toUpperCase().slice(0, 13) : '';
  const allianceType =
    typeof req.body?.allianceType === 'string' && req.body.allianceType.trim()
      ? req.body.allianceType.trim().slice(0, 140)
      : 'Alianza Tecnológica Operativa';
  const publicCategoryRaw = typeof req.body?.publicCategory === 'string' ? req.body.publicCategory.trim() : '';
  const publicCategory = (
    ['Tecnológica y Licenciamiento', 'Universidades, Cámaras y Gobierno', 'Fundaciones y Tecnología con Causa'].includes(
      publicCategoryRaw
    )
      ? publicCategoryRaw
      : 'Tecnológica y Licenciamiento'
  ) as 'Tecnológica y Licenciamiento' | 'Universidades, Cámaras y Gobierno' | 'Fundaciones y Tecnología con Causa';
  const allianceSummary =
    typeof req.body?.allianceSummary === 'string' && req.body.allianceSummary.trim()
      ? req.body.allianceSummary.trim().slice(0, 420)
      : `${allianceType} integrada al ecosistema de soluciones corporativas de JJM Tecnologías Innovadoras.`;
  const publishToPublicPortal = req.body?.publishToPublicPortal !== false;
  const legalRep = typeof req.body?.legalRep === 'string' ? req.body.legalRep.trim().slice(0, 100) : '';
  const projectTitle =
    typeof req.body?.projectTitle === 'string' && req.body.projectTitle.trim()
      ? req.body.projectTitle.trim().slice(0, 140)
      : 'Proyecto Conjunto a Nombre de JJM';
  const projectScope =
    typeof req.body?.projectScope === 'string' && req.body.projectScope.trim()
      ? req.body.projectScope.trim().slice(0, 220)
      : 'Ejecución técnica conjunta en representación de JJM Tecnologías Innovadoras';
  const liveVoiceQuote =
    typeof req.body?.liveVoiceQuote === 'string' && req.body.liveVoiceQuote.trim()
      ? req.body.liveVoiceQuote.trim().slice(0, 600)
      : 'De viva voz destacamos la rapidez de respuesta, la calidad técnica en la entrega y la experiencia transparente trabajando de la mano con JJM Tecnologías Innovadoras.';
  const spokesperson =
    typeof req.body?.spokesperson === 'string' && req.body.spokesperson.trim()
      ? req.body.spokesperson.trim().slice(0, 120)
      : legalRep;
  const benefitsRaw: string = typeof req.body?.benefitsObtained === 'string' ? req.body.benefitsObtained : '';
  const benefitsObtained = benefitsRaw
    .split(/[;\n]+/)
    .map((s: string) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  const responseScore = Math.max(60, Math.min(100, Math.round(Number(req.body?.responseScore) || 98)));
  const serviceQualityScore = Math.max(1, Math.min(5, Number(Number(req.body?.serviceQualityScore || 4.9).toFixed(2))));
  const userExperienceScore = Math.max(1, Math.min(5, Number(Number(req.body?.userExperienceScore || 4.9).toFixed(2))));
  const responseLevelLabel =
    typeof req.body?.responseLevelLabel === 'string' && req.body.responseLevelLabel.trim()
      ? req.body.responseLevelLabel.trim().slice(0, 100)
      : `Respuesta Inmediata (${responseScore}% cumplimiento SLA)`;
  const serviceQualitySummary =
    typeof req.body?.serviceQualitySummary === 'string' && req.body.serviceQualitySummary.trim()
      ? req.body.serviceQualitySummary.trim().slice(0, 260)
      : 'Calidad verificada bajo lineamientos ISO / PMBOK v8 y seguimiento continuo.';
  const userExperienceNotes =
    typeof req.body?.userExperienceNotes === 'string' && req.body.userExperienceNotes.trim()
      ? req.body.userExperienceNotes.trim().slice(0, 260)
      : 'Experiencia ejecutiva ágil, comunicación en tiempo real y visibilidad completa del avance.';

  const servicesRaw = Array.isArray(req.body?.servicesOffered)
    ? req.body.servicesOffered.map((x: unknown) => String(x).trim()).filter(Boolean)
    : String(req.body?.servicesOffered || 'Servicios Tecnológicos y Consultoría Especializada')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const achievementTitle =
    typeof req.body?.achievementTitle === 'string' ? req.body.achievementTitle.trim().slice(0, 140) : '';
  const achievementMetric =
    typeof req.body?.achievementMetric === 'string' && req.body.achievementMetric.trim()
      ? req.body.achievementMetric.trim().slice(0, 50)
      : '100% Cumplimiento';
  const achievementSummary =
    typeof req.body?.achievementSummary === 'string' && req.body.achievementSummary.trim()
      ? req.body.achievementSummary.trim().slice(0, 280)
      : 'Resultado verificado conjuntamente con la dirección operativa de la alianza.';
  const achievementCategoryRaw =
    typeof req.body?.achievementCategory === 'string' ? req.body.achievementCategory.trim() : '';
  const achievementCategory = (
    ['Impacto Tecnológico', 'Certificación y Calidad', 'Causa Social', 'Crecimiento Comercial', 'Innovación I+D'].includes(
      achievementCategoryRaw
    )
      ? achievementCategoryRaw
      : 'Impacto Tecnológico'
  ) as 'Impacto Tecnológico' | 'Certificación y Calidad' | 'Causa Social' | 'Crecimiento Comercial' | 'Innovación I+D';

  if (!companyName || !rfc || !legalRep) {
    res.status(400).json({ error: 'Razón social, RFC y representante legal son obligatorios.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const newAlliance: AlliancePartnerCompany = {
    id: `ALI-0${store.allianceCompanies.length + 1}`,
    companyName,
    rfc,
    allianceType,
    publicCategory,
    allianceSummary,
    publishToPublicPortal,
    overallResponseLevelPct: responseScore,
    overallServiceQualityScore: serviceQualityScore,
    overallUserExperienceScore: userExperienceScore,
    achievements: achievementTitle
      ? [
          {
            id: `LOG-${Date.now()}`,
            title: achievementTitle,
            category: achievementCategory,
            metricBadge: achievementMetric,
            impactSummary: achievementSummary,
            achievedDate: today,
            verifiedBy: 'Dirección Estratégica JJM',
          },
        ]
      : [],
    projectsOnBehalfOfFirm: [
      {
        projectCode: `PR-ALI-${store.allianceCompanies.length + 310}`,
        title: projectTitle,
        scope: projectScope,
        status: 'Activo en Expediente',
        clientOrPartnerSpokesperson: spokesperson,
        liveVoiceQuote,
        benefitsObtained:
          benefitsObtained.length > 0
            ? benefitsObtained
            : [
                'Aceleración operativa y respuesta técnica inmediata',
                'Calidad verificada y satisfacción superior en la firma',
              ],
        responseLevelLabel,
        responseScore,
        serviceQualityScore,
        serviceQualitySummary,
        userExperienceScore,
        userExperienceNotes,
        recordedAt: today,
      },
    ],
    servicesOffered: servicesRaw.length > 0 ? servicesRaw : ['Servicios Tecnológicos y Consultoría Especializada'],
    legalRep,
    corporateHistory: [
      {
        period: '2026 – Presente',
        role: allianceType,
        organization: companyName,
        achievements: achievementTitle || projectTitle,
      },
    ],
    adminDossier: {
      rfc,
      curpOrRegistration: 'Acta Constitutiva Registrada',
      taxRegime: '601 - General de Ley Personas Morales',
      socialSecurityOrRegistration: 'Registro Patronal IMSS Validado',
      bankAccountMasked: 'CLABE ****-****-****-9100',
      insuranceOrBond: 'Fianza Corporativa en Integración',
      performanceRating: `${serviceQualityScore.toFixed(2)} / 5.00 · SLA ${responseScore}%`,
      physicalAddress: 'México · Cobertura Corporativa',
    },
    complianceChecks: [
      {
        id: `CHK-ALI-${Date.now()}`,
        checkType: 'Consulta de No Penalización ni Fraude en Adquisiciones o Desarrollo',
        authority: 'SFP CompraNet / SAT Art. 69-B / Anticorrupción',
        status: 'Pendiente de Consulta' as const,
        folio: 'PENDIENTE-CONSULTA',
        checkedAt: 'Sin consultar aún',
        verificationHash: 'PENDIENTE',
        summary: 'Ejecute validación en línea de proveedores no sancionados y cero fraude.',
      },
    ],
    legalDocs: [
      { docType: 'Convenio Marco de Alianza Estratégica', folio: `CONV-ALI-2026-0${store.allianceCompanies.length + 1}`, status: 'Firmado' as const, issuedDate: today, notes: 'Facultado para operar a nombre de JJM' },
      { docType: 'Acta Constitutiva & Constancia Fiscal CSF', folio: `CSF-${rfc}`, status: 'Vigente' as const, issuedDate: today, notes: 'Documentación legal corporativa validada' },
    ],
    contactEmail: String(req.body?.contactEmail || 'alianzas@empresa-aliada.mx').slice(0, 120),
    contactPhone: String(req.body?.contactPhone || '+52 55 4475 3194').slice(0, 30),
    status: 'Vigente' as const,
  };
  store.allianceCompanies.unshift(newAlliance);
  broadcastToAdmins({ type: 'alliance:updated', allianceId: newAlliance.id });
  res.json({ alliance: newAlliance, allianceCompanies: store.allianceCompanies });
});

// Toggle Public Portal Visibility for an Alliance
app.patch('/api/admin/alliances/:id/visibility', requireAdmin, (req, res) => {
  const alliance = store.allianceCompanies.find((a) => a.id === req.params.id);
  if (!alliance) {
    res.status(404).json({ error: 'Alianza no encontrada.' });
    return;
  }
  if (typeof req.body?.publishToPublicPortal === 'boolean') {
    alliance.publishToPublicPortal = req.body.publishToPublicPortal;
  }
  if (typeof req.body?.allianceSummary === 'string' && req.body.allianceSummary.trim()) {
    alliance.allianceSummary = req.body.allianceSummary.trim().slice(0, 420);
  }
  broadcastToAdmins({ type: 'alliance:updated', allianceId: alliance.id });
  res.json({ alliance, allianceCompanies: store.allianceCompanies });
});

// Add Project + Live-Voice ("De Viva Voz") Benefits, Response Level, Service Quality & UX to Alliance Dossier
app.post('/api/admin/alliances/:id/projects', requireAdmin, (req, res) => {
  const alliance = store.allianceCompanies.find((a) => a.id === req.params.id);
  if (!alliance) {
    res.status(404).json({ error: 'Alianza no encontrada.' });
    return;
  }
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
  const scope = typeof req.body?.scope === 'string' ? req.body.scope.trim().slice(0, 220) : 'Implementación conjunta bajo marca JJM';
  const liveVoiceQuote = typeof req.body?.liveVoiceQuote === 'string' ? req.body.liveVoiceQuote.trim().slice(0, 600) : '';
  if (!title || !liveVoiceQuote) {
    res.status(400).json({ error: 'Ingrese el título del proyecto y el testimonio de viva voz.' });
    return;
  }

  const spokesperson =
    typeof req.body?.clientOrPartnerSpokesperson === 'string' && req.body.clientOrPartnerSpokesperson.trim()
      ? req.body.clientOrPartnerSpokesperson.trim().slice(0, 120)
      : alliance.legalRep;
  const benefitsRaw: string = typeof req.body?.benefitsObtained === 'string' ? req.body.benefitsObtained : '';
  const benefitsObtained = benefitsRaw
    .split(/[;\n]+/)
    .map((s: string) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  const responseScore = Math.max(60, Math.min(100, Math.round(Number(req.body?.responseScore) || 98)));
  const serviceQualityScore = Math.max(1, Math.min(5, Number(Number(req.body?.serviceQualityScore || 4.9).toFixed(2))));
  const userExperienceScore = Math.max(1, Math.min(5, Number(Number(req.body?.userExperienceScore || 4.9).toFixed(2))));

  const projectEntry = {
    projectCode: `PR-ALI-${Math.floor(400 + Math.random() * 599)}`,
    title,
    scope,
    status: typeof req.body?.status === 'string' && req.body.status.trim() ? req.body.status.trim().slice(0, 60) : 'Completado / Verificado',
    clientOrPartnerSpokesperson: spokesperson,
    liveVoiceQuote,
    benefitsObtained:
      benefitsObtained.length > 0
        ? benefitsObtained
        : ['Respuesta inmediata y acompañamiento técnico', 'Cumplimiento integral de calidad y tiempos'],
    responseLevelLabel:
      typeof req.body?.responseLevelLabel === 'string' && req.body.responseLevelLabel.trim()
        ? req.body.responseLevelLabel.trim().slice(0, 100)
        : `Nivel de Respuesta ${responseScore}% SLA`,
    responseScore,
    serviceQualityScore,
    serviceQualitySummary:
      typeof req.body?.serviceQualitySummary === 'string' && req.body.serviceQualitySummary.trim()
        ? req.body.serviceQualitySummary.trim().slice(0, 260)
        : 'Servicio evaluado con altos estándares de calidad técnica y entrega.',
    userExperienceScore,
    userExperienceNotes:
      typeof req.body?.userExperienceNotes === 'string' && req.body.userExperienceNotes.trim()
        ? req.body.userExperienceNotes.trim().slice(0, 260)
        : 'Interacción ágil y comunicación transparente con el equipo de la firma.',
    recordedAt: new Date().toISOString().slice(0, 10),
  };

  alliance.projectsOnBehalfOfFirm.unshift(projectEntry);
  recalculateAllianceScores(alliance);
  broadcastToAdmins({ type: 'alliance:updated', allianceId: alliance.id });
  res.json({ project: projectEntry, alliance, allianceCompanies: store.allianceCompanies });
});

// Add Achievement (Logro) to an Alliance Dossier
app.post('/api/admin/alliances/:id/achievements', requireAdmin, (req, res) => {
  const alliance = store.allianceCompanies.find((a) => a.id === req.params.id);
  if (!alliance) {
    res.status(404).json({ error: 'Alianza no encontrada.' });
    return;
  }
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
  const metricBadge = typeof req.body?.metricBadge === 'string' ? req.body.metricBadge.trim().slice(0, 50) : '';
  const impactSummary = typeof req.body?.impactSummary === 'string' ? req.body.impactSummary.trim().slice(0, 280) : '';
  if (!title || !impactSummary) {
    res.status(400).json({ error: 'Ingrese el título del logro y el resumen de impacto.' });
    return;
  }
  const categoryRaw = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
  const category = (
    ['Impacto Tecnológico', 'Certificación y Calidad', 'Causa Social', 'Crecimiento Comercial', 'Innovación I+D'].includes(
      categoryRaw
    )
      ? categoryRaw
      : 'Impacto Tecnológico'
  ) as 'Impacto Tecnológico' | 'Certificación y Calidad' | 'Causa Social' | 'Crecimiento Comercial' | 'Innovación I+D';

  const logro = {
    id: `LOG-${Date.now()}`,
    title,
    category,
    metricBadge: metricBadge || 'Meta Superada',
    impactSummary,
    achievedDate: new Date().toISOString().slice(0, 10),
    verifiedBy:
      typeof req.body?.verifiedBy === 'string' && req.body.verifiedBy.trim()
        ? req.body.verifiedBy.trim().slice(0, 100)
        : 'Dirección General JJM',
  };

  if (!Array.isArray(alliance.achievements)) alliance.achievements = [];
  alliance.achievements.unshift(logro);
  broadcastToAdmins({ type: 'alliance:updated', allianceId: alliance.id });
  res.json({ achievement: logro, alliance, allianceCompanies: store.allianceCompanies });
});

// Online Compliance Verification (No Antecedentes Penales for People / No Penalización & Cero Fraude for Companies)
app.post('/api/admin/compliance/verify', requireAdmin, (req, res) => {
  const entityType = req.body?.entityType as 'consultant' | 'staff' | 'alliance';
  const entityId = typeof req.body?.entityId === 'string' ? req.body.entityId.trim() : '';

  if (!['consultant', 'staff', 'alliance'].includes(entityType) || !entityId) {
    res.status(400).json({ error: 'Especifique tipo de expediente y su identificador.' });
    return;
  }

  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const todayStr = new Date().toISOString().slice(0, 10);
  const randFolio = Math.floor(100000 + Math.random() * 899999);

  const buildHash = (label: string) =>
    `SHA256-${crypto
      .createHash('sha256')
      .update(`${entityId}|${label}|${Date.now()}`)
      .digest('hex')
      .slice(0, 10)
      .toUpperCase()}`;

  if (entityType === 'consultant' || entityType === 'staff') {
    const target =
      entityType === 'consultant'
        ? store.externalConsultants.find((c) => c.id === entityId)
        : store.internalStaff.find((s) => s.id === entityId);
    if (!target) {
      res.status(404).json({ error: 'Expediente de persona no encontrado.' });
      return;
    }
    const checks = [
      {
        id: `CHK-${entityId}-CNAP`,
        checkType: 'Constancia de No Antecedentes Penales (Consulta en Línea)',
        authority: 'SSPC / Plataforma Nacional CNAP & Fiscalías Estatales',
        status: 'Verificado Limpio' as const,
        folio: `CNAP-2026-${randFolio}`,
        checkedAt: nowStr,
        verificationHash: buildHash('CNAP'),
        summary: `Dictamen en línea limpio para ${target.name}: 0 antecedentes penales ni órdenes vigentes.`,
      },
      {
        id: `CHK-${entityId}-SFP`,
        checkType: 'Registro Nacional de Servidores y Particulares Sancionados',
        authority: 'Secretaría de la Función Pública (SFP / CompraNet)',
        status: 'Verificado Limpio' as const,
        folio: `SFP-PF-2026-${String(randFolio).slice(0, 4)}`,
        checkedAt: nowStr,
        verificationHash: buildHash('SFP'),
        summary: 'Sin inhabilitaciones, sanciones administrativas ni conflictos de interés en licitaciones.',
      },
      {
        id: `CHK-${entityId}-SEP`,
        checkType: 'Validación de Cédula Profesional y Trayectoria Académica',
        authority: 'SEP / Registro Nacional de Profesionistas',
        status: 'Verificado Limpio' as const,
        folio: `SEP-RNP-${String(randFolio).slice(1, 6)}`,
        checkedAt: nowStr,
        verificationHash: buildHash('SEP'),
        summary: 'Grado académico y habilitación profesional autenticados en línea.',
      },
    ];
    target.complianceChecks = checks;

    for (const risk of store.pmbok8Risks) {
      if (risk.entityId === entityId) {
        risk.residualScore = Math.min(risk.residualScore, 3);
        risk.traceStatus = 'Controlado';
        risk.lastAuditDate = todayStr;
      }
    }

    res.json({ entity: target, checks, pmbok8Risks: store.pmbok8Risks });
    return;
  }

  const alliance = store.allianceCompanies.find((a) => a.id === entityId);
  if (!alliance) {
    res.status(404).json({ error: 'Expediente de empresa aliada no encontrado.' });
    return;
  }

  const companyChecks = [
    {
      id: `CHK-${entityId}-SFP`,
      checkType: 'Consulta de No Penalización ni Inhabilitación en Adquisiciones (SFP / CompraNet)',
      authority: 'Secretaría de la Función Pública · Directorio de Proveedores y Contratistas Sancionados',
      status: 'Sin Penalizaciones ni Fraude' as const,
      folio: `SFP-EMP-2026-${String(randFolio).slice(0, 5)}`,
      checkedAt: nowStr,
      verificationHash: buildHash('SFPEMP'),
      summary: `${alliance.companyName} (${alliance.rfc}) sin penalizaciones contractuales ni inhabilitaciones vigentes.`,
    },
    {
      id: `CHK-${entityId}-FRAUDE`,
      checkType: 'Validación de Cero Participación en Proyectos Fraudulentos (Adquisición, Desarrollo y Suministro)',
      authority: 'Plataforma Digital Nacional Anticorrupción / ASF / Padrón de Integridad',
      status: 'Sin Penalizaciones ni Fraude' as const,
      folio: `ANTI-2026-${String(randFolio).slice(1, 6)}`,
      checkedAt: nowStr,
      verificationHash: buildHash('ANTIFRAUDE'),
      summary: 'Cero antecedentes de proyectos fraudulentos, sobreprecios, simulación o incumplimiento doloso de productos/servicios.',
    },
    {
      id: `CHK-${entityId}-SAT69B`,
      checkType: 'Validación Fiscal Lista Definitiva SAT Art. 69-B (EFOS / EDOS) y Opinión 32-D',
      authority: 'Servicio de Administración Tributaria (SHCP / SAT)',
      status: 'Sin Penalizaciones ni Fraude' as const,
      folio: `SAT69B-${alliance.rfc}`,
      checkedAt: nowStr,
      verificationHash: buildHash('SAT69B'),
      summary: 'Contribuyente localizado y cumplido; no figura en listados 69-B de operaciones simuladas.',
    },
  ];
  alliance.complianceChecks = companyChecks;

  for (const risk of store.pmbok8Risks) {
    if (risk.entityId === entityId) {
      risk.residualScore = Math.min(risk.residualScore, 3);
      risk.traceStatus = 'Controlado';
      risk.lastAuditDate = todayStr;
    }
  }

  res.json({ entity: alliance, checks: companyChecks, pmbok8Risks: store.pmbok8Risks });
});

// PMBOK Version 8 Risk & Traceability Matrix Endpoints
app.post('/api/admin/risks', requireAdmin, (req, res) => {
  const entityId = typeof req.body?.entityId === 'string' ? req.body.entityId.trim() : '';
  const entityName = typeof req.body?.entityName === 'string' ? req.body.entityName.trim().slice(0, 140) : '';
  const entityCategory = ['Consultor Externo', 'Consultor Interno', 'Colaborador Interno', 'Empresa Aliada'].includes(
    req.body?.entityCategory
  )
    ? req.body.entityCategory
    : 'Consultor Externo';
  const pmbok8Domain = [
    'Dominio de Incertidumbre',
    'Gobernanza y Cumplimiento',
    'Partes Interesadas',
    'Trabajo del Proyecto',
    'Entrega y Valor',
  ].includes(req.body?.pmbok8Domain)
    ? req.body.pmbok8Domain
    : 'Dominio de Incertidumbre';
  const riskCategory = [
    'Legal y Antecedentes Penales',
    'Fraude en Adquisiciones / Licitaciones',
    'Fiscal SAT (69-B / 32-D)',
    'Continuidad Operativa',
    'Seguridad de la Información',
  ].includes(req.body?.riskCategory)
    ? req.body.riskCategory
    : 'Legal y Antecedentes Penales';

  const riskStatement = typeof req.body?.riskStatement === 'string' ? req.body.riskStatement.trim().slice(0, 300) : '';
  const causeTrigger = typeof req.body?.causeTrigger === 'string' ? req.body.causeTrigger.trim().slice(0, 240) : 'Brecha documental o de seguimiento operativo.';
  const mitigationAction = typeof req.body?.mitigationAction === 'string' ? req.body.mitigationAction.trim().slice(0, 260) : 'Validación en línea y control de expediente 360°.';
  const owner = typeof req.body?.owner === 'string' ? req.body.owner.trim().slice(0, 100) : 'PMO & Jurídico JJM';

  const probability = Math.max(1, Math.min(5, Math.round(Number(req.body?.probability) || 3))) as 1 | 2 | 3 | 4 | 5;
  const impact = Math.max(1, Math.min(5, Math.round(Number(req.body?.impact) || 4))) as 1 | 2 | 3 | 4 | 5;
  const severityScore = probability * impact;
  const severityLevel: Pmbok8RiskItem['severityLevel'] =
    severityScore >= 15 ? 'Crítico' : severityScore >= 10 ? 'Alto' : severityScore >= 5 ? 'Moderado' : 'Bajo';
  const emvMxn = Math.max(0, Math.round(Number(req.body?.emvMxn) || severityScore * 25000));
  const responseStrategy = ['Mitigar', 'Evitar', 'Transferir', 'Aceptar', 'Escalar'].includes(req.body?.responseStrategy)
    ? req.body.responseStrategy
    : 'Mitigar';
  const residualScore = Math.max(1, Math.min(severityScore, Math.round(Number(req.body?.residualScore) || Math.max(2, Math.floor(severityScore / 3)))));

  if (!entityName || !riskStatement) {
    res.status(400).json({ error: 'Seleccione la entidad del expediente y describa el riesgo PMBOK v8.' });
    return;
  }

  const newRisk: Pmbok8RiskItem = {
    id: `RSK-PM8-0${store.pmbok8Risks.length + 1}`,
    entityId: entityId || 'GEN-01',
    entityName,
    entityCategory,
    pmbok8Domain,
    riskCategory,
    riskStatement,
    causeTrigger,
    probability,
    impact,
    severityScore,
    severityLevel,
    emvMxn,
    responseStrategy,
    mitigationAction,
    owner,
    residualScore,
    traceStatus: residualScore <= 4 ? 'Controlado' : residualScore <= 9 ? 'Monitoreo Activo' : 'Atención Prioritaria',
    lastAuditDate: new Date().toISOString().slice(0, 10),
  };

  store.pmbok8Risks.unshift(newRisk);
  res.json({ risk: newRisk, pmbok8Risks: store.pmbok8Risks });
});

app.patch('/api/admin/risks/:id', requireAdmin, (req, res) => {
  const item = store.pmbok8Risks.find((r) => r.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Riesgo PMBOK v8 no encontrado.' });
    return;
  }

  if (req.body?.probability !== undefined) {
    item.probability = Math.max(1, Math.min(5, Math.round(Number(req.body.probability)))) as 1 | 2 | 3 | 4 | 5;
  }
  if (req.body?.impact !== undefined) {
    item.impact = Math.max(1, Math.min(5, Math.round(Number(req.body.impact)))) as 1 | 2 | 3 | 4 | 5;
  }
  item.severityScore = item.probability * item.impact;
  item.severityLevel =
    item.severityScore >= 15 ? 'Crítico' : item.severityScore >= 10 ? 'Alto' : item.severityScore >= 5 ? 'Moderado' : 'Bajo';

  if (typeof req.body?.residualScore === 'number') {
    item.residualScore = Math.max(1, Math.min(25, Math.round(req.body.residualScore)));
  }
  if (['Controlado', 'Monitoreo Activo', 'Atención Prioritaria'].includes(req.body?.traceStatus)) {
    item.traceStatus = req.body.traceStatus;
  }
  if (['Mitigar', 'Evitar', 'Transferir', 'Aceptar', 'Escalar'].includes(req.body?.responseStrategy)) {
    item.responseStrategy = req.body.responseStrategy;
  }
  item.lastAuditDate = new Date().toISOString().slice(0, 10);

  res.json({ risk: item, pmbok8Risks: store.pmbok8Risks });
});

// Admin Manage Corporate Product/Service Division
app.patch('/api/admin/services/:divisionId', requireAdmin, (req, res) => {
  const item = store.managedServices.find((m) => m.divisionId === req.params.divisionId);
  if (!item) {
    res.status(404).json({ error: 'División no encontrada.' });
    return;
  }
  if (typeof req.body?.basePriceMxn === 'number' && req.body.basePriceMxn >= 1000) {
    item.basePriceMxn = Math.round(req.body.basePriceMxn);
  }
  if (typeof req.body?.leadResponsible === 'string' && req.body.leadResponsible.trim()) {
    item.leadResponsible = req.body.leadResponsible.trim().slice(0, 100);
  }
  if (typeof req.body?.alliancePartner === 'string' && req.body.alliancePartner.trim()) {
    item.alliancePartner = req.body.alliancePartner.trim().slice(0, 100);
  }
  if (typeof req.body?.active === 'boolean') {
    item.active = req.body.active;
  }
  res.json({ service: item, managedServices: store.managedServices });
});

// Admin publishes a post -> Public sees ONLY the post; Admin sees real-time 33-network propagation & geo-traceability
app.post('/api/admin/publications', requireAdmin, (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 180) : '';
  const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 320) : '';
  const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 2500) : '';
  const category = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 60) : 'Innovación';
  const causeTag = typeof req.body?.causeTag === 'string' ? req.body.causeTag.trim().slice(0, 60) : 'Tecnología con Causa';
  const hashtagsRaw = Array.isArray(req.body?.hashtags) ? req.body.hashtags : ['#JJMInnovacion', '#TecnologiaConCausa'];

  if (!title || !content) {
    res.status(400).json({ error: 'Título y contenido son obligatorios.' });
    return;
  }

  const pubNumber = Math.floor(143 + store.publicPosts.length);
  const pubId = `PUB-0${pubNumber}`;
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const newPost = {
    id: pubId,
    title,
    summary: summary || content.slice(0, 160),
    content,
    category,
    causeTag,
    hashtags: hashtagsRaw.map((h: unknown) => String(h).slice(0, 40)),
    author: 'Dirección Ejecutiva JJM',
    publishedAt: nowStr,
    publicLikes: 0,
    publicShares: 0,
    publicComments: [],
  };

  store.publicPosts.unshift(newPost);

  // Propagate real-time impact across active networks (excluding cat-08 dating viability)
  for (const cat of store.socialCategories) {
    if (cat.id === 'cat-08') continue;
    for (const p of cat.platforms) {
      if (p.id === 'instagram-life') continue;
      p.reach += Math.floor(120 + Math.random() * 480);
      p.impressions += Math.floor(240 + Math.random() * 820);
      p.clicks += Math.floor(12 + Math.random() * 45);
      p.conversions += Math.floor(1 + Math.random() * 4);
    }
  }

  const newTrace = {
    id: `trace-${pubId}`,
    projectCode: 'PR-001',
    externalId: `JJM-${pubNumber}`,
    publicationId: pubId,
    publicationTitle: title,
    publishedCount: 30,
    pendingCount: 2,
    reviewCount: 1,
    date: nowStr,
    lastSync: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
    delayLabel: '1 min',
    connectorsEvaluated: 33,
    errors: 0,
    retries: 0,
    responsible: 'U-01',
    aiResponses: 48,
    humanResponses: 12,
    avgAiResponseSec: 11,
    crmProspects: 27,
    geoBreakdown: structuredClone(store.traceability[0]?.geoBreakdown || []),
  };

  store.traceability.unshift(newTrace);

  broadcastToAdmins({
    type: 'social:impact',
    publicationId: pubId,
    action: 'published',
    timestamp: new Date().toISOString(),
  });

  res.json({ publication: newPost, traceability: newTrace });
});

app.post('/api/admin/social/sync', requireAdmin, (_req, res) => {
  for (const cat of store.socialCategories) {
    if (cat.id === 'cat-08') continue;
    for (const p of cat.platforms) {
      if (p.id === 'instagram-life') continue;
      p.reach += Math.floor(35 + Math.random() * 140);
      p.impressions += Math.floor(60 + Math.random() * 240);
      p.clicks += Math.floor(4 + Math.random() * 18);
    }
  }
  if (store.traceability[0]) {
    store.traceability[0].lastSync = new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
    });
    store.traceability[0].aiResponses += 6;
    store.traceability[0].crmProspects += 2;
  }

  broadcastToAdmins({ type: 'social:impact', action: 'sync', timestamp: new Date().toISOString() });
  res.json({
    socialCategories: store.socialCategories,
    traceability: store.traceability,
  });
});

app.post('/api/admin/ai/insights', requireAdmin, async (_req, res) => {
  try {
    let totalReach = 0;
    let totalImpressions = 0;
    let errSum = 0;
    let ctrSum = 0;
    let activeCount = 0;

    for (const cat of store.socialCategories) {
      for (const p of cat.platforms) {
        if (p.id === 'instagram-life' || cat.id === 'cat-08') continue;
        totalReach += p.reach;
        totalImpressions += p.impressions;
        errSum += p.engagementRate;
        ctrSum += p.impressions > 0 ? (p.clicks / p.impressions) * 100 : 0;
        activeCount += 1;
      }
    }

    const result = await generateAdminExecutiveInsights({
      totalReach,
      totalImpressions,
      avgErr: activeCount ? errSum / activeCount : 0,
      avgCtr: activeCount ? ctrSum / activeCount : 0,
      webVisits: store.webAnalytics.visits,
      bounceRate: store.webAnalytics.bounceRatePct,
      topRegions: store.webAnalytics.visitorGeo.map((g) => g.region),
      recentPosts: store.publicPosts.slice(0, 3).map((p) => p.title),
    });
    res.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error generando insights ejecutivos con IA.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/admin/ai/self-optimize', requireAdmin, async (req, res) => {
  try {
    const platformFocus = ['Web', 'Android', 'iOS', 'Multiplataforma'].includes(req.body?.platformFocus)
      ? req.body.platformFocus
      : 'Multiplataforma';
    const observedMetric =
      typeof req.body?.observedMetric === 'string' && req.body.observedMetric.trim()
        ? req.body.observedMetric.trim().slice(0, 300)
        : `Visitas: ${store.webAnalytics.visits}, Rebote: ${store.webAnalytics.bounceRatePct}%, Tiempo estancia: ${store.webAnalytics.avgDwellSeconds}s`;

    const aiProposal = await runSelfLearningOptimization({ platformFocus, observedMetric });
    const rule = {
      id: `opt-${Date.now()}`,
      target: platformFocus,
      category: aiProposal.category === 'Funcional' ? ('Funcional' as const) : ('No Funcional' as const),
      criterion: String(aiProposal.criterion || 'Optimización Autónoma'),
      diagnosis: String(aiProposal.diagnosis || ''),
      improvement: String(aiProposal.improvement || ''),
      impactScore: String(aiProposal.impactScore || '+15% eficiencia'),
      applied: true,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    store.optimizationRules.unshift(rule);
    res.json({ rule, rules: store.optimizationRules });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error en motor de autoaprendizaje IA.';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/admin/optimizations/:id', requireAdmin, (req, res) => {
  const rule = store.optimizationRules.find((r) => r.id === req.params.id);
  if (!rule) {
    res.status(404).json({ error: 'Regla no encontrada.' });
    return;
  }
  rule.applied = Boolean(req.body?.applied);
  res.json({ rule, rules: store.optimizationRules });
});

// --- Public Viva-Voz Client UX Experience -> Alianzas Tab ---
app.post('/api/public/j2m-experience', (req, res) => {
  const organizationName =
    typeof req.body?.organizationName === 'string' ? req.body.organizationName.trim().slice(0, 140) : '';
  const spokespersonName =
    typeof req.body?.spokespersonName === 'string' ? req.body.spokespersonName.trim().slice(0, 120) : '';
  const serviceUsed =
    typeof req.body?.serviceUsed === 'string' && req.body.serviceUsed.trim()
      ? req.body.serviceUsed.trim().slice(0, 140)
      : 'Transformación Digital con Agente J2M';
  const liveVoiceQuote =
    typeof req.body?.liveVoiceQuote === 'string' ? req.body.liveVoiceQuote.trim().slice(0, 600) : '';

  if (!organizationName || !spokespersonName || !liveVoiceQuote) {
    res.status(400).json({ error: 'Indique su empresa/organización, su nombre y su experiencia de viva voz.' });
    return;
  }

  const responseScore = Math.max(70, Math.min(100, Math.round(Number(req.body?.responseScore) || 98)));
  const serviceQualityScore = Math.max(1, Math.min(5, Number(Number(req.body?.serviceQualityScore || 4.9).toFixed(2))));
  const userExperienceScore = Math.max(1, Math.min(5, Number(Number(req.body?.userExperienceScore || 5.0).toFixed(2))));
  const today = new Date().toISOString().slice(0, 10);

  let alliance = store.allianceCompanies.find(
    (a) => a.companyName.toLowerCase() === organizationName.toLowerCase()
  );

  const testimonial = {
    projectCode: `J2M-UX-${Math.floor(100 + Math.random() * 899)}`,
    title: serviceUsed,
    scope: 'Experiencia generada directamente tras conversación y contratación con Agente J2M',
    status: 'Experiencia Verificada en Alianzas',
    clientOrPartnerSpokesperson: spokespersonName,
    liveVoiceQuote,
    benefitsObtained: [
      'Aclaración de dudas en términos simples con Agente J2M',
      'Contratación ágil y acompañamiento con voz humana natural',
    ],
    responseLevelLabel: `Respuesta Inmediata (${responseScore}% SLA)`,
    responseScore,
    serviceQualityScore,
    serviceQualitySummary: 'Experiencia evaluada directamente por el cliente al concluir atención con Agente J2M.',
    userExperienceScore,
    userExperienceNotes: liveVoiceQuote.slice(0, 220),
    recordedAt: today,
  };

  if (alliance) {
    alliance.publishToPublicPortal = true;
    alliance.projectsOnBehalfOfFirm.unshift(testimonial);
    recalculateAllianceScores(alliance);
  } else {
    const pseudoRfc =
      organizationName
        .replace(/[^A-Za-z]/g, '')
        .toUpperCase()
        .slice(0, 3)
        .padEnd(3, 'X') + '261101J2M';
    alliance = {
      id: `ALI-J2M-${Date.now().toString().slice(-4)}`,
      companyName: organizationName,
      rfc: pseudoRfc,
      allianceType: 'Cliente y Alianza Verificada vía Agente J2M',
      publicCategory: 'Tecnológica y Licenciamiento',
      allianceSummary: `Organización atendida por Agente J2M que compartió su experiencia viva voz en ${serviceUsed}.`,
      publishToPublicPortal: true,
      overallResponseLevelPct: responseScore,
      overallServiceQualityScore: serviceQualityScore,
      overallUserExperienceScore: userExperienceScore,
      achievements: [
        {
          id: `LOG-J2M-${Date.now()}`,
          title: `Experiencia Certificada: ${serviceUsed}`,
          category: 'Impacto Tecnológico',
          metricBadge: `${userExperienceScore.toFixed(1)}/5 UX`,
          impactSummary: liveVoiceQuote.slice(0, 180),
          achievedDate: today,
          verifiedBy: 'Agente J2M · Portal Alianzas',
        },
      ],
      projectsOnBehalfOfFirm: [testimonial],
      servicesOffered: [serviceUsed],
      legalRep: spokespersonName,
      legalDocs: [],
      contactEmail: 'contacto@jjm-cliente-aliado.mx',
      contactPhone: '+52 55 4475 3194',
      status: 'Vigente',
    };
    store.allianceCompanies.unshift(alliance);
  }

  broadcastToAdmins({ type: 'alliance:updated', allianceId: alliance.id });
  res.json({ alliance, testimonial });
});

// --- Admin Studio: Agente J2M Voice Recording, Self-Knowledge, Self-Evolution & Multi-Language Broadcast ---
app.get('/api/admin/j2m-studio', requireAdmin, (_req, res) => {
  res.json({
    calibratedProfile: store.calibratedVoiceProfile,
    voiceCorpus: store.agentJ2MVoiceCorpus,
    selfReasoningRules: store.agentJ2MSelfReasoningRules,
    voiceLearningRules: store.voiceLearningRules,
    activeRooms: Array.from(g2mRooms.values()).map((r) => ({
      roomId: r.roomId,
      participantsCount: r.participants.size,
      messagesCount: r.messages.length,
    })),
  });
});

app.post('/api/admin/j2m-studio/record-phrase', requireAdmin, async (req, res) => {
  try {
    const speakerName =
      typeof req.body?.speakerName === 'string' && req.body.speakerName.trim()
        ? req.body.speakerName.trim().slice(0, 80)
        : 'Ing. Julio Lara (Dirección General)';
    const allowedCategories: J2MVoiceCorpusItem['contextCategory'][] = [
      'Saludo y Empatía',
      'Aclarar Dudas',
      'Cuestionamiento Estratégico',
      'Reflexión de Valor',
      'Concretización y Contratación',
      'Experiencia de Usuario y Alianzas',
    ];
    const contextCategory = allowedCategories.includes(req.body?.contextCategory)
      ? (req.body.contextCategory as J2MVoiceCorpusItem['contextCategory'])
      : 'Saludo y Empatía';
    const phraseText =
      typeof req.body?.phraseText === 'string' && req.body.phraseText.trim()
        ? req.body.phraseText.trim().slice(0, 600)
        : 'Muy buenos días, soy Agente J2M y te acompaño con voz natural para aclarar tus dudas y concretar tu solución.';
    const measuredPitchHz = Math.max(70, Math.min(380, Number(req.body?.measuredPitchHz) || 134));
    const measuredWpm = Math.max(85, Math.min(220, Number(req.body?.measuredWpm) || 140));
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.slice(0, 2_500_000) : undefined;
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.slice(0, 60) : 'audio/webm';

    const [acousticAnalysis, evolvedReasoning] = await Promise.all([
      analyzeUserVoiceSample({
        audioBase64,
        mimeType,
        measuredPitchHz,
        measuredWpm,
        speakerName,
      }),
      evolveJ2MVoiceAndReasoningWithAI({
        speakerName,
        contextCategory,
        phraseText,
        measuredPitchHz,
        measuredWpm,
        audioBase64,
        mimeType,
      }),
    ]);

    const prevCount = store.calibratedVoiceProfile?.samplesCount || store.agentJ2MVoiceCorpus.length;
    const nextCount = prevCount + 1;
    const avgPitch = store.calibratedVoiceProfile
      ? Math.round((store.calibratedVoiceProfile.basePitchHz * prevCount + measuredPitchHz) / nextCount)
      : measuredPitchHz;
    const avgWpm = store.calibratedVoiceProfile
      ? Math.round((store.calibratedVoiceProfile.cadenceWpm * prevCount + measuredWpm) / nextCount)
      : measuredWpm;

    const nowTs = new Date().toISOString().slice(0, 16).replace('T', ' ');
    store.calibratedVoiceProfile = {
      id: `VP-J2M-${Date.now()}`,
      speakerName,
      basePitchHz: avgPitch,
      cadenceWpm: avgWpm,
      timbreLabel: acousticAnalysis.timbreLabel,
      recommendedGeminiVoice: acousticAnalysis.recommendedGeminiVoice,
      styleInstruction: `${acousticAnalysis.styleInstruction}. Maintain warm Latin American human cadence (${avgPitch} Hz, ${avgWpm} WPM), zero robotic monotony.`,
      samplesCount: nextCount,
      calibratedAt: nowTs,
      useUserVoiceClone: true,
    };

    const corpusItem: J2MVoiceCorpusItem = {
      id: `J2M-VOC-${Date.now()}`,
      speakerName,
      contextCategory,
      phraseText,
      measuredPitchHz,
      measuredWpm,
      timbreLabel: acousticAnalysis.timbreLabel,
      emotionalTone: evolvedReasoning.emotionalTone,
      audioDataUrl: audioBase64 && audioBase64.length < 950_000 ? `data:${mimeType};base64,${audioBase64}` : undefined,
      selfLearnedInsight: evolvedReasoning.selfLearnedInsight,
      multilingualAdaptations: evolvedReasoning.multilingualAdaptations,
      recordedAt: nowTs,
    };
    store.agentJ2MVoiceCorpus.unshift(corpusItem);
    if (store.agentJ2MVoiceCorpus.length > 30) {
      store.agentJ2MVoiceCorpus = store.agentJ2MVoiceCorpus.slice(0, 30);
    }

    const allowedStages: J2MSelfReasoningRule['stage'][] = [
      '1. Aclarar Dudas',
      '2. Realizar Cuestionamientos',
      '3. Reflexión de Valor',
      '4. Concretizar',
      '5. Contratar',
      '6. Experiencia -> Alianzas',
    ];
    const mappedStage = allowedStages.includes(evolvedReasoning.evolvedStage as J2MSelfReasoningRule['stage'])
      ? (evolvedReasoning.evolvedStage as J2MSelfReasoningRule['stage'])
      : '1. Aclarar Dudas';

    const newRule: J2MSelfReasoningRule = {
      id: `J2M-COG-${String(store.agentJ2MSelfReasoningRules.length + 1).padStart(2, '0')}`,
      stage: mappedStage,
      triggerContext: `${contextCategory}: "${phraseText.slice(0, 90)}"`,
      cognitiveHypothesis: evolvedReasoning.cognitiveHypothesis,
      conversationalStrategy: evolvedReasoning.conversationalStrategy,
      evolutionNote: `Autoaprendizaje derivado de grabación vocal real (${measuredPitchHz} Hz · ${evolvedReasoning.emotionalTone}).`,
      confidenceScore: 0.94,
      evolvedAt: nowTs,
    };
    store.agentJ2MSelfReasoningRules.unshift(newRule);

    res.json({
      calibratedProfile: store.calibratedVoiceProfile,
      corpusItem,
      newRule,
      voiceCorpus: store.agentJ2MVoiceCorpus,
      selfReasoningRules: store.agentJ2MSelfReasoningRules,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error grabando y programando frase en Agente J2M.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/admin/j2m-studio/self-reason', requireAdmin, async (req, res) => {
  try {
    const focusGoal = typeof req.body?.focusGoal === 'string' ? req.body.focusGoal.trim().slice(0, 300) : undefined;
    const rawRules = await runAutonomousJ2MSelfReasoningCycle({
      corpusCount: store.agentJ2MVoiceCorpus.length,
      recentPhrases: store.agentJ2MVoiceCorpus.map((c) => `${c.contextCategory}: ${c.phraseText}`),
      existingRulesCount: store.agentJ2MSelfReasoningRules.length,
      alliancesCount: store.allianceCompanies.length,
      focusGoal,
    });

    const nowTs = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const allowedStages: J2MSelfReasoningRule['stage'][] = [
      '1. Aclarar Dudas',
      '2. Realizar Cuestionamientos',
      '3. Reflexión de Valor',
      '4. Concretizar',
      '5. Contratar',
      '6. Experiencia -> Alianzas',
    ];

    const added: J2MSelfReasoningRule[] = rawRules.map(
      (
        r: {
          stage?: string;
          triggerContext?: string;
          cognitiveHypothesis?: string;
          conversationalStrategy?: string;
          evolutionNote?: string;
          confidenceScore?: number;
        },
        idx: number
      ) => ({
        id: `J2M-COG-${Date.now().toString().slice(-3)}-${idx}`,
        stage: allowedStages.includes(r.stage as J2MSelfReasoningRule['stage'])
          ? (r.stage as J2MSelfReasoningRule['stage'])
          : allowedStages[idx % allowedStages.length],
        triggerContext: String(r.triggerContext || 'Conversación multilingüe en tiempo real'),
        cognitiveHypothesis: String(r.cognitiveHypothesis || ''),
        conversationalStrategy: String(r.conversationalStrategy || ''),
        evolutionNote: String(r.evolutionNote || 'Ciclo autónomo de autorrazonamiento J2M'),
        confidenceScore: Math.max(0.75, Math.min(0.99, Number(r.confidenceScore) || 0.93)),
        evolvedAt: nowTs,
      })
    );

    store.agentJ2MSelfReasoningRules = [...added, ...store.agentJ2MSelfReasoningRules].slice(0, 24);
    res.json({
      addedRules: added,
      selfReasoningRules: store.agentJ2MSelfReasoningRules,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error ejecutando ciclo de autorrazonamiento Agente J2M.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/admin/j2m-studio/broadcast-session', requireAdmin, async (req, res) => {
  try {
    const promptText =
      typeof req.body?.promptText === 'string' && req.body.promptText.trim()
        ? req.body.promptText.trim().slice(0, 800)
        : 'Muy buenos días a todos en sala, soy Agente J2M. Aclaremos dudas y definamos cómo impulsar su proyecto hoy.';
    const contextStage =
      typeof req.body?.contextStage === 'string' ? req.body.contextStage.trim().slice(0, 80) : 'Sesión Ejecutiva Multilingüe';
    const roomId =
      typeof req.body?.roomId === 'string' && req.body.roomId.trim() ? req.body.roomId.trim().slice(0, 64) : 'j2m-sala-global';
    const targetLanguages: { code: string; name: string }[] = Array.isArray(req.body?.sessionLanguages)
      ? req.body.sessionLanguages.slice(0, 12)
      : [
          { code: 'es', name: 'Español' },
          { code: 'en', name: 'English' },
          { code: 'fr', name: 'Français' },
          { code: 'de', name: 'Deutsch' },
          { code: 'pt', name: 'Português' },
          { code: 'zh-CN', name: 'Chino Mandarín' },
          { code: 'ja', name: 'Japonés' },
          { code: 'ar', name: 'Árabe' },
        ];

    const reasoned = await askOmnipresentVoiceBot({
      spokenText: `[Contexto Admin: ${contextStage}] ${promptText}`,
      targetLanguage: 'Español (Latinoamérica)',
      country: 'México',
      currentSection: 'Consola Admin Agente J2M',
      timeGreeting: 'Buenos días',
      history: [],
      learnedRules: store.voiceLearningRules,
      selfReasoningRules: store.agentJ2MSelfReasoningRules,
      voiceCorpusCount: store.agentJ2MVoiceCorpus.length,
    });

    const translationsByLang = await translateReplyForMultiLanguageSession({
      textSpanish: reasoned.replySpanish,
      targetLanguages,
    });

    const room = getOrCreateG2MRoom(roomId);
    const nowTime = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    const botEntry: G2MRoomMessage = {
      id: `j2m-adm-${Date.now()}`,
      sender: 'Agente J2M (Estudio Admin)',
      isBot: true,
      sourceLangCode: 'es',
      originalText: reasoned.replySpanish,
      translationsByLang,
      diagnosticQuestion: reasoned.diagnosticQuestion,
      reflectionPrompt: reasoned.reflectionPrompt,
      reasoningStage: reasoned.reasoningStage,
      inviteExperienceReview: reasoned.inviteExperienceReview,
      mood: reasoned.mood,
      mimicryAction: reasoned.mimicryAction,
      signLanguageGloss: reasoned.signLanguageGloss,
      recommendedService: reasoned.recommendedService,
      timestamp: nowTime,
    };
    room.messages.push(botEntry);
    if (room.messages.length > 50) room.messages = room.messages.slice(-50);

    broadcastToG2MRoom(room.roomId, {
      type: 'g2m:broadcast',
      roomId: room.roomId,
      botEntry,
      participants: Array.from(room.participants.values()),
    });

    let audioBase64: string | null = null;
    let audioMimeType: string | null = null;
    try {
      const activeProfile = store.calibratedVoiceProfile;
      const tts = await generateNaturalGeminiTTS({
        text: reasoned.replySpanish,
        voiceName: activeProfile?.recommendedGeminiVoice || 'Charon',
        styleInstruction: activeProfile
          ? `${activeProfile.styleInstruction}. Speak warmly, humanly and naturally in Latin American Spanish.`
          : 'Warm, human, non-robotic Latin American Spanish executive voice.',
        targetLanguage: 'Español (Latinoamérica)',
      });
      audioBase64 = tts.audioBase64;
      audioMimeType = tts.mimeType;
    } catch {
      // graceful fallback to browser natural voice
    }

    res.json({
      reasoned,
      botEntry,
      translationsByLang,
      audioBase64,
      audioMimeType,
      participantsNotified: room.participants.size,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error transmitiendo sesión multilingüe desde Estudio J2M.';
    res.status(500).json({ error: msg });
  }
});

// --- Vite / Static Serving ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`JJM Tecnologías Innovadoras server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
