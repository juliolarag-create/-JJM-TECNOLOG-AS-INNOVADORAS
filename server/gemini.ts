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

