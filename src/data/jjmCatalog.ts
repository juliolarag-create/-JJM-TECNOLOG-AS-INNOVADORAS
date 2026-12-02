export interface ServiceSubgroup {
  title: string;
  items: string[];
}

export interface CorporateDivision {
  id: string;
  roman: string;
  title: string;
  shortDesc: string;
  sectorFocus: string;
  startingPriceMxn: number;
  deliveryWindow: string;
  subgroups: ServiceSubgroup[];
}

export const JJM_LOGO_URL = '/assets/jjm_logo_transparent.png';
export const JJM_MARK_URL = '/assets/jjm_mark_transparent.png';
export const JJM_SOCIAL_REFERENCE_URL =
  '/assets/aistudio/JJM_Redes_Sociales__v_1.0_09_11_2026_c10b420f.png';
export const HERO_IMAGE_URL = '/src/assets/images/hero_jjm_executive_1795782181974.jpg';
export const JULIO_LARA_AVATAR_URL =
  '/assets/aistudio/Foto_CEO_Traje_Abierto_WEB_v_1.0_27_11_2026_50c28c77.png';
export const VR_SHOWROOM_IMAGE_URL = '/src/assets/images/vr_showroom_tech_1795782180750.jpg';
export const ELEARNING_STUDIO_URL = '/src/assets/images/elearning_studio_1795782181465.jpg';
export const ALLIANCE_IMPACT_IMAGE_URL = '/src/assets/images/alliance_global_impact_1795783557164.jpg';
export const CYBER_DATACENTER_IMAGE_URL = '/src/assets/images/division_cyber_datacenter_1795783559898.jpg';
export const AI_SOFTWARE_IMAGE_URL = '/src/assets/images/division_ai_software_1795783559893.jpg';
export const JULIO_VR_HOLOGRAM_URL = '/src/assets/images/julio_lara_vr_hologram_1795783560026.jpg';
export const DUALITY_HERO_URL = '/src/assets/images/duality_hero_architecture_1795784918222.jpg';
export const DUALITY_CYBER_URL = '/src/assets/images/duality_cyber_fortress_1795784919532.jpg';
export const DUALITY_HUMAN_TECH_URL = '/src/assets/images/duality_human_technology_1795784920443.jpg';
export const DUALITY_GLOBAL_KNOWLEDGE_URL = '/src/assets/images/duality_global_knowledge_1795784921007.jpg';

export const companyIdentity = {
  legalName: 'JJM Tecnologías Innovadoras, S.A. de C.V.',
  overview:
    'Empresa 100% mexicana dedicada a ofrecer soluciones tecnológicas avanzadas y servicios de consultoría para impulsar la transformación digital de las personas y de las organizaciones. Especializada en diseño, desarrollo e implementación a la medida en sectores públicos y privados, sistemas de gestión y mejora continua de procesos con enfoque en innovación, calidad, competitividad y sustentabilidad.',
  mission:
    'Implementar soluciones tecnológicas innovadoras y de alta calidad que permitan a nuestros clientes alcanzar sus objetivos estratégicos, mejorar su eficiencia operativa y mantenerse competitivos en un entorno en constante cambio.',
  vision:
    'Ser reconocidos como líderes en el sector de tecnologías innovadoras, destacándonos por nuestra capacidad de adaptación, nuestra excelencia en el servicio y nuestro compromiso con el éxito de nuestros clientes.',
  principles: [
    { title: 'Innovación Continua', desc: 'Fomentamos la creatividad y la búsqueda constante de nuevas soluciones tecnológicas.' },
    { title: 'Calidad y Excelencia', desc: 'Nos comprometemos a ofrecer servicios y productos de la más alta calidad.' },
    { title: 'Transparencia', desc: 'Actuamos con honestidad y claridad en todas nuestras interacciones.' },
    { title: 'Responsabilidad Social', desc: 'Contribuimos al desarrollo sostenible y al bienestar de la comunidad.' },
    { title: 'Orientación al Cliente', desc: 'Ponemos las necesidades y expectativas de nuestros clientes en el centro de nuestras decisiones.' },
    { title: 'Ética Profesional', desc: 'Mantenemos altos estándares éticos en todas nuestras acciones.' },
    { title: 'Trabajo en Equipo', desc: 'Fomentamos la colaboración y el trabajo en equipo para alcanzar objetivos comunes.' },
    { title: 'Mejora Continua', desc: 'Buscamos constantemente mejorar nuestros procesos y servicios.' },
    { title: 'Compromiso con la Sostenibilidad', desc: 'Promovemos prácticas sostenibles y responsables con el medio ambiente.' },
    { title: 'Adaptabilidad', desc: 'Nos adaptamos a los cambios del mercado y las necesidades de nuestros clientes.' },
  ],
  values: [
    { title: 'Integridad', desc: 'Mantenemos altos estándares éticos en todas nuestras acciones.' },
    { title: 'Compromiso', desc: 'Nos dedicamos plenamente a cumplir con las expectativas de nuestros clientes.' },
    { title: 'Colaboración', desc: 'Trabajamos en equipo para alcanzar objetivos comunes.' },
    { title: 'Innovación', desc: 'Buscamos constantemente nuevas formas de mejorar y agregar valor.' },
    { title: 'Excelencia', desc: 'Nos esforzamos por superar los estándares de calidad en todo lo que hacemos.' },
    { title: 'Respeto', desc: 'Valoramos y respetamos a todas las personas con las que interactuamos.' },
    { title: 'Responsabilidad', desc: 'Asumimos la responsabilidad de nuestras acciones y decisiones.' },
    { title: 'Pasión', desc: 'Nos apasiona lo que hacemos y nos esforzamos por hacerlo de la mejor manera posible.' },
    { title: 'Confianza', desc: 'Fomentamos un ambiente de confianza y respeto mutuo.' },
    { title: 'Diversidad', desc: 'Valoramos la diversidad y promovemos la inclusión en nuestro entorno laboral.' },
  ],
  qualityPolicies: [
    { title: 'Mejora Continua', desc: 'Mejoramos procesos y servicios para superar las expectativas de nuestros clientes.' },
    { title: 'Satisfacción del Cliente', desc: 'Entendemos y cumplimos con las necesidades del cliente en cada interacción.' },
    { title: 'Cumplimiento Normativo', desc: 'Aseguramos conformidad con normativas y regulaciones aplicables.' },
    { title: 'Capacitación y Desarrollo', desc: 'Formación continua para mantener altos niveles de competencia y profesionalismo.' },
    { title: 'Innovación', desc: 'Soluciones tecnológicas avanzadas y eficientes en cada proceso.' },
    { title: 'Responsabilidad Social', desc: 'Prácticas sostenibles que contribuyen al bienestar comunitario y ambiental.' },
  ],
};

export const corporateDivisions: CorporateDivision[] = [
  {
    id: 'div-1',
    roman: 'i',
    title: 'Incubadoras ITN (Ideas, Talento y Negocio)',
    shortDesc: 'Incubación integral de ideas, desarrollo de talento directivo y aceleración de negocios hacia financiamiento e internacionalización.',
    sectorFocus: 'Emprendedores, Startups, Universidades y Pymes',
    startingPriceMxn: 28500,
    deliveryWindow: '4 a 12 semanas',
    subgroups: [
      {
        title: 'Servicios para Incubación de Ideas',
        items: [
          'Talleres de creatividad e innovación',
          'Mentoría en diseño de modelos de negocio',
          'Validación de ideas con clientes potenciales',
          'Prototipado rápido (Design Thinking, MVP)',
          'Análisis de viabilidad técnica y financiera',
          'Acceso a laboratorios o espacios maker y mapeo de oportunidades',
        ],
      },
      {
        title: 'Servicios para Desarrollo de Talento',
        items: [
          'Capacitación en habilidades blandas (liderazgo, comunicación, trabajo en equipo)',
          'Formación técnica especializada (programación, marketing digital, finanzas)',
          'Coaching personal, profesional y evaluación de perfil emprendedor',
          'Gestión emocional y PNL aplicada al emprendimiento',
        ],
      },
      {
        title: 'Servicios para Incubación de Negocios y Transversales',
        items: [
          'Asesoría legal y fiscal, planes de negocio y pitch comercial',
          'Acceso a financiamiento (capital semilla, fondos, inversionistas ángeles)',
          'Registro de marca, propiedad intelectual e internacionalización',
          'Tecnologías emergentes (IA, blockchain, IoT), agrotecnología y ciberseguridad para startups',
        ],
      },
    ],
  },
  {
    id: 'div-2',
    roman: 'ii',
    title: 'Capacitación y Certificaciones Internacionales',
    shortDesc: 'Formación ejecutiva y preparación oficial en normas ISO, modelos CMMI DEV/5 y metodologías ágiles SCRUM y PMI.',
    sectorFocus: 'Corporativos, Sector Público y Equipos TI',
    startingPriceMxn: 22000,
    deliveryWindow: '2 a 8 semanas',
    subgroups: [
      {
        title: 'Normas ISO y Sistemas de Gestión',
        items: [
          'ISO 9000:2015 Sistema de Gestión de la Calidad',
          'ISO 14000:2015 Sistema de Gestión Ambiental',
          'ISO 45000 (OHSAS 18000) Seguridad y Salud Laboral',
          'ISO 27002 Sistema de Gestión de Seguridad de la Información',
        ],
      },
      {
        title: 'Madurez y Gestión de Proyectos',
        items: [
          'CMMI DEV / 5: Modelos de Madurez de Capacidades Nivel 5 Ver. 1.3',
          'SCRUM: Metodología Ágil para trabajo en equipo y entrega de valor',
          'PMI: Project Management Institute y Gestión Estratégica de Proyectos',
        ],
      },
    ],
  },
  {
    id: 'div-3',
    roman: 'iii',
    title: 'Coaching, Consultoría y Asesoría Empresarial',
    shortDesc: 'Acompañamiento directivo en sistemas de gestión, mejores prácticas tecnológicas, PNL, estrategia FODA y transformación digital.',
    sectorFocus: 'Alta Dirección, PyMEs e Instituciones',
    startingPriceMxn: 34000,
    deliveryWindow: '4 a 16 semanas',
    subgroups: [
      {
        title: 'Sistemas de Gestión y Mejores Prácticas',
        items: [
          'Implementación ISO 9000:2015, ISO 14000:2015, ISO 45000 e ISO 27002',
          'Actualización continua, automatización y desarrollo ágil Scrum/Kanban',
          'Evaluaciones de hacking ético, auditorías internas y planificación estratégica',
          'Redundancia de red, monitoreo continuo de telecomunicaciones',
        ],
      },
      {
        title: 'Estrategia, Talento y PNL',
        items: [
          'Análisis FODA y Benchmarking competitivo',
          'Desarrollo profesional, reconocimiento y recompensas',
          'Programación Neurolingüística (PNL) para comunicación y gestión del cambio',
          'Sostenibilidad, ciberseguridad e inteligencia artificial aplicada',
        ],
      },
    ],
  },
  {
    id: 'div-4',
    roman: 'iv',
    title: 'Gestión Integral de Proyectos',
    shortDesc: 'Planeación estratégica, PMO, tecnología, auditoría, telecomunicaciones y blockchain para trazabilidad de proyectos.',
    sectorFocus: 'Infraestructura, TI y Gobierno',
    startingPriceMxn: 48000,
    deliveryWindow: '6 a 24 semanas',
    subgroups: [
      {
        title: 'PMO, Tecnología y Cumplimiento',
        items: [
          'Planeación estratégica, cronogramas, presupuestos, riesgos y KPIs',
          'Desarrollo a medida, ERP/CRM, migración a la nube e infraestructura TI',
          'Evaluación de cumplimiento normativo (ISO, CMMI, ITIL) y auditoría financiera',
        ],
      },
      {
        title: 'Telecomunicaciones, Talento y PNL',
        items: [
          'Diseño de redes, optimización de ancho de banda y servicios VoIP',
          'Equipos de alto rendimiento, PNL aplicada y resolución de conflictos',
          'Gobernanza ágil (Scrum, Kanban, SAFe), IA y Blockchain para trazabilidad',
        ],
      },
    ],
  },
  {
    id: 'div-5',
    roman: 'v',
    title: 'Ingeniería y Automatización de Procesos',
    shortDesc: 'Modelado BPMN/SIPOC/VSM, Lean Six Sigma, RPA con UiPath/Power Automate y tableros ejecutivos de KPIs.',
    sectorFocus: 'Operaciones, Manufactura y Servicios',
    startingPriceMxn: 38000,
    deliveryWindow: '4 a 12 semanas',
    subgroups: [
      {
        title: 'Gestión, Mejora Continua e Innovación',
        items: [
          'Mapeo, modelado (BPMN, SIPOC, VSM) y rediseño de procesos operativos',
          'Lean y Six Sigma, análisis de cuellos de botella y auditoría interna',
          'Prototipado de flujos disruptivos e integración de IA, IoT y Blockchain',
        ],
      },
      {
        title: 'Automatización RPA y Analítica',
        items: [
          'Automatización con Power Automate, UiPath e integración entre plataformas',
          'Dashboards de monitoreo, gestión documental y cumplimiento ISO',
          'Simulaciones de procesos para capacitación y reingeniería',
        ],
      },
    ],
  },
  {
    id: 'div-6',
    roman: 'vi',
    title: 'Auditoría Corporativa, Tecnológica y Especializada',
    shortDesc: 'Auditorías internas, externas, financieras, de sistemas TI, ciberseguridad ISO 27001, cumplimiento GDPR/HIPAA/PCI-DSS, ambiental y legal.',
    sectorFocus: 'Finanzas, Salud, Gobierno e Industria',
    startingPriceMxn: 45000,
    deliveryWindow: '3 a 8 semanas',
    subgroups: [
      {
        title: 'Auditoría General, Tecnológica y de Procesos',
        items: [
          'Auditoría interna, externa, financiera y operativa',
          'Auditoría de sistemas de información, infraestructura TI y ciberseguridad ISO 27001',
          'Cumplimiento GDPR, HIPAA, PCI-DSS, ISO 9001 y Six Sigma',
        ],
      },
      {
        title: 'Auditoría Estratégica, Talento y Especializada',
        items: [
          'Auditoría de proyectos, cumplimiento de objetivos e innovación',
          'Auditoría académica, de talento humano y validación de competencias',
          'Auditoría ambiental, legal e innovación digital',
        ],
      },
    ],
  },
  {
    id: 'div-7',
    roman: 'vii',
    title: 'Jaqueo Ético y Ciberseguridad Avanzada',
    shortDesc: 'Pentesting, ejercicios Red/Blue/Purple Team, monitoreo SOC 24/7, protección Cloud (AWS/Azure/GCP) y seguridad industrial SCADA/OT.',
    sectorFocus: 'Banca, Telecom, Industria y Gobierno',
    startingPriceMxn: 55000,
    deliveryWindow: '2 a 10 semanas',
    subgroups: [
      {
        title: 'Hacking Ético y Ejercicios Adversarios',
        items: [
          'Pentesting en sistemas, redes, aplicaciones web y móviles',
          'Análisis automatizado y manual de vulnerabilidades e ingeniería social',
          'Ejercicios Red Team / Blue Team / Purple Team y auditoría de credenciales',
        ],
      },
      {
        title: 'Seguridad Informática, SOC y Cumplimiento',
        items: [
          'Centro de Operaciones de Seguridad (SOC), gestión de incidentes y análisis forense',
          'Seguridad en redes (Firewalls, VPN, IDS/IPS) y nube (AWS, Azure, Google Cloud)',
          'Cifrado SSL/TLS, auditoría IoT, SCADA/OT y certificaciones CEH / OSCP / CompTIA Security+',
        ],
      },
    ],
  },
  {
    id: 'div-8',
    roman: 'viii',
    title: 'Mejora e Innovación Disruptiva',
    shortDesc: 'Laboratorios de innovación educativa con IA/VR/AR, metodologías Lean/Kaizen/Six Sigma y gestión de propiedad intelectual.',
    sectorFocus: 'Educación, Corporativos y Centros I+D',
    startingPriceMxn: 36000,
    deliveryWindow: '4 a 14 semanas',
    subgroups: [
      {
        title: 'Mejora Continua e Innovación Educativa',
        items: [
          'Diagnóstico de procesos, Kaizen, Lean y Six Sigma con KPIs',
          'Experiencias educativas con IA, Realidad Virtual (VR), Realidad Aumentada (AR) y gamificación',
          'Laboratorios de innovación educativa y pensamiento crítico',
        ],
      },
      {
        title: 'Innovación Tecnológica y Estratégica',
        items: [
          'Evaluación de madurez digital y portafolios de innovación',
          'Hackathons, ideatones, bootcamps y aceleración de proyectos',
          'Gestión de patentes y marcas',
        ],
      },
    ],
  },
  {
    id: 'div-9',
    roman: 'ix',
    title: 'Soluciones Tecnológicas a la Medida (Fábrica de Software)',
    shortDesc: 'Ingeniería full-stack web, móvil (Android/iOS) y escritorio, microservicios en nube, DevOps CI/CD, QA Automation y Secure Coding OWASP.',
    sectorFocus: 'Empresas en Escalamiento y Sector Público',
    startingPriceMxn: 75000,
    deliveryWindow: '6 a 20 semanas',
    subgroups: [
      {
        title: 'Arquitectura, Cloud y Desarrollo',
        items: [
          'Aplicaciones web, móviles (Android/iOS) y escritorio con APIs y microservicios',
          'Bases de datos relacionales/no relacionales y despliegue en AWS, Azure y GCP',
          'Desarrollo con IA, IoT, Blockchain, DevOps y CI/CD',
        ],
      },
      {
        title: 'Calidad QA, Seguridad OWASP y UX/UI',
        items: [
          'Pruebas unitarias, integración, estrés y QA Automation',
          'Secure Coding, auditoría de código fuente y estándares OWASP',
          'Prototipado UX/UI (Figma/Adobe XD), soporte evolutivo y migración legacy',
        ],
      },
    ],
  },
  {
    id: 'div-10',
    roman: 'x',
    title: 'Comercialización y Mantenimiento de Software y Hardware',
    shortDesc: 'Venta y soporte integral de celulares, tablets, iPad, laptops, PCs, servidores, NAS, redes, virtualización VMware/Hyper-V y videovigilancia.',
    sectorFocus: 'Empresas, Escuelas, Oficinas y Hogar Ejecutivo',
    startingPriceMxn: 14500,
    deliveryWindow: 'Entrega 24 a 72 hrs',
    subgroups: [
      {
        title: 'Comercialización de Equipos y Software',
        items: [
          'Equipos nuevos y reacondicionados: celulares, tablets, iPads, laptops, PCs, servidores y NAS',
          'Componentes internos (SSD, RAM, GPU, tarjetas madre) y periféricos empresariales',
          'Software comercial, antivirus, firewalls y soluciones SaaS',
        ],
      },
      {
        title: 'Mantenimiento, Virtualización y Seguridad Física',
        items: [
          'Diagnóstico físico, reparación de equipos móviles, mantenimiento preventivo y respaldo',
          'Entornos híbridos, virtualización (VMware, Hyper-V) y videovigilancia digital',
          'Reciclaje y disposición segura de equipos obsoletos',
        ],
      },
    ],
  },
  {
    id: 'div-11',
    roman: 'xi',
    title: 'Licenciamiento Corporativo y Gubernamental',
    shortDesc: 'Licencias originales Windows, Microsoft 365, Office, Adobe Creative Cloud, SAP S/4HANA, GRP gubernamental, AutoCAD, MATLAB y SQL Server.',
    sectorFocus: 'Corporativos, Universidades y Gobierno',
    startingPriceMxn: 9800,
    deliveryWindow: 'Activación inmediata',
    subgroups: [
      {
        title: 'Comercialización de Licencias Originales',
        items: [
          'Microsoft Windows (Home, Pro, Enterprise) y Microsoft Office (365, LTSC, Professional)',
          'Adobe Creative Cloud, SAP (ERP, Business One, S/4HANA) y sistemas GRP gubernamentales',
          'Software educativo (AutoCAD, MATLAB, SPSS) y antivirus (Kaspersky, ESET, Bitdefender)',
        ],
      },
      {
        title: 'Administración y Cumplimiento Empresarial',
        items: [
          'Licenciamiento por volumen, OEM, Retail y suscripciones SaaS',
          'Integración con Active Directory, auditoría de licencias y optimización de costos',
          'Soporte en licencias de servidores y bases de datos (SQL Server, Oracle)',
        ],
      },
    ],
  },
  {
    id: 'div-12',
    roman: 'xii',
    title: 'Investigación y Desarrollo (I+D) Global',
    shortDesc: 'Investigación aplicada multisectorial (Salud, Agroindustria, Manufactura, Software, Educación, Energía) e inteligencia de mercado internacional.',
    sectorFocus: 'Industria, Centros Científicos y Corporativos',
    startingPriceMxn: 62000,
    deliveryWindow: '8 a 24 semanas',
    subgroups: [
      {
        title: 'I+D Aplicada y Mercado Global',
        items: [
          'Proyectos de investigación aplicada, prototipado y gestión de propiedad intelectual',
          'Evaluación de entornos regulatorios internacionales y expansión global',
          'Alianzas universidad-empresa, Open Innovation y gestión de subvenciones (KPIs, ROI, TRL)',
        ],
      },
      {
        title: 'Sectores Especializados',
        items: [
          'Salud y farmacéutica (dispositivos médicos, ensayos) y Agroindustria (biotecnología)',
          'Manufactura (robótica, materiales sostenibles) y Energía (renovables, economía circular)',
          'Big Data, analítica avanzada e innovación verde',
        ],
      },
    ],
  },
  {
    id: 'div-13',
    roman: 'xiii',
    title: 'Plan de Carrera Individual y Empresarial',
    shortDesc: 'Rutas vocacionales personalizadas, academias corporativas, planes de sucesión, evaluación 360° e intraemprendimiento.',
    sectorFocus: 'Ejecutivos, Profesionistas y Recursos Humanos',
    startingPriceMxn: 16500,
    deliveryWindow: '2 a 10 semanas',
    subgroups: [
      {
        title: 'Desarrollo Individual y Coaching',
        items: [
          'Diagnóstico vocacional, rutas de aprendizaje y portafolio profesional',
          'Planes de certificación (Microsoft, Adobe, PMI) y transición laboral',
          'Inteligencia emocional, PNL y coaching ejecutivo',
        ],
      },
      {
        title: 'Desarrollo Empresarial y Academias LMS',
        items: [
          'Planes de carrera por puesto, mapeo de talento, sucesión y retención',
          'Integración LMS/e-learning, evaluación 360° y auditoría de productividad',
          'Movilidad internacional, diversidad e inclusión y gamificación del talento',
        ],
      },
    ],
  },
  {
    id: 'div-14',
    roman: 'xiv',
    title: 'Evaluaciones Psicológicas Individuales y Empresariales',
    shortDesc: 'Evaluaciones clínicas, educativas y organizacionales conforme a la NOM-035-STPS, psicometría de selección, clima laboral y acompañamiento.',
    sectorFocus: 'Clínicas, Colegios y Empresas en México',
    startingPriceMxn: 12000,
    deliveryWindow: '1 a 4 semanas',
    subgroups: [
      {
        title: 'Evaluaciones Individuales / Clínicas / Educativas',
        items: [
          'Evaluación clínica (ansiedad, estrés, personalidad MMPI/16PF/Big Five, WAIS/WISC/Raven)',
          'Evaluación neuropsicológica, trastornos del sueño, trauma y resiliencia',
          'Diagnóstico educativo, estilos de aprendizaje y orientación vocacional',
        ],
      },
      {
        title: 'Evaluaciones Empresariales y NOM-035-STPS',
        items: [
          'Psicometría para selección de personal, integridad y compatibilidad de puesto',
          'Evaluación de clima laboral, cultura organizacional y cohesión grupal',
          'Evaluación de riesgos psicosociales, burnout, mobbing y cumplimiento NOM-035-STPS',
        ],
      },
    ],
  },
];

export const paymentSchemes = [
  'Pago Único SPEI / Transferencia Bancaria (Facturación Inmediata CFDI 4.0)',
  'Tarjeta Corporativa / Crédito 3, 6 o 12 Meses Sin Intereses',
  'Suscripción SaaS Mensual / Anual Renovación Automática',
  'Esquema por Hitos de Entrega (30% Anticipo · 40% Avance · 30% Liberación)',
  'Financiamiento Corporativo JJM (12 a 24 Meses)',
  'Convenio Institucional / Sector Público / Fundación con Causa',
];

export const analyticalToolsConnectors = [
  { name: 'Google Analytics 4', category: 'Tráfico Web & Conversiones', status: 'Conectado', syncLatency: '12 s' },
  { name: 'Facebook Insights / Meta Suite', category: 'Alcance, ERR & Pauta', status: 'Conectado', syncLatency: '18 s' },
  { name: 'Hootsuite Enterprise', category: 'Publicación Multired 33', status: 'Conectado', syncLatency: '24 s' },
  { name: 'LinkedIn Campaign Manager', category: 'Leads B2B & CPC', status: 'Conectado', syncLatency: '15 s' },
  { name: 'YouTube Studio Analytics', category: 'Retención & Video', status: 'Conectado', syncLatency: '30 s' },
  { name: 'TikTok Business Analytics', category: 'Tendencias & Hashtags', status: 'Conectado', syncLatency: '21 s' },
  { name: 'Bitly Enterprise Tracking', category: 'Trazabilidad de URLs', status: 'Conectado', syncLatency: '8 s' },
  { name: 'Sprout Social Listening', category: 'Menciones & Reputación', status: 'Conectado', syncLatency: '19 s' },
  { name: 'HubSpot CRM Attribution', category: 'Embudo de Ventas & ROI', status: 'Conectado', syncLatency: '14 s' },
  { name: 'Semrush Brand Monitor', category: 'Benchmarking Competitivo', status: 'Conectado', syncLatency: '45 s' },
  { name: 'Brandwatch Sentiment AI', category: 'Sentimiento por Causa', status: 'Conectado', syncLatency: '22 s' },
];

export const strategic16MetricsSummary = [
  { id: 1, name: 'Impresiones Totales', formula: 'Suma de apariciones en feed', value: '684,575', delta: '+14.8%', alert: 'Óptimo · Sin saturación de audiencia' },
  { id: 2, name: 'Alcance Único', formula: 'Personas únicas impactadas en mapa', value: '503,180', delta: '+12.1%', alert: 'Expansión alta en CDMX, EdoMex y Jalisco' },
  { id: 3, name: 'Crecimiento Seguidores y Demografía', formula: 'Nuevos seg. por segmento/edad/ingreso', value: '+2,845', delta: '+9.4%', alert: '42% Empresarios · 28% Prof. Indep. · 18% Est. · 12% Gob.' },
  { id: 4, name: 'Menciones de Marca (Directas/Indirectas)', formula: 'Etiquetas + reseñas + imágenes', value: '1,420', delta: '+18.2%', alert: '912 directas · 508 indirectas · Credibilidad 94/100' },
  { id: 5, name: 'Desempeño de Hashtags', formula: 'Impresiones y nuevos seg. por hashtag', value: '194,200', delta: '+22.5%', alert: '#JJMInnovacion genera 31% de nuevos seguidores' },
  { id: 6, name: 'Hashtags Propios de Marca', formula: 'Contenido generado por comunidad (UGC)', value: '4,180', delta: '+16.0%', alert: '#TecnologiaConCausa #IncubadorasITN tendencia activa' },
  { id: 7, name: 'Métricas de Participación (ERR)', formula: '(Participación total / Alcance) × 100', value: '8.42%', delta: '+1.9%', alert: 'Alineado a causas: Discapacidad, Adultos Mayores, Niñez' },
  { id: 8, name: 'Métricas de Conversión', formula: 'Compras + Descargas + Demos + Webinars', value: '1,284', delta: '+21.3%', alert: '326 prospectos CRM calificados vía embudo' },
  { id: 9, name: 'Tasa de Conversión & CTR', formula: 'Conv./Clics × 100 | Clics/Imp. × 100', value: '4.20% · 2.15%', delta: '+0.6%', alert: 'CTR saludable; 2 creatividades marcadas para ajuste' },
  { id: 10, name: 'Costo por Conversión (CPC)', formula: 'Costo total campaña / Conversiones', value: '$46.50 MXN', delta: '-8.4%', alert: 'ROI 5.4:1 (supera estándar de mercado 5:1)' },
  { id: 11, name: 'Costo por Mil (CPM)', formula: '(Gasto anuncios / Impresiones) × 1000', value: '$38.20 MXN', delta: '-5.1%', alert: 'Por debajo del promedio estacional del sector TI' },
  { id: 12, name: 'Tasa de Rebote (Web & Social)', formula: 'Salidas sin acción / Sesiones totales', value: '24.8%', delta: '-3.2%', alert: 'Tráfico de redes sociales rebota 11% menos que display' },
  { id: 13, name: 'Reseñas y Testimonios', formula: 'Evaluación cualitativa y recuperación', value: '4.8 / 5.0', delta: '+0.2', alert: '94% gratitud · 6 casos negativos convertidos en leales' },
  { id: 14, name: 'Calificación de Satisfacción (CSAT)', formula: 'Promedio ponderado por periodo', value: '93.6%', delta: '+2.4%', alert: 'Seguimiento Diario, Semanal, Quincenal, Mensual, Anual' },
  { id: 15, name: 'Puntaje de Lealtad (NPS)', formula: 'Escala 1 a 10 de recomendación', value: '82 NPS', delta: '+5 pts', alert: '86% Promotores (9-10) · 10% Pasivos · 4% Detractores' },
  { id: 16, name: 'Tasa de Respuesta por Colaborador', formula: 'Respuestas dentro de SLA / Total', value: '98.4%', delta: '+1.8%', alert: 'SLA < 60s vía IA + Equipo U-01 a U-07 auditado' },
];

export const comparisonPeriods: Record<string, { label: string; reachMult: number; convMult: number; errDelta: string; cpcMxn: string; cpmMxn: string }> = {
  diario: { label: 'Diario (24 h)', reachMult: 0.04, convMult: 0.04, errDelta: '+0.4%', cpcMxn: '$44.20', cpmMxn: '$36.80' },
  semanal: { label: 'Semanal (7 d)', reachMult: 0.25, convMult: 0.24, errDelta: '+1.1%', cpcMxn: '$45.90', cpmMxn: '$37.40' },
  quincenal: { label: 'Quincenal (15 d)', reachMult: 0.52, convMult: 0.50, errDelta: '+1.5%', cpcMxn: '$46.10', cpmMxn: '$37.90' },
  mensual: { label: 'Mensual (30 d)', reachMult: 1.0, convMult: 1.0, errDelta: '+1.9%', cpcMxn: '$46.50', cpmMxn: '$38.20' },
  bimestral: { label: 'Bimestral (60 d)', reachMult: 1.95, convMult: 2.04, errDelta: '+2.3%', cpcMxn: '$45.10', cpmMxn: '$37.10' },
  trimestral: { label: 'Trimestral (90 d)', reachMult: 2.88, convMult: 3.12, errDelta: '+2.8%', cpcMxn: '$43.80', cpmMxn: '$36.50' },
  semestral: { label: 'Semestral (6 m)', reachMult: 5.7, convMult: 6.25, errDelta: '+3.4%', cpcMxn: '$42.40', cpmMxn: '$35.20' },
  anual: { label: 'Anual (12 m)', reachMult: 11.4, convMult: 12.8, errDelta: '+4.6%', cpcMxn: '$39.90', cpmMxn: '$33.90' },
};
