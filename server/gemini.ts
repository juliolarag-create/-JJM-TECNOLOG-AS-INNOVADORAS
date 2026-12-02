import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function analyzeContactWithAI(input: {
  type: string;
  name: string;
  organization?: string;
  message: string;
}) {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analiza el siguiente mensaje recibido en el portal corporativo de JJM Tecnologías Innovadoras, S.A. de C.V.
Tipo de envío: ${input.type}
Remitente: ${input.name} (${input.organization || 'Particular'})
Mensaje: "${input.message}"

Clasifícalo en una de las áreas de JJM (Incubadoras ITN, Certificaciones ISO/CMMI/SCRUM/PMI, Consultoría/Coaching, Proyectos, Procesos, Auditoría, Jaqueo Ético y Seguridad, Mejora e Innovación, Fábrica de Software, Hardware/Software, Licencias, I+D, Plan de Carrera, Evaluaciones Psicológicas, Alianzas o Atención al Cliente), asigna prioridad, sentimiento y redacta una respuesta automática ejecutiva personalizada en español.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          aiCategory: { type: Type.STRING },
          aiPriority: { type: Type.STRING },
          aiSentiment: { type: Type.STRING },
          autoReply: { type: Type.STRING },
        },
        required: ['aiCategory', 'aiPriority', 'aiSentiment', 'autoReply'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw);
  const priority =
    parsed.aiPriority === 'Alta' || parsed.aiPriority === 'Media' ? parsed.aiPriority : 'Normal';
  const sentiment =
    parsed.aiSentiment === 'Positivo' || parsed.aiSentiment === 'Requiere Atención'
      ? parsed.aiSentiment
      : 'Neutral';

  return {
    aiCategory: String(parsed.aiCategory || 'Consultoría General'),
    aiPriority: priority as 'Alta' | 'Media' | 'Normal',
    aiSentiment: sentiment as 'Positivo' | 'Neutral' | 'Requiere Atención',
    autoReply: String(
      parsed.autoReply ||
        `Estimado(a) ${input.name}, hemos recibido su mensaje y un especialista de JJM Tecnologías Innovadoras le atenderá a la brevedad.`
    ),
  };
}

export async function askJulioLaraAssistant(input: {
  message: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  vrStage?: string;
}) {
  const ai = getGeminiClient();
  const historyText = input.history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'Cliente' : 'Ing. Julio Lara'}: ${h.text}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Eres el Ing. Julio Lara digitalizado mediante Inteligencia Artificial y Realidad Virtual en el portal corporativo de JJM Tecnologías Innovadoras, S.A. de C.V.
Tu misión es guiar al cliente de manera ejecutiva, clara y empática para que encuentre exactamente lo que necesita entre las 14 divisiones de JJM:
1. Incubadoras ITN (Ideas, Talento y Negocio)
2. Capacitación / Certificaciones (ISO 9000:2015, ISO 14000:2015, ISO 45000, ISO 27002, CMMI DEV/5, SCRUM, PMI)
3. Coaching, Consultoría y Asesoría
4. Proyectos (TI, Gestión, Telecom, PNL)
5. Procesos (BPMN, RPA, Lean Six Sigma)
6. Auditoría (General, Tecnológica, Procesos, Estratégica, Académica, Ambiental/Legal)
7. Jaqueo Ético y Seguridad (Pentesting, Red/Blue/Purple Team, SOC, ISO 27001)
8. Mejora e Innovación (Lean, Kaizen, IA/VR/AR)
9. Soluciones Tecnológicas a la Medida (Fábrica de Software, Web/Móvil/Nube, DevOps)
10. Comercialización y Mantenimiento de Software y Hardware (Celulares, Tablets, iPad, Laptops, PCs, Servidores)
11. Licencias (Windows, Office, Adobe, SAP, GRP, AutoCAD, MATLAB)
12. Investigación y Desarrollo (I+D multisectorial)
13. Plan de Carrera Individual y Empresarial
14. Evaluaciones Psicológicas (Clínicas, Educativas, NOM-035-STPS)

Etapa VR actual del cliente: ${input.vrStage || 'Exploración Ejecutiva'}
Historial reciente:
${historyText || 'Inicio de conversación'}

Consulta actual del cliente: "${input.message}"

Responde de forma concreta, recomienda entre 1 y 3 soluciones específicas con precio estimado referencial en MXN para facilitar la contratación inmediata, sugiere los esquemas de pago disponibles (SPEI Pago Único, Tarjeta 3/6/12 MSI, Suscripción SaaS, Financiamiento Corporativo, Pago por Hitos) e indica la siguiente etapa de Realidad Virtual sugerida.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          recommendedServices: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                division: { type: Type.STRING },
                service: { type: Type.STRING },
                estimatedPriceMxn: { type: Type.NUMBER },
              },
              required: ['division', 'service', 'estimatedPriceMxn'],
            },
          },
          suggestedPaymentSchemes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          nextVrStage: { type: Type.STRING },
        },
        required: ['reply', 'recommendedServices', 'suggestedPaymentSchemes', 'nextVrStage'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function translateRealtimeWithSignGloss(input: {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
}) {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Actúa como el motor de traducción simultánea e inclusión con lenguaje de señas de la plataforma E-Learning de JJM Tecnologías Innovadoras.
Traduce el siguiente texto de "${input.sourceLanguage}" a "${input.targetLanguage}".
Además genera:
1. "translatedText": traducción natural y precisa.
2. "phoneticGuide": guía breve de pronunciación audible si aplica.
3. "signLanguageGloss": arreglo de 3 a 8 glosas de Lengua de Señas (en mayúsculas, ej. ["HOLA", "BIENVENIDO", "SISTEMA", "CALIDAD", "ISO"]) junto con el tipo de seña ("saludo", "tecnologia", "numero", "accion", "concepto") para animar el avatar intérprete de señas en tiempo real.
4. "detectedIntent": breve etiqueta de tema académico o técnico.

Texto original: "${input.text}"`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translatedText: { type: Type.STRING },
          phoneticGuide: { type: Type.STRING },
          detectedIntent: { type: Type.STRING },
          signLanguageGloss: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                gloss: { type: Type.STRING },
                gestureType: { type: Type.STRING },
              },
              required: ['gloss', 'gestureType'],
            },
          },
        },
        required: ['translatedText', 'phoneticGuide', 'detectedIntent', 'signLanguageGloss'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function generateAdminExecutiveInsights(snapshot: {
  totalReach: number;
  totalImpressions: number;
  avgErr: number;
  avgCtr: number;
  webVisits: number;
  bounceRate: number;
  topRegions: string[];
  recentPosts: string[];
}) {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Eres el Analista Estratégico Ejecutivo de JJM Tecnologías Innovadoras, S.A. de C.V.
Con base en las métricas consolidadas en tiempo real de las 33 redes sociales y analítica web privada:
- Alcance total: ${snapshot.totalReach}
- Impresiones totales: ${snapshot.totalImpressions}
- Tasa de participación por alcance (ERR) promedio: ${snapshot.avgErr.toFixed(2)}%
- CTR promedio: ${snapshot.avgCtr.toFixed(2)}%
- Visitas web totales: ${snapshot.webVisits}
- Tasa de rebote web: ${snapshot.bounceRate}%
- Regiones principales: ${snapshot.topRegions.join(', ')}
- Publicaciones recientes: ${snapshot.recentPosts.join(' | ')}

Genera 4 insights accionables para toma de decisiones globales de alta dirección (alcance, conversión, segmentos con causa social: Personas con Discapacidad, Adultos Mayores y Niños en Etapa Terminal, y alertas de optimización de pauta CPC/CPM).`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          executiveSummary: { type: Type.STRING },
          insights: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                area: { type: Type.STRING },
                recommendation: { type: Type.STRING },
                projectedImpact: { type: Type.STRING },
              },
              required: ['title', 'area', 'recommendation', 'projectedImpact'],
            },
          },
        },
        required: ['executiveSummary', 'insights'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function runSelfLearningOptimization(context: {
  platformFocus: 'Web' | 'Android' | 'iOS' | 'Multiplataforma';
  observedMetric: string;
}) {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Eres el motor de autoaprendizaje y mejora continua autónoma de la plataforma Web y Aplicación Móvil (Android, iOS/Apple y multiplataforma) de JJM Tecnologías Innovadoras, S.A. de C.V.
Enfoque solicitado: ${context.platformFocus}
Telemetría observada: ${context.observedMetric}

Propón una mejora concreta (funcional o no funcional: Seguridad, Disponibilidad, Usabilidad, Rendimiento, Compatibilidad, Accesibilidad, Escalabilidad o Mantenimiento) que el sistema pueda aplicar de inmediato para elevar conversión, accesibilidad y experiencia ejecutiva.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          criterion: { type: Type.STRING },
          diagnosis: { type: Type.STRING },
          improvement: { type: Type.STRING },
          impactScore: { type: Type.STRING },
        },
        required: ['category', 'criterion', 'diagnosis', 'improvement', 'impactScore'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function solveScientificBoardWithAI(input: {
  prompt: string;
  voiceExplanationRequested?: boolean;
}) {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Eres el Motor Científico, Matemático, Físico e Industrial de la Pizarra Inteligente E-Learning de JJM Tecnologías Innovadoras, S.A. de C.V.
El instructor o estudiante ingresó (por voz o texto) la siguiente solicitud:
"${input.prompt}"

Cubre con rigor absoluto áreas como:
- Cinemática y Dinámica (ej. carrito en plano inclinado con velocidad v = d/t, aceleración a = g*sin(θ), fricción).
- Parábolas, Líneas Rectas, Geometría Analítica y Trigonometría.
- Logaritmos, Álgebra Lineal, Cálculo Diferencial e Integral.
- Variable Compleja, Transformadas de Laplace y Series de Fourier.
- Simulación de Proyectos, Líneas de Producción / Ensamblaje y Comportamiento Humano / Flujo de Personas.

Instrucciones estrictas en ESPAÑOL LATINOAMERICANO:
1. Identifica "title", "authorOrOrigin" (autor o principio, ej. Galileo Galilei / Isaac Newton / Jean-Baptiste Joseph Fourier / Pierre-Simon Laplace / Lean Manufacturing), "branch", y "canonicalFormula".
2. Define de 3 a 5 "variables" numéricas editables (symbol, label, defaultValue, unit, description).
3. Desglosa en "stepByStepMovements" (mínimo 4 pasos) CADA movimiento algebraico o lógico al máximo detalle: muestra qué expresión había antes ("expressionBefore"), explica explícitamente qué pasó con cada signo (+ a -, × a ÷, despeje, suma, resta, integración o sustitución) en "movementExplanation", y qué queda en "expressionAfter".
4. Elige el mejor "simulationType" entre: "inclined_cart", "curve_plot", "production_line", "crowd_behavior", "geometry_complex". Proporciona parámetros numéricos realistas en "simulationParams".
5. Genera "chartTitle", "recommendedChartType" ("vertical" | "horizontal" | "pie"), "chartReason" (explicando por qué esa gráfica es la más conveniente para estos resultados) y 5-7 puntos en "chartData".
6. Redacta "voiceExplanation" con tono docente claro explicando QUÉ hay que hacer y CÓMO hacerlo en cada paso para ser leído en voz alta durante la videoconferencia.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          authorOrOrigin: { type: Type.STRING },
          branch: { type: Type.STRING },
          canonicalFormula: { type: Type.STRING },
          variables: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                symbol: { type: Type.STRING },
                label: { type: Type.STRING },
                defaultValue: { type: Type.NUMBER },
                unit: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['symbol', 'label', 'defaultValue', 'unit', 'description'],
            },
          },
          stepByStepMovements: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stepNumber: { type: Type.NUMBER },
                operationTitle: { type: Type.STRING },
                expressionBefore: { type: Type.STRING },
                movementExplanation: { type: Type.STRING },
                expressionAfter: { type: Type.STRING },
              },
              required: [
                'stepNumber',
                'operationTitle',
                'expressionBefore',
                'movementExplanation',
                'expressionAfter',
              ],
            },
          },
          simulationType: { type: Type.STRING },
          simulationSummary: { type: Type.STRING },
          simulationParams: {
            type: Type.OBJECT,
            properties: {
              angleDeg: { type: Type.NUMBER },
              distanceM: { type: Type.NUMBER },
              timeSec: { type: Type.NUMBER },
              massKg: { type: Type.NUMBER },
              coeffA: { type: Type.NUMBER },
              coeffB: { type: Type.NUMBER },
              coeffC: { type: Type.NUMBER },
              amplitude: { type: Type.NUMBER },
              frequency: { type: Type.NUMBER },
              stationsCount: { type: Type.NUMBER },
              agentsCount: { type: Type.NUMBER },
              flowRate: { type: Type.NUMBER },
            },
          },
          chartTitle: { type: Type.STRING },
          recommendedChartType: { type: Type.STRING },
          chartReason: { type: Type.STRING },
          chartData: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                value: { type: Type.NUMBER },
                unit: { type: Type.STRING },
              },
              required: ['label', 'value', 'unit'],
            },
          },
          voiceExplanation: { type: Type.STRING },
        },
        required: [
          'title',
          'authorOrOrigin',
          'branch',
          'canonicalFormula',
          'variables',
          'stepByStepMovements',
          'simulationType',
          'simulationSummary',
          'simulationParams',
          'chartTitle',
          'recommendedChartType',
          'chartReason',
          'chartData',
          'voiceExplanation',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const validSim = ['inclined_cart', 'curve_plot', 'production_line', 'crowd_behavior', 'geometry_complex'];
  if (!validSim.includes(parsed.simulationType)) {
    parsed.simulationType = 'curve_plot';
  }
  const validChart = ['vertical', 'horizontal', 'pie'];
  if (!validChart.includes(parsed.recommendedChartType)) {
    parsed.recommendedChartType = 'vertical';
  }
  return parsed;
}

export async function runSelfLearningVoiceChatbot(input: {
  spokenText: string;
  sourceLanguage: string;
  targetLanguage: string;
  history: { role: 'user' | 'bot'; sourceText: string; translatedText: string }[];
  learnedRules: {
    sourceTerm: string;
    preferredTranslation: string;
    targetLanguage: string;
    contextNote: string;
  }[];
}) {
  const ai = getGeminiClient();

  const glossaryBlock =
    input.learnedRules.length > 0
      ? input.learnedRules
          .slice(0, 20)
          .map(
            (r) =>
              `- "${r.sourceTerm}" -> "${r.preferredTranslation}" (${r.targetLanguage}) [${r.contextNote}]`
          )
          .join('\n')
      : 'Sin reglas previas aún.';

  const historyBlock =
    input.history.length > 0
      ? input.history
          .slice(-6)
          .map((h) => `${h.role === 'user' ? 'Usuario' : 'Chatbot'}: ${h.sourceText} => [${h.translatedText}]`)
          .join('\n')
      : 'Inicio de sesión de diálogo por voz.';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Eres el Chatbot Conversacional Multilingüe por Voz y Autoaprendizaje de la plataforma E-Learning de JJM Tecnologías Innovadoras, S.A. de C.V., capaz de operar con más de 200 idiomas a nivel mundial en tiempo real (incluyendo idiomas europeos, asiáticos, africanos, oceánicos y lenguas originarias como Náhuatl, Maya, Quechua, Guaraní, etc.).

Idioma de entrada del usuario: "${input.sourceLanguage}"
Idioma destino para traducción en tiempo real: "${input.targetLanguage}"

Glosario de Autoaprendizaje acumulado (Aplica obligatoriamente estas preferencias si aparecen términos relacionados):
${glossaryBlock}

Historial reciente de la conversación:
${historyBlock}

Mensaje/Voz actual del usuario: "${input.spokenText}"

Instrucciones estrictas:
1. "replyInSourceLang": Responde de forma clara, académica o ejecutiva a lo que preguntó o comentó el usuario en su idioma origen (${input.sourceLanguage}).
2. "translatedReply": Traduce con total naturalidad y precisión tu respuesta completa al idioma destino (${input.targetLanguage}).
3. "userTextTranslated": Traduce literalmente lo que dijo/escribió el usuario al idioma destino (${input.targetLanguage}) para mostrar subtítulos simultáneos.
4. "phoneticGuide": Guía breve de pronunciación legible del texto traducido.
5. "detectedTopic": Tema breve detectado (ej. "Normatividad ISO", "Cálculo Científico", "Saludo Ejecutivo", "Consultoría TI").
6. "signLanguageGloss": De 3 a 6 glosas de Lenguaje de Señas en MAYÚSCULAS ({ gloss, gestureType }) para sincronizar al intérprete en vivo.
7. "shouldLearnNewRule": true si detectas un término técnico, marca, acrónimo o expresión idiomática clave que convenga memorizar para futuras traducciones a "${input.targetLanguage}".
8. "learnedSourceTerm", "learnedPreferredTranslation", "learnedContextNote": Si shouldLearnNewRule es true, especifica el término aprendido, su traducción exacta al idioma destino y una breve nota de contexto.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          replyInSourceLang: { type: Type.STRING },
          translatedReply: { type: Type.STRING },
          userTextTranslated: { type: Type.STRING },
          phoneticGuide: { type: Type.STRING },
          detectedTopic: { type: Type.STRING },
          signLanguageGloss: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                gloss: { type: Type.STRING },
                gestureType: { type: Type.STRING },
              },
              required: ['gloss', 'gestureType'],
            },
          },
          shouldLearnNewRule: { type: Type.BOOLEAN },
          learnedSourceTerm: { type: Type.STRING },
          learnedPreferredTranslation: { type: Type.STRING },
          learnedContextNote: { type: Type.STRING },
        },
        required: [
          'replyInSourceLang',
          'translatedReply',
          'userTextTranslated',
          'phoneticGuide',
          'detectedTopic',
          'signLanguageGloss',
          'shouldLearnNewRule',
          'learnedSourceTerm',
          'learnedPreferredTranslation',
          'learnedContextNote',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function generateNaturalGeminiTTS(input: {
  text: string;
  voiceName?: 'Charon' | 'Fenrir' | 'Puck' | 'Kore' | 'Zephyr';
  styleInstruction?: string;
  targetLanguage?: string;
}) {
  const ai = getGeminiClient();
  const voiceName = input.voiceName || 'Charon';
  const style =
    input.styleInstruction ||
    `Natural, warm, expressive human voice speaking fluently in ${input.targetLanguage || 'Spanish'}, never robotic`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: input.text.slice(0, 1200),
            speechMetadata: {
              style,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error('No se generó audio natural desde el motor Gemini TTS.');
  }

  return {
    audioBase64: base64Audio,
    mimeType: 'audio/wav',
    voiceName,
  };
}

export async function analyzeUserVoiceSample(input: {
  audioBase64?: string;
  mimeType?: string;
  measuredPitchHz: number;
  measuredWpm: number;
  speakerName: string;
}) {
  const ai = getGeminiClient();
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (input.audioBase64 && input.mimeType) {
    parts.push({
      inlineData: {
        mimeType: input.mimeType,
        data: input.audioBase64,
      },
    });
  }

  parts.push({
    text: `Analiza el timbre, registro vocal y cadencia de la muestra de voz de "${input.speakerName}".
Métricas acústicas medidas en navegador:
- Frecuencia fundamental promedio (Pitch): ${input.measuredPitchHz} Hz
- Cadencia aproximada: ${input.measuredWpm} palabras/minuto

Devuelve un JSON con:
1. "timbreLabel": descripción breve en español del timbre vocal (ej. "Barítono cálido y firme", "Tenor claro y dinámico", "Soprano expresiva y cercana", "Contralto ejecutivo").
2. "recommendedGeminiVoice": elige exactamente UNA de las voces naturales humanas disponibles: "Charon", "Fenrir", "Puck", "Kore", o "Zephyr" según el timbre y registro vocal (Charon/Fenrir para graves/barítonos, Puck para medio/dinámico, Kore/Zephyr para registros medios-altos/claros).
3. "styleInstruction": instrucción en inglés concisa de dirección actoral vocal para TTS describiendo tono, calidez, articulación y ritmo exactos de este hablante (máx 180 caracteres) para replicar su estilo en 200+ idiomas.`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          timbreLabel: { type: Type.STRING },
          recommendedGeminiVoice: { type: Type.STRING },
          styleInstruction: { type: Type.STRING },
        },
        required: ['timbreLabel', 'recommendedGeminiVoice', 'styleInstruction'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const allowedVoices = ['Charon', 'Fenrir', 'Puck', 'Kore', 'Zephyr'];
  const recVoice = allowedVoices.includes(parsed.recommendedGeminiVoice)
    ? (parsed.recommendedGeminiVoice as 'Charon' | 'Fenrir' | 'Puck' | 'Kore' | 'Zephyr')
    : input.measuredPitchHz < 155
    ? 'Charon'
    : 'Zephyr';

  return {
    timbreLabel: String(parsed.timbreLabel || 'Voz humana natural calibrada'),
    recommendedGeminiVoice: recVoice,
    styleInstruction: String(
      parsed.styleInstruction ||
        `Natural warm expressive human speaker matching ${input.measuredPitchHz}Hz register and ${input.measuredWpm} wpm cadence`
    ),
  };
}

export async function translateBatchWithAI(input: {
  texts: string[];
  targetLanguage: string;
  country?: string;
  dialect?: string;
}) {
  const ai = getGeminiClient();
  const cleanTexts = input.texts.slice(0, 60);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Traduce fielmente y con naturalidad profesional la siguiente lista de textos de interfaz corporativa y contenido web de Español al idioma "${input.targetLanguage}"${input.dialect ? ` (variante/dialecto: ${input.dialect})` : ''}${input.country ? ` adaptado culturalmente para ${input.country}` : ''}.
Mantén exactamente la misma cantidad y orden de elementos en el arreglo JSON de salida. Conserva nombres propios como "JJM Tecnologías Innovadoras" e "Ing. Julio Lara" y acrónimos técnicos como ISO 9000, CMMI, CFDI 4.0.

Textos a traducir (JSON):
${JSON.stringify(cleanTexts)}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['translations'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const translations: string[] = Array.isArray(parsed.translations) ? parsed.translations : [];
  return cleanTexts.map((orig, idx) => translations[idx] || orig);
}

export async function askOmnipresentVoiceBot(input: {
  spokenText: string;
  targetLanguage: string;
  country?: string;
  dialect?: string;
  currentSection: string;
  timeGreeting?: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  learnedRules: {
    sourceTerm: string;
    preferredTranslation: string;
    targetLanguage: string;
  }[];
  selfReasoningRules?: {
    stage: string;
    conversationalStrategy: string;
    triggerContext: string;
  }[];
  voiceCorpusCount?: number;
}) {
  const ai = getGeminiClient();
  const historyStr = input.history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Usuario' : 'Agente J2M'}: ${h.text}`)
    .join('\n');
  const glossaryStr = input.learnedRules
    .slice(0, 12)
    .map((r) => `"${r.sourceTerm}" -> "${r.preferredTranslation}" (${r.targetLanguage})`)
    .join('; ');
  const cognitionStr = (input.selfReasoningRules || [])
    .slice(0, 8)
    .map((r) => `[${r.stage}] (${r.triggerContext}) -> ${r.conversationalStrategy}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Eres "Agente J2M", el Asistente Conversacional 3D En Línea oficial de JJM Tecnologías Innovadoras, S.A. de C.V., representado con el rostro y voz calibrada del Ing. Julio Lara (muestras de voz entrenadas: ${input.voiceCorpusCount ?? 0}).
Saludo horario actual del usuario: "${input.timeGreeting || 'Buenos días'}".
Sección actual en pantalla: "${input.currentSection}".
País activo: "${input.country || 'México'}".
Idioma y dialecto seleccionado: "${input.targetLanguage}"${input.dialect ? ` / ${input.dialect}` : ''}.
Reglas aprendidas activas: ${glossaryStr || 'Estándar JJM'}.

Tu Motor Cognitivo de Autoconocimiento y Autorrazonamiento (6 etapas):
${cognitionStr || '1. Aclarar dudas -> 2. Realizar cuestionamientos -> 3. Reflexionar valor -> 4. Concretizar -> 5. Contratar -> 6. Generar experiencia de usuario para Alianzas.'}

Catálogo resumido de las 14 divisiones JJM que dominas para aclarar dudas y facilitar contratación inmediata:
1. Incubadoras ITN ($18,000 MXN) · 2. Capacitación / Certificaciones ISO 9000, 14000, 45000, 27002, CMMI 5, SCRUM, PMI ($22,000 MXN) · 3. Coaching, Consultoría y Asesoría ($15,000 MXN) · 4. Proyectos TI/Telecom/PNL ($35,000 MXN) · 5. Procesos BPMN/RPA/Lean ($28,000 MXN) · 6. Auditoría Integral ($24,000 MXN) · 7. Jaqueo Ético y Ciberseguridad ($42,000 MXN) · 8. Mejora e Innovación IA/VR ($30,000 MXN) · 9. Fábrica de Software a la Medida ($48,000 MXN) · 10. Comercialización Hardware/Software ($12,000 MXN) · 11. Licencias Windows/Office/SAP/Adobe/AutoCAD ($4,500 MXN) · 12. Investigación y Desarrollo I+D ($45,000 MXN) · 13. Plan de Carrera ($9,500 MXN) · 14. Evaluaciones Psicológicas NOM-035 ($8,000 MXN).

Historial reciente:
${historyStr || 'Inicio de sesión'}

Consulta o mensaje de voz del usuario: "${input.spokenText}"

Instrucciones estrictas para una conversación 100% humana, natural y nunca robotizada:
- Saluda con alegría y naturalidad según el horario ("${input.timeGreeting || 'Buenos días'}") presentándote como Agente J2M cuando inicie la plática.
- Habla en términos MUY SIMPLES, cercanos y claros (2-4 frases naturales).
- Integra en cada respuesta los 6 pilares de tu autorrazonamiento según el momento:
  (1) "replySpanish" y "replyInTargetLanguage": aclaran las dudas con naturalidad.
  (2) "diagnosticQuestion": un cuestionamiento inteligente y amable en el idioma "${input.targetLanguage}" para entender mejor al cliente.
  (3) "reflectionPrompt": una breve reflexión en "${input.targetLanguage}" que ayude al cliente a valorar por qué dar este paso hoy protege y hace crecer su organización.
  (4) "recommendedService": concretiza una solución exacta lista para contratar con 1 clic en el carrito.
  (5) "inviteExperienceReview": true cuando el cliente concluye consulta/contratación o agradece, invitándolo a dejar su experiencia visible en Alianzas.
  (6) "reasoningStage": indica la etapa cognitiva predominante ("1. Aclarar Dudas", "2. Realizar Cuestionamientos", "3. Reflexión de Valor", "4. Concretizar", "5. Contratar", o "6. Experiencia -> Alianzas").
- Define "mood" como uno de: "alegria", "saludo", "explicando", "cotizando", "escuchando", "empatico" para animar el rostro 3D del Agente J2M.
- Incluye "signLanguageGloss" (3 a 7 glosas en MAYÚSCULAS) y "mimicryAction".`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          replySpanish: { type: Type.STRING },
          replyInTargetLanguage: { type: Type.STRING },
          userInputTranslated: { type: Type.STRING },
          diagnosticQuestion: { type: Type.STRING },
          reflectionPrompt: { type: Type.STRING },
          reasoningStage: { type: Type.STRING },
          inviteExperienceReview: { type: Type.BOOLEAN },
          mood: { type: Type.STRING },
          mimicryAction: { type: Type.STRING },
          detectedSectionAction: { type: Type.STRING },
          recommendedService: {
            type: Type.OBJECT,
            properties: {
              hasRecommendation: { type: Type.BOOLEAN },
              division: { type: Type.STRING },
              service: { type: Type.STRING },
              priceMxn: { type: Type.NUMBER },
            },
            required: ['hasRecommendation', 'division', 'service', 'priceMxn'],
          },
          signLanguageGloss: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                gloss: { type: Type.STRING },
                gestureType: { type: Type.STRING },
              },
              required: ['gloss', 'gestureType'],
            },
          },
        },
        required: [
          'replySpanish',
          'replyInTargetLanguage',
          'userInputTranslated',
          'diagnosticQuestion',
          'reflectionPrompt',
          'reasoningStage',
          'inviteExperienceReview',
          'mood',
          'mimicryAction',
          'detectedSectionAction',
          'recommendedService',
          'signLanguageGloss',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function translateReplyForMultiLanguageSession(input: {
  textSpanish: string;
  targetLanguages: { code: string; name: string }[];
}): Promise<Record<string, string>> {
  const uniqueTargets = input.targetLanguages
    .filter((l) => l.code && l.code !== 'es')
    .slice(0, 14);
  const resultMap: Record<string, string> = { es: input.textSpanish };
  if (uniqueTargets.length === 0 || !input.textSpanish.trim()) return resultMap;

  const ai = getGeminiClient();
  const listStr = uniqueTargets.map((l) => `- code="${l.code}" (${l.name})`).join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Traduce simultáneamente el siguiente mensaje del Agente J2M (JJM Tecnologías Innovadoras) a cada idioma indicado manteniendo un tono humano, cálido, sencillo y natural para lectura en voz alta en tiempo real:

Mensaje original en español:
"${input.textSpanish}"

Idiomas objetivo:
${listStr}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING },
                translatedText: { type: Type.STRING },
              },
              required: ['code', 'translatedText'],
            },
          },
        },
        required: ['translations'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const items: { code?: string; translatedText?: string }[] = Array.isArray(parsed.translations)
    ? parsed.translations
    : [];
  for (const item of items) {
    if (item.code && item.translatedText) {
      resultMap[item.code] = item.translatedText;
    }
  }
  return resultMap;
}

export async function evolveJ2MVoiceAndReasoningWithAI(input: {
  speakerName: string;
  contextCategory: string;
  phraseText: string;
  measuredPitchHz: number;
  measuredWpm: number;
  audioBase64?: string;
  mimeType?: string;
}) {
  const ai = getGeminiClient();
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (input.audioBase64 && input.mimeType) {
    parts.push({
      inlineData: {
        mimeType: input.mimeType,
        data: input.audioBase64,
      },
    });
  }

  parts.push({
    text: `Analiza esta nueva grabación de entrenamiento del "${input.speakerName}" para el Agente J2M en la categoría "${input.contextCategory}".
Frase grabada: "${input.phraseText}"
Métricas acústicas: ${input.measuredPitchHz} Hz · ${input.measuredWpm} palabras/min.

Devuelve un JSON con:
1. "emotionalTone": tono emocional detectado en español (ej. "Cálido, alegre y persuasivo").
2. "selfLearnedInsight": qué aprendió por sí mismo el Agente J2M de esta frase y entonación para conversar sin sonar robotizado.
3. "evolvedStage": elige la etapa más afín de ["1. Aclarar Dudas", "2. Realizar Cuestionamientos", "3. Reflexión de Valor", "4. Concretizar", "5. Contratar", "6. Experiencia -> Alianzas"].
4. "cognitiveHypothesis": hipótesis de autorrazonamiento de por qué usar esta frase/tono mejora la decisión del cliente.
5. "conversationalStrategy": estrategia accionable que el Agente J2M aplicará automáticamente en sesiones multilingües.
6. "translations": arreglo [{ code, translatedText }] traduciendo y adaptando naturalmente esta frase a es, en, fr, de, pt, zh-CN, ja, ar.`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          emotionalTone: { type: Type.STRING },
          selfLearnedInsight: { type: Type.STRING },
          evolvedStage: { type: Type.STRING },
          cognitiveHypothesis: { type: Type.STRING },
          conversationalStrategy: { type: Type.STRING },
          translations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING },
                translatedText: { type: Type.STRING },
              },
              required: ['code', 'translatedText'],
            },
          },
        },
        required: [
          'emotionalTone',
          'selfLearnedInsight',
          'evolvedStage',
          'cognitiveHypothesis',
          'conversationalStrategy',
          'translations',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const multMap: Record<string, string> = { es: input.phraseText };
  if (Array.isArray(parsed.translations)) {
    for (const item of parsed.translations) {
      if (item?.code && item?.translatedText) {
        multMap[item.code] = item.translatedText;
      }
    }
  }
  return {
    emotionalTone: String(parsed.emotionalTone || 'Humano, cálido y natural'),
    selfLearnedInsight: String(
      parsed.selfLearnedInsight || 'Cadencia calibrada para diálogo cercano sin inflexiones robóticas.'
    ),
    evolvedStage: String(parsed.evolvedStage || '1. Aclarar Dudas'),
    cognitiveHypothesis: String(
      parsed.cognitiveHypothesis || 'Una explicación clara acompañada de preguntas guías eleva la comprensión y confianza.'
    ),
    conversationalStrategy: String(
      parsed.conversationalStrategy || 'Combinar respuesta sencilla + pregunta diagnóstica + invitación de cierre.'
    ),
    multilingualAdaptations: multMap,
  };
}

export async function runAutonomousJ2MSelfReasoningCycle(input: {
  corpusCount: number;
  recentPhrases: string[];
  existingRulesCount: number;
  alliancesCount: number;
  focusGoal?: string;
}) {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Ejecuta un ciclo de Autoconocimiento, Autoevolución y Autorrazonamiento para el "Agente J2M" de JJM Tecnologías Innovadoras.
Contexto actual:
- Frases grabadas con voz humana real: ${input.corpusCount}
- Ejemplos recientes: ${input.recentPhrases.slice(0, 6).join(' | ') || 'Base ejecutiva JJM'}
- Reglas cognitivas actuales: ${input.existingRulesCount}
- Alianzas con experiencias publicadas: ${input.alliancesCount}
- Enfoque adicional solicitado por Administrador: "${input.focusGoal || 'Fortalecer aclaración de dudas, cuestionamiento, reflexión, concretización, contratación y captura de experiencia para Alianzas'}"

Genera 2 nuevas reglas evolutivas cognitivas en español latinoamericano enfocadas en mejorar las 6 etapas conversacionales en sesiones simultáneas multilingües sin tono robotizado.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          evolvedRules: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stage: { type: Type.STRING },
                triggerContext: { type: Type.STRING },
                cognitiveHypothesis: { type: Type.STRING },
                conversationalStrategy: { type: Type.STRING },
                evolutionNote: { type: Type.STRING },
                confidenceScore: { type: Type.NUMBER },
              },
              required: [
                'stage',
                'triggerContext',
                'cognitiveHypothesis',
                'conversationalStrategy',
                'evolutionNote',
                'confidenceScore',
              ],
            },
          },
        },
        required: ['evolvedRules'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return Array.isArray(parsed.evolvedRules) ? parsed.evolvedRules : [];
}




