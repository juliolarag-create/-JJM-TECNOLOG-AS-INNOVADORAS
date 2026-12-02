import React, { useMemo, useState } from 'react';
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Calculator,
  CheckCircle2,
  Printer,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldCheck,
  Users,
  KeyRound,
  FileText,
  Building2,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { corporateDivisions, paymentSchemes } from '../data/jjmCatalog';
import type {
  CartLineItem,
  CfdiFiscalData,
  ConsultantRoleLine,
  ConsultingConfig,
  LicenseConfig,
  ServiceOrder,
} from '../types';

interface ShoppingCartCheckoutProps {
  cart: CartLineItem[];
  onAddCartItem: (item: Omit<CartLineItem, 'id'>) => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onOpenJulioLara: (service?: { division: string; service: string; priceMxn: number }) => void;
}

type CatalogFilter = 'todas' | 'consultoria' | 'software' | 'seguridad' | 'hardware' | 'talento';
type ScopeTier = 'estandar' | 'corporativo' | 'publico';
type DeliveryUrgency = 'estandar' | 'acelerada';

const FILTER_GROUPS: { id: CatalogFilter; label: string; divIds: string[] }[] = [
  { id: 'todas', label: 'Todas las Divisiones (14)', divIds: [] },
  { id: 'consultoria', label: 'Consultoría, ISO e ITN', divIds: ['div-1', 'div-2', 'div-3', 'div-4'] },
  { id: 'software', label: 'Software, RPA e I+D', divIds: ['div-5', 'div-8', 'div-9', 'div-12'] },
  { id: 'seguridad', label: 'Auditoría y Ciberseguridad', divIds: ['div-6', 'div-7'] },
  { id: 'hardware', label: 'Hardware y Licencias', divIds: ['div-10', 'div-11'] },
  { id: 'talento', label: 'Carrera y NOM-035', divIds: ['div-13', 'div-14'] },
];

const ORG_SIZES: ConsultingConfig['orgSize'][] = [
  'Micro (1-10)',
  'Pequeña (11-50)',
  'Mediana (51-250)',
  'Corporativo (251-1000+)',
  'Sector Público / Multisede',
];

const ENGAGEMENT_TYPES: ConsultingConfig['engagementType'][] = [
  'Diagnóstico Empresarial',
  'Consultoría e Implementación',
  'Diagnóstico + Consultoría Integral',
];

const LICENSE_TYPES: {
  type: LicenseConfig['licenseType'];
  unitBaseMxn: number;
  desc: string;
}[] = [
  { type: 'Suscripción Anual SaaS', unitBaseMxn: 2450, desc: 'Cloud actualizado + consola central' },
  { type: 'Perpetua / OEM', unitBaseMxn: 3900, desc: 'Licencia permanente por dispositivo' },
  { type: 'Corporativo por Volumen', unitBaseMxn: 3150, desc: 'Active Directory + LTSC Enterprise' },
  { type: 'Educativo / Gobierno', unitBaseMxn: 1650, desc: 'Convenio institucional preferencial' },
];

const SAT_REGIMENES_RECEPTOR = [
  '601 - General de Ley Personas Morales',
  '612 - Personas Físicas con Actividades Empresariales y Profesionales',
  '626 - Régimen Simplificado de Confianza (RESICO)',
  '603 - Personas Morales con Fines no Lucrativos',
  '616 - Sin obligaciones fiscales',
  '605 - Sueldos y Salarios e Ingresos Asimilados a Salarios',
];

const SAT_USOS_CFDI = [
  'G03 - Gastos en general',
  'I04 - Equipo de cómputo y accesorios',
  'I08 - Otra maquinaria y equipo',
  'G01 - Adquisición de mercancías',
  'S01 - Sin efectos fiscales',
  'CP01 - Pagos',
];

const SAT_FORMAS_PAGO = [
  '03 - Transferencia electrónica de fondos',
  '04 - Tarjeta de crédito',
  '28 - Tarjeta de débito',
  '01 - Efectivo',
  '99 - Por definir',
];

function detectServiceKind(divisionId: string, serviceName: string): 'consultoria' | 'licencia' | 'solucion' {
  const lower = serviceName.toLowerCase();
  if (
    divisionId === 'div-11' ||
    lower.includes('licenc') ||
    lower.includes('microsoft') ||
    lower.includes('office') ||
    lower.includes('adobe') ||
    lower.includes('sap') ||
    lower.includes('antivirus') ||
    lower.includes('saas') ||
    lower.includes('autocad') ||
    lower.includes('sql server')
  ) {
    return 'licencia';
  }
  if (
    ['div-1', 'div-2', 'div-3', 'div-4', 'div-5', 'div-6', 'div-7', 'div-8', 'div-13', 'div-14'].includes(
      divisionId
    ) ||
    lower.includes('iso') ||
    lower.includes('cmmi') ||
    lower.includes('scrum') ||
    lower.includes('pmi') ||
    lower.includes('consultor') ||
    lower.includes('diagnóstico') ||
    lower.includes('auditor') ||
    lower.includes('nom-035') ||
    lower.includes('capacitación')
  ) {
    return 'consultoria';
  }
  return 'solucion';
}

function getSatProdServCode(kind: 'consultoria' | 'licencia' | 'solucion', divisionId: string): string {
  if (kind === 'licencia') return '43232200';
  if (divisionId === 'div-10') return '43211500';
  if (divisionId === 'div-9') return '81111500';
  if (divisionId === 'div-7' || divisionId === 'div-6') return '81111800';
  if (divisionId === 'div-2' || divisionId === 'div-13') return '86132000';
  return '80101500';
}

function buildRecommendedConsultants(
  orgSize: ConsultingConfig['orgSize'],
  engagementType: ConsultingConfig['engagementType']
): ConsultantRoleLine[] {
  const sizeFactor =
    orgSize === 'Micro (1-10)'
      ? 0.55
      : orgSize === 'Pequeña (11-50)'
      ? 1.0
      : orgSize === 'Mediana (51-250)'
      ? 1.65
      : orgSize === 'Corporativo (251-1000+)'
      ? 2.6
      : 3.1;

  const modeFactor =
    engagementType === 'Diagnóstico Empresarial'
      ? 0.4
      : engagementType === 'Consultoría e Implementación'
      ? 1.0
      : 1.3;

  const scale = sizeFactor * modeFactor;
  const r = (n: number) => Math.max(4, Math.round(n / 2) * 2);

  return [
    {
      role: 'Auditor Líder / Director Certificado',
      count: orgSize === 'Corporativo (251-1000+)' || orgSize === 'Sector Público / Multisede' ? 2 : 1,
      hoursPerConsultant: r(12 * scale),
      hourlyRateMxn: 1850,
    },
    {
      role: 'Consultor Senior Especialista (ISO / TI)',
      count:
        orgSize === 'Micro (1-10)'
          ? 1
          : orgSize === 'Pequeña (11-50)'
          ? 1
          : orgSize === 'Mediana (51-250)'
          ? 2
          : 3,
      hoursPerConsultant: r(24 * scale),
      hourlyRateMxn: 1350,
    },
    {
      role: 'Analista de Procesos & Documentación',
      count: orgSize === 'Micro (1-10)' ? 0 : orgSize === 'Pequeña (11-50)' ? 1 : 2,
      hoursPerConsultant: r(20 * scale),
      hourlyRateMxn: 850,
    },
    {
      role: 'Facilitador / Capacitador Normativo',
      count: engagementType === 'Diagnóstico Empresarial' ? 0 : orgSize === 'Corporativo (251-1000+)' ? 2 : 1,
      hoursPerConsultant: r(16 * scale),
      hourlyRateMxn: 950,
    },
  ];
}

function computeConsultantsTotal(consultants: ConsultantRoleLine[]) {
  const totalHeadcount = consultants.reduce((acc, c) => acc + c.count, 0);
  const totalHours = consultants.reduce((acc, c) => acc + c.count * c.hoursPerConsultant, 0);
  const totalCost = consultants.reduce(
    (acc, c) => acc + c.count * c.hoursPerConsultant * c.hourlyRateMxn,
    0
  );
  return { totalHeadcount, totalHours, totalCost };
}

function computeLicenseUnitAndTotal(config: LicenseConfig) {
  const meta = LICENSE_TYPES.find((l) => l.type === config.licenseType) || LICENSE_TYPES[0];
  const volumeDiscountPct =
    config.quantity >= 200 ? 18 : config.quantity >= 50 ? 12 : config.quantity >= 10 ? 6 : 0;
  const termFactor = config.termMonths === 36 ? 2.7 : config.termMonths === 24 ? 1.9 : 1.0;
  const slaExtra = config.supportSla24x7 ? 280 : 0;
  const rawPerSeat = (meta.unitBaseMxn * termFactor + slaExtra) * (1 - volumeDiscountPct / 100);
  const unitPerSeatMxn = Math.round(rawPerSeat);
  const totalMxn = unitPerSeatMxn * config.quantity;
  return { unitPerSeatMxn, totalMxn, volumeDiscountPct };
}

export const ShoppingCartCheckout: React.FC<ShoppingCartCheckoutProps> = ({
  cart,
  onAddCartItem,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOpenJulioLara,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<CatalogFilter>('todas');
  const [focusedDivisionId, setFocusedDivisionId] = useState<string>('div-2'); // Starts highlighting ISO 9000 / Certificaciones!

  // Active service workbench (allows configuring Consulting/Diagnostic or Licenses before adding)
  const [workbenchDivisionId, setWorkbenchDivisionId] = useState<string>('div-2');
  const [workbenchService, setWorkbenchService] = useState<string>(
    corporateDivisions[1].subgroups[0].items[0]
  );
  const [workbenchMode, setWorkbenchMode] = useState<'consultoria' | 'licencia' | 'solucion'>('consultoria');

  // Consulting / Diagnostic real-time state
  const [engagementType, setEngagementType] = useState<ConsultingConfig['engagementType']>(
    'Diagnóstico + Consultoría Integral'
  );
  const [orgSize, setOrgSize] = useState<ConsultingConfig['orgSize']>('Mediana (51-250)');
  const [consultants, setConsultants] = useState<ConsultantRoleLine[]>(() =>
    buildRecommendedConsultants('Mediana (51-250)', 'Diagnóstico + Consultoría Integral')
  );

  // License real-time state
  const [licenseType, setLicenseType] = useState<LicenseConfig['licenseType']>('Suscripción Anual SaaS');
  const [licenseQty, setLicenseQty] = useState<number>(25);
  const [licenseTerm, setLicenseTerm] = useState<12 | 24 | 36>(12);
  const [licenseSla, setLicenseSla] = useState<boolean>(true);

  // Checkout & Quote Simulation Parameters
  const [actionMode, setActionMode] = useState<'contratar' | 'cotizar'>('contratar');
  const [scopeTier, setScopeTier] = useState<ScopeTier>('estandar');
  const [urgency, setUrgency] = useState<DeliveryUrgency>('estandar');
  const [includeIva, setIncludeIva] = useState(true);
  const [selectedScheme, setSelectedScheme] = useState(paymentSchemes[0]);

  // SHCP CFDI 4.0 Fiscal State (supports Persona Física con Actividad Empresarial)
  const [enableCfdi, setEnableCfdi] = useState<boolean>(true);
  const [emitterType, setEmitterType] = useState<CfdiFiscalData['emitterType']>(
    'Persona Física con Actividad Empresarial (612)'
  );
  const [emitterRfc, setEmitterRfc] = useState('LAGJ820514JJ8');
  const [emitterName, setEmitterName] = useState('JULIO LARA GONZALEZ');
  const [emitterCp, setEmitterCp] = useState('06600');
  const [receptorRfc, setReceptorRfc] = useState('EMP210315AB4');
  const [receptorName, setReceptorName] = useState('');
  const [receptorCp, setReceptorCp] = useState('06600');
  const [receptorRegimen, setReceptorRegimen] = useState(SAT_REGIMENES_RECEPTOR[0]);
  const [usoCfdi, setUsoCfdi] = useState(SAT_USOS_CFDI[0]);
  const [formaPago, setFormaPago] = useState(SAT_FORMAS_PAGO[0]);
  const [metodoPago, setMetodoPago] = useState<'PUE' | 'PPD'>('PUE');
  const [applyRetentions, setApplyRetentions] = useState<boolean>(true);

  // Client contact & submission state
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [company, setCompany] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ServiceOrder | null>(null);

  // Instant AI opinion
  const [aiOpinion, setAiOpinion] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const filteredDivisions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filterObj = FILTER_GROUPS.find((f) => f.id === activeFilter);
    return corporateDivisions.filter((div) => {
      if (filterObj && filterObj.divIds.length > 0 && !filterObj.divIds.includes(div.id)) {
        return false;
      }
      if (!q) return true;
      return (
        div.title.toLowerCase().includes(q) ||
        div.shortDesc.toLowerCase().includes(q) ||
        div.subgroups.some(
          (sg) =>
            sg.title.toLowerCase().includes(q) ||
            sg.items.some((it) => it.toLowerCase().includes(q))
        )
      );
    });
  }, [searchQuery, activeFilter]);

  const activeWorkbenchDivision = useMemo(
    () => corporateDivisions.find((d) => d.id === workbenchDivisionId) || corporateDivisions[1],
    [workbenchDivisionId]
  );

  const consultingSummary = useMemo(() => computeConsultantsTotal(consultants), [consultants]);
  const licenseSummary = useMemo(
    () =>
      computeLicenseUnitAndTotal({
        licenseType,
        quantity: licenseQty,
        termMonths: licenseTerm,
        supportSla24x7: licenseSla,
      }),
    [licenseType, licenseQty, licenseTerm, licenseSla]
  );

  // Real-time handlers to regenerate consultant structure when OrgSize or EngagementType changes
  const handleSelectOrgSize = (newSize: ConsultingConfig['orgSize']) => {
    setOrgSize(newSize);
    setConsultants(buildRecommendedConsultants(newSize, engagementType));
  };

  const handleSelectEngagementType = (newType: ConsultingConfig['engagementType']) => {
    setEngagementType(newType);
    setConsultants(buildRecommendedConsultants(orgSize, newType));
  };

  const handleUpdateConsultantField = (
    idx: number,
    field: 'count' | 'hoursPerConsultant' | 'hourlyRateMxn',
    val: number
  ) => {
    const clean = Math.max(0, Number.isFinite(val) ? Math.round(val) : 0);
    setConsultants((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: clean } : c)));
  };

  const handleSelectEmitterType = (newEmitter: CfdiFiscalData['emitterType']) => {
    setEmitterType(newEmitter);
    if (newEmitter === 'Persona Moral Régimen General (601)') {
      setEmitterRfc('JTI260101JJ8');
      setEmitterName('JJM TECNOLOGIAS INNOVADORAS SA DE CV');
      setApplyRetentions(false);
    } else if (newEmitter === 'RESICO Persona Física (626)') {
      setEmitterRfc('LAGJ820514JJ8');
      setEmitterName('JULIO LARA GONZALEZ');
      setApplyRetentions(receptorRegimen.startsWith('601') || receptorRegimen.startsWith('603'));
    } else {
      setEmitterRfc('LAGJ820514JJ8');
      setEmitterName('JULIO LARA GONZALEZ');
      setApplyRetentions(receptorRegimen.startsWith('601') || receptorRegimen.startsWith('603'));
    }
  };

  const handleSelectServiceInClassifier = (
    div: (typeof corporateDivisions)[number],
    serviceName: string
  ) => {
    const kind = detectServiceKind(div.id, serviceName);
    setWorkbenchDivisionId(div.id);
    setFocusedDivisionId(div.id);
    setWorkbenchService(serviceName);
    setWorkbenchMode(kind);
    setReceipt(null);
  };

  const handleQuickAddDirect = (div: (typeof corporateDivisions)[number], serviceName: string) => {
    const kind = detectServiceKind(div.id, serviceName);
    onAddCartItem({
      divisionId: div.id,
      division: `${div.roman}. ${div.title}`,
      service: serviceName,
      serviceKind: kind,
      unitPriceMxn: div.startingPriceMxn,
      quantity: 1,
      satProdServCode: getSatProdServCode(kind, div.id),
    });
    setReceipt(null);
  };

  const handleAddConfiguredToCart = () => {
    const div = activeWorkbenchDivision;
    if (workbenchMode === 'consultoria') {
      const price = Math.max(div.startingPriceMxn, consultingSummary.totalCost);
      onAddCartItem({
        divisionId: div.id,
        division: `${div.roman}. ${div.title}`,
        service: `${workbenchService} [${engagementType} · ${orgSize} · ${consultingSummary.totalHours} hrs-hombre]`,
        serviceKind: 'consultoria',
        unitPriceMxn: price,
        quantity: 1,
        satProdServCode: getSatProdServCode('consultoria', div.id),
        consultingConfig: {
          engagementType,
          orgSize,
          consultants: consultants.map((c) => ({ ...c })),
        },
      });
    } else if (workbenchMode === 'licencia') {
      onAddCartItem({
        divisionId: div.id,
        division: `${div.roman}. ${div.title}`,
        service: `${workbenchService} [${licenseType} · ${licenseQty} licencias · ${licenseTerm}m${
          licenseSla ? ' · SLA 24/7' : ''
        }]`,
        serviceKind: 'licencia',
        unitPriceMxn: licenseSummary.totalMxn,
        quantity: 1,
        satProdServCode: '43232200',
        licenseConfig: {
          licenseType,
          quantity: licenseQty,
          termMonths: licenseTerm,
          supportSla24x7: licenseSla,
        },
      });
    } else {
      onAddCartItem({
        divisionId: div.id,
        division: `${div.roman}. ${div.title}`,
        service: workbenchService,
        serviceKind: 'solucion',
        unitPriceMxn: div.startingPriceMxn,
        quantity: 1,
        satProdServCode: getSatProdServCode('solucion', div.id),
      });
    }
    setReceipt(null);
  };

  // Real-time financial & SHCP tax simulation (0ms)
  const simulation = useMemo(() => {
    const rawSubtotal = cart.reduce((acc, item) => acc + item.unitPriceMxn * item.quantity, 0);
    const totalUnits = cart.reduce((acc, item) => acc + item.quantity, 0);

    const autoMultiDiscountPct = cart.length >= 4 ? 10 : cart.length >= 2 ? 5 : 0;
    const scopeDiscountPct = scopeTier === 'publico' ? 12 : scopeTier === 'corporativo' ? 8 : 0;
    const totalDiscountPct = Math.min(20, autoMultiDiscountPct + scopeDiscountPct);

    const discountAmount = Math.round(rawSubtotal * (totalDiscountPct / 100));
    const afterDiscount = rawSubtotal - discountAmount;
    const urgencyFee = urgency === 'acelerada' ? Math.round(afterDiscount * 0.15) : 0;
    const netSubtotal = afterDiscount + urgencyFee;
    const ivaAmount = includeIva ? Math.round(netSubtotal * 0.16) : 0;

    // SHCP Retentions calculation when Persona Física (612 or 626) invoices Persona Moral (601 or 603)
    const isEmitterPf =
      emitterType.includes('612') || emitterType.includes('626');
    const isReceptorPm =
      receptorRegimen.startsWith('601') || receptorRegimen.startsWith('603');
    const shouldRetain = enableCfdi && applyRetentions && isEmitterPf && isReceptorPm;

    const isrRetentionPct = shouldRetain ? (emitterType.includes('626') ? 1.25 : 10) : 0;
    const ivaRetentionPct = shouldRetain && includeIva ? 10.6667 : 0;
    const isrRetentionMxn = shouldRetain ? Math.round(netSubtotal * (isrRetentionPct / 100)) : 0;
    const ivaRetentionMxn =
      shouldRetain && includeIva ? Math.round((ivaAmount * 2) / 3) : 0;

    const grandTotal = Math.max(0, netSubtotal + ivaAmount - isrRetentionMxn - ivaRetentionMxn);

    let paymentPreviewLabel = 'Pago único inmediato (CFDI 4.0)';
    let paymentPreviewValue = grandTotal;
    if (selectedScheme.includes('12 Meses')) {
      paymentPreviewLabel = '12 mensualidades sin intereses de';
      paymentPreviewValue = Math.round(grandTotal / 12);
    } else if (selectedScheme.includes('Suscripción')) {
      paymentPreviewLabel = 'Mensualidad estimada SaaS (12m)';
      paymentPreviewValue = Math.round(grandTotal / 12);
    } else if (selectedScheme.includes('Hitos')) {
      paymentPreviewLabel = 'Anticipo inicial del 30% (Hito 1)';
      paymentPreviewValue = Math.round(grandTotal * 0.3);
    } else if (selectedScheme.includes('Financiamiento')) {
      paymentPreviewLabel = 'Mensualidad financiamiento JJM (18m)';
      paymentPreviewValue = Math.round((grandTotal * 1.08) / 18);
    }

    const estimatedAnnualRoiMxn = Math.round(netSubtotal * 3.15);

    return {
      rawSubtotal,
      totalUnits,
      totalDiscountPct,
      discountAmount,
      urgencyFee,
      netSubtotal,
      ivaAmount,
      shouldRetain,
      isrRetentionPct,
      ivaRetentionPct,
      isrRetentionMxn,
      ivaRetentionMxn,
      grandTotal,
      paymentPreviewLabel,
      paymentPreviewValue,
      estimatedAnnualRoiMxn,
    };
  }, [
    cart,
    scopeTier,
    urgency,
    includeIva,
    selectedScheme,
    emitterType,
    receptorRegimen,
    enableCfdi,
    applyRetentions,
  ]);

  const handleSubmitOrderOrQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (cart.length === 0) {
      setErrorMsg('Agregue al menos un producto o servicio al carrito para generar la Orden de Servicio.');
      return;
    }
    if (!clientName.trim() || !clientEmail.trim()) {
      setErrorMsg('Complete su nombre completo y correo corporativo para generar la respuesta en tiempo real.');
      return;
    }
    if (enableCfdi) {
      if (!/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i.test(receptorRfc.trim())) {
        setErrorMsg('El RFC del receptor debe tener 12 caracteres (Persona Moral) o 13 caracteres (Persona Física).');
        return;
      }
      if (!/^\d{5}$/.test(receptorCp.trim())) {
        setErrorMsg('El Código Postal del domicilio fiscal del receptor debe ser de 5 dígitos (requisito CFDI 4.0 SHCP).');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: actionMode,
          clientName,
          clientEmail,
          company: company || receptorName || 'Cliente Corporativo',
          paymentScheme: selectedScheme,
          subtotalMxn: simulation.netSubtotal,
          discountMxn: simulation.discountAmount,
          ivaMxn: simulation.ivaAmount,
          isrRetentionMxn: simulation.isrRetentionMxn,
          ivaRetentionMxn: simulation.ivaRetentionMxn,
          simulatedTotalMxn: simulation.grandTotal,
          fiscalInvoice: enableCfdi
            ? {
                enabled: true,
                emitterType,
                emitterRfc: emitterRfc.toUpperCase(),
                emitterName: emitterName.toUpperCase(),
                emitterCp,
                receptorRfc: receptorRfc.toUpperCase(),
                receptorName: (receptorName || company || clientName).toUpperCase(),
                receptorCp,
                receptorRegimen,
                usoCfdi,
                formaPago,
                metodoPago,
                exportacion: '01 - No aplica',
                applyRetentions: simulation.shouldRetain,
                isrRetentionPct: simulation.isrRetentionPct,
                ivaRetentionPct: simulation.ivaRetentionPct,
              }
            : { enabled: false },
          items: cart.map((item) => {
            let details = '';
            if (item.consultingConfig) {
              const summary = computeConsultantsTotal(item.consultingConfig.consultants);
              details = `${item.consultingConfig.engagementType} · ${item.consultingConfig.orgSize} · ${summary.totalHeadcount} consultores / ${summary.totalHours} hrs-hombre`;
            } else if (item.licenseConfig) {
              details = `${item.licenseConfig.licenseType} · ${item.licenseConfig.quantity} licencias · ${item.licenseConfig.termMonths} meses`;
            }
            return {
              division: item.division,
              service: `${item.service}${item.quantity > 1 ? ` (x${item.quantity})` : ''}`,
              priceMxn: item.unitPriceMxn * item.quantity,
              details,
              satProdServCode: item.satProdServCode || '80101500',
            };
          }),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo generar la orden de servicio.');
      setReceipt(data.order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error de red al procesar la operación.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGetRealtimeAiBrief = async () => {
    if (cart.length === 0 || loadingAi) return;
    setLoadingAi(true);
    setAiOpinion(null);
    try {
      const summaryItems = cart.map((c) => `${c.service} ($${(c.unitPriceMxn * c.quantity).toLocaleString('es-MX')})`).join(', ');
      const res = await fetch('/api/ai/julio-lara', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Evalúa ejecutivamente esta Orden de Servicio: ${summaryItems}. Total neto con ajustes fiscales SHCP (${emitterType}): $${simulation.grandTotal.toLocaleString('es-MX')} MXN. Comenta brevemente sobre estructura de consultores/licencias, cumplimiento fiscal y ROI proyectado.`,
          history: [],
          vrStage: 'Orden de Servicio, Consultoría Hora-Hombre y CFDI 4.0',
        }),
      });
      const data = await res.json();
      if (res.ok && data.reply) {
        setAiOpinion(data.reply);
      } else {
        setAiOpinion(
          `Dictamen inmediato: Orden de Servicio estructurada con retorno anual proyectado de $${simulation.estimatedAnnualRoiMxn.toLocaleString('es-MX')} MXN y cumplimiento fiscal CFDI 4.0 bajo ${emitterType}.`
        );
      }
    } catch {
      setAiOpinion(
        `Dictamen inmediato: Retorno proyectado de $${simulation.estimatedAnnualRoiMxn.toLocaleString('es-MX')} MXN con trazabilidad en Orden de Servicio y CFDI 4.0.`
      );
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="bg-white text-[#111827] min-h-screen pb-24">
      {/* Institutional Navy Header */}
      <section className="bg-[#00355F] text-white border-b border-[#1A4A73]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-9 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A7C6ED]">
              <span>Ecosistema Interactivo JJM</span>
              <span aria-hidden="true">·</span>
              <span>Clasificador Integral · Hora-Hombre · Licenciamiento · Orden de Servicio CFDI 4.0 SHCP</span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight leading-tight">
              Carrito Corporativo, Simulador Hora-Hombre y Orden de Servicio CFDI 4.0
            </h1>
            <p className="text-sm text-[#E2E8F0] leading-relaxed">
              Clasifique cada producto o servicio de las 14 divisiones, configure diagnósticos o consultorías con estructura de consultores según el tamaño de su organización, ajuste licencias en tiempo real y emita su Orden de Servicio y factura CFDI 4.0 (incluyendo Persona Física con Actividad Empresarial).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 shrink-0 border border-[#7399C6]/40 bg-[#00223E] px-5 py-3.5">
            <div>
              <p className="text-[11px] text-[#A7C6ED]">Conceptos en Orden</p>
              <p className="text-xl font-bold font-mono-tabular text-white">{cart.length}</p>
            </div>
            <div className="h-8 w-px bg-[#1A4A73]" />
            <div>
              <p className="text-[11px] text-[#A7C6ED]">Total Neto Simulado</p>
              <p className="text-xl font-bold font-mono-tabular text-[#A7C6ED]">
                ${simulation.grandTotal.toLocaleString('es-MX')} MXN
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Single-Page 12-Column Workspace */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT 7 COLS: 14-Division Service Classifier + Live Consultant/License Workbench */}
        <div className="lg:col-span-7 space-y-6">
          {/* STEP 1: Live Specialized Configurator Workbench */}
          <div className="border border-[#00355F] bg-white">
            <div className="bg-[#F6F7F9] border-b border-[#DCE2E8] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#00355F]" />
                <div>
                  <p className="text-[11px] font-semibold text-[#00355F]">
                    Configurador en Tiempo Real · {activeWorkbenchDivision.roman}. {activeWorkbenchDivision.title}
                  </p>
                  <h2 className="font-editorial text-lg font-medium text-[#111827]">
                    {workbenchService}
                  </h2>
                </div>
              </div>

              <div className="flex items-center border border-[#CBD5E1] bg-white text-xs">
                <button
                  type="button"
                  onClick={() => setWorkbenchMode('consultoria')}
                  className={`px-3 py-1.5 font-semibold inline-flex items-center gap-1.5 ${
                    workbenchMode === 'consultoria'
                      ? 'bg-[#00355F] text-white'
                      : 'text-[#4B5563] hover:text-[#00355F]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Diagnóstico / Consultoría
                </button>
                <button
                  type="button"
                  onClick={() => setWorkbenchMode('licencia')}
                  className={`px-3 py-1.5 font-semibold inline-flex items-center gap-1.5 border-l border-[#CBD5E1] ${
                    workbenchMode === 'licencia'
                      ? 'bg-[#00355F] text-white'
                      : 'text-[#4B5563] hover:text-[#00355F]'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Licenciamiento
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* WORKBENCH MODE A: DIAGNÓSTICO / CONSULTORÍA & ESTRUCTURA DE CONSULTORES HORA-HOMBRE */}
              {workbenchMode === 'consultoria' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                        1. Modalidad de Servicio Requerida
                      </label>
                      <select
                        value={engagementType}
                        onChange={(e) =>
                          handleSelectEngagementType(e.target.value as ConsultingConfig['engagementType'])
                        }
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] bg-[#F6F7F9] focus:outline-none focus:border-[#00355F]"
                      >
                        {ENGAGEMENT_TYPES.map((et) => (
                          <option key={et} value={et}>
                            {et}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-[#4B5563] mt-1">
                        {engagementType === 'Diagnóstico Empresarial'
                          ? 'Levantamiento inicial, análisis de brechas normativas (GAP) y dictamen ejecutivo.'
                          : engagementType === 'Consultoría e Implementación'
                          ? 'Diseño documental, capacitación operativa, auditoría interna y puesta en marcha.'
                          : 'Diagnóstico integral + implementación completa hasta pre-certificación.'}
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                        2. Tamaño de la Organización (Propuesta Automática)
                      </label>
                      <select
                        value={orgSize}
                        onChange={(e) =>
                          handleSelectOrgSize(e.target.value as ConsultingConfig['orgSize'])
                        }
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] bg-[#F6F7F9] focus:outline-none focus:border-[#00355F]"
                      >
                        {ORG_SIZES.map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-[#4B5563] mt-1">
                        Ajusta automáticamente el equipo de consultores y horas-hombre recomendadas.
                      </p>
                    </div>
                  </div>

                  {/* Consultant Structure & Cost per Man-Hour Table */}
                  <div className="border border-[#DCE2E8]">
                    <div className="bg-[#F6F7F9] px-4 py-2.5 border-b border-[#DCE2E8] flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#00355F]">
                        3. Estructura Propuesta de Consultores y Costo Hora-Hombre (Editable en Vivo)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setConsultants(buildRecommendedConsultants(orgSize, engagementType))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00355F] hover:underline"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restablecer propuesta
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#E5E7EB] text-[11px] text-[#4B5563] bg-white">
                            <th className="py-2 px-3 font-semibold">Perfil del Consultor</th>
                            <th className="py-2 px-2 font-semibold text-center">Consultores</th>
                            <th className="py-2 px-2 font-semibold text-center">Hrs c/u</th>
                            <th className="py-2 px-2 font-semibold text-right">Costo Hora-Hombre</th>
                            <th className="py-2 px-3 font-semibold text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E7EB]">
                          {consultants.map((c, idx) => {
                            const lineSub = c.count * c.hoursPerConsultant * c.hourlyRateMxn;
                            return (
                              <tr key={c.role} className="bg-white hover:bg-[#F6F7F9]/60">
                                <td className="py-2.5 px-3 font-medium text-[#111827]">{c.role}</td>
                                <td className="py-2 px-2 text-center">
                                  <input
                                    type="number"
                                    min={0}
                                    max={25}
                                    aria-label={`Número de consultores para ${c.role}`}
                                    value={c.count}
                                    onChange={(e) =>
                                      handleUpdateConsultantField(idx, 'count', Number(e.target.value))
                                    }
                                    className="w-14 px-1.5 py-1 text-center font-mono-tabular border border-[#CBD5E1] bg-white"
                                  />
                                </td>
                                <td className="py-2 px-2 text-center">
                                  <input
                                    type="number"
                                    min={0}
                                    max={500}
                                    aria-label={`Horas por consultor para ${c.role}`}
                                    value={c.hoursPerConsultant}
                                    onChange={(e) =>
                                      handleUpdateConsultantField(
                                        idx,
                                        'hoursPerConsultant',
                                        Number(e.target.value)
                                      )
                                    }
                                    className="w-16 px-1.5 py-1 text-center font-mono-tabular border border-[#CBD5E1] bg-white"
                                  />
                                </td>
                                <td className="py-2 px-2 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <span className="text-[#4B5563]">$</span>
                                    <input
                                      type="number"
                                      min={250}
                                      step={50}
                                      aria-label={`Tarifa hora-hombre para ${c.role}`}
                                      value={c.hourlyRateMxn}
                                      onChange={(e) =>
                                        handleUpdateConsultantField(
                                          idx,
                                          'hourlyRateMxn',
                                          Number(e.target.value)
                                        )
                                      }
                                      className="w-20 px-1.5 py-1 text-right font-mono-tabular border border-[#CBD5E1] bg-white"
                                    />
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-[#00355F]">
                                  ${lineSub.toLocaleString('es-MX')}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="bg-[#00223E] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-4">
                        <span>
                          Equipo asignado:{' '}
                          <strong className="font-mono-tabular text-[#A7C6ED]">
                            {consultingSummary.totalHeadcount} consultores
                          </strong>
                        </span>
                        <span>
                          Carga total:{' '}
                          <strong className="font-mono-tabular text-[#A7C6ED]">
                            {consultingSummary.totalHours} horas-hombre
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-tabular text-base font-bold">
                          ${Math.max(activeWorkbenchDivision.startingPriceMxn, consultingSummary.totalCost).toLocaleString('es-MX')} MXN
                        </span>
                        <button
                          type="button"
                          onClick={handleAddConfiguredToCart}
                          className="px-4 py-2 bg-[#7399C6] text-[#00223E] hover:bg-[#A7C6ED] font-bold text-xs inline-flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Agregar a la Orden
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* WORKBENCH MODE B: LICENCIAMIENTO EN TIEMPO REAL */}
              {workbenchMode === 'licencia' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {LICENSE_TYPES.map((lt) => (
                      <button
                        key={lt.type}
                        type="button"
                        onClick={() => setLicenseType(lt.type)}
                        className={`p-3 text-left border transition-colors ${
                          licenseType === lt.type
                            ? 'border-[#00355F] bg-[#F6F7F9]'
                            : 'border-[#DCE2E8] bg-white hover:border-[#7399C6]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#00355F]">{lt.type}</span>
                          <span className="text-xs font-mono-tabular font-semibold text-[#111827]">
                            ${lt.unitBaseMxn.toLocaleString('es-MX')}/lic.
                          </span>
                        </div>
                        <p className="text-[11px] text-[#4B5563] mt-1">{lt.desc}</p>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-[#DCE2E8] p-4 bg-[#F6F7F9]">
                    <div>
                      <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                        Cantidad de Licencias
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={licenseQty}
                        onChange={(e) => setLicenseQty(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-3 py-2 text-sm font-mono-tabular font-bold border border-[#CBD5E1] bg-white"
                      />
                      <div className="flex flex-wrap gap-1 mt-2">
                        {[5, 25, 50, 100, 250].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setLicenseQty(preset)}
                            className={`px-2 py-0.5 text-[11px] font-mono-tabular border ${
                              licenseQty === preset
                                ? 'bg-[#00355F] text-white border-[#00355F]'
                                : 'bg-white text-[#4B5563] border-[#CBD5E1]'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                        Vigencia / Contrato
                      </label>
                      <select
                        value={licenseTerm}
                        onChange={(e) => setLicenseTerm(Number(e.target.value) as 12 | 24 | 36)}
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] bg-white"
                      >
                        <option value={12}>12 Meses (Estándar)</option>
                        <option value={24}>24 Meses (Descuento multianual)</option>
                        <option value={36}>36 Meses (Máximo ahorro)</option>
                      </select>
                      <label className="flex items-center gap-2 text-[11px] text-[#374151] mt-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={licenseSla}
                          onChange={(e) => setLicenseSla(e.target.checked)}
                          className="accent-[#00355F]"
                        />
                        Incluir Active Directory & Soporte 24/7
                      </label>
                    </div>

                    <div className="bg-[#00223E] text-white p-3.5 flex flex-col justify-between">
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between text-[#A7C6ED]">
                          <span>Costo por asiento:</span>
                          <span className="font-mono-tabular font-semibold">
                            ${licenseSummary.unitPerSeatMxn.toLocaleString('es-MX')} MXN
                          </span>
                        </div>
                        {licenseSummary.volumeDiscountPct > 0 && (
                          <div className="flex justify-between text-emerald-300">
                            <span>Desc. volumen:</span>
                            <span className="font-mono-tabular font-semibold">
                              -{licenseSummary.volumeDiscountPct}%
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="pt-2 border-t border-[#1A4A73] mt-2 flex items-center justify-between gap-2">
                        <span className="font-mono-tabular font-bold text-sm">
                          ${licenseSummary.totalMxn.toLocaleString('es-MX')} MXN
                        </span>
                        <button
                          type="button"
                          onClick={handleAddConfiguredToCart}
                          className="px-3 py-1.5 bg-[#7399C6] text-[#00223E] hover:bg-[#A7C6ED] font-bold text-xs inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Agregar
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Fallback quick add for general hardware/software solutions when mode === 'solucion' */}
              {workbenchMode === 'solucion' && (
                <div className="p-4 border border-[#DCE2E8] bg-[#F6F7F9] flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#00355F]">
                      {workbenchService}
                    </p>
                    <p className="text-[11px] text-[#4B5563]">
                      También puede cambiar arriba a <strong>Diagnóstico / Consultoría</strong> si requiere horas-hombre de ingeniería o a <strong>Licenciamiento</strong> si requiere asientos/software.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular font-bold text-base text-[#00355F]">
                      ${activeWorkbenchDivision.startingPriceMxn.toLocaleString('es-MX')} MXN
                    </span>
                    <button
                      type="button"
                      onClick={handleAddConfiguredToCart}
                      className="px-4 py-2 bg-[#00355F] text-white hover:bg-[#06243F] text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Agregar a la Orden
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* STEP 2: Clasificador Completo por División y Cada Servicio Individual */}
          <div className="border border-[#DCE2E8] bg-[#F6F7F9] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-editorial text-lg font-medium text-[#111827]">
                Clasificador de las 14 Divisiones y Todos sus Productos / Servicios
              </h3>
              <span className="text-xs text-[#4B5563]">
                Haga clic en cualquier servicio para configurarlo arriba o agréguelo directo
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar clasificador: ISO 9000, Diagnóstico, Pentesting, Licencias Microsoft/SAP, Hardware, NOM-035..."
                className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FILTER_GROUPS.map((fg) => (
                <button
                  key={fg.id}
                  type="button"
                  onClick={() => setActiveFilter(fg.id)}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    activeFilter === fg.id
                      ? 'bg-[#00355F] text-white border-[#00355F]'
                      : 'bg-white text-[#4B5563] border-[#DCE2E8] hover:border-[#00355F]'
                  }`}
                >
                  {fg.label}
                </button>
              ))}
            </div>

            {/* Compact 14-Division Roman Numeral Quick Classifier Index */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5 pt-1">
              {corporateDivisions.map((div) => (
                <button
                  key={div.id}
                  type="button"
                  onClick={() => {
                    setActiveFilter('todas');
                    setFocusedDivisionId(div.id);
                    const firstService = div.subgroups[0]?.items[0] || div.title;
                    handleSelectServiceInClassifier(div, firstService);
                  }}
                  className={`p-2 text-left border transition-colors ${
                    focusedDivisionId === div.id
                      ? 'border-[#00355F] bg-[#00355F] text-white'
                      : 'border-[#DCE2E8] bg-white text-[#111827] hover:border-[#00355F]'
                  }`}
                >
                  <p
                    className={`text-[10px] font-mono-tabular font-bold ${
                      focusedDivisionId === div.id ? 'text-[#A7C6ED]' : 'text-[#00355F]'
                    }`}
                  >
                    Div. {div.roman}.
                  </p>
                  <p className="text-[11px] font-medium line-clamp-1">{div.title}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Detailed Individual Services Classifier Accordion */}
          <div className="border-t border-[#DCE2E8] divide-y divide-[#DCE2E8]">
            {filteredDivisions.map((div) => {
              const isExpanded = focusedDivisionId === div.id || searchQuery.trim().length > 0;
              return (
                <div
                  key={div.id}
                  className="border-x border-b border-[#DCE2E8] bg-white transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setFocusedDivisionId(isExpanded ? '' : div.id)}
                    className="w-full p-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F6F7F9]/70"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                        <span className="font-mono-tabular font-bold text-[#00355F]">
                          División {div.roman}.
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{div.sectorFocus}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular">
                          <Clock className="w-3 h-3" />
                          {div.deliveryWindow}
                        </span>
                      </div>
                      <h3 className="font-editorial text-lg font-medium text-[#111827]">
                        {div.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] text-[#4B5563]">Desde</p>
                        <p className="text-sm font-bold font-mono-tabular text-[#00355F]">
                          ${div.startingPriceMxn.toLocaleString('es-MX')} MXN
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#00355F] border border-[#CBD5E1] px-2.5 py-1 bg-[#F6F7F9]">
                        {isExpanded ? 'Ocultar servicios' : 'Ver servicios'}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-5 pt-2 border-t border-[#E5E7EB] bg-[#F6F7F9]/40 space-y-4">
                      {div.subgroups.map((sg) => (
                        <div key={sg.title} className="space-y-2">
                          <h4 className="text-xs font-bold text-[#00355F] uppercase tracking-wider">
                            {sg.title}
                          </h4>
                          <div className="divide-y divide-[#E5E7EB] border border-[#DCE2E8] bg-white">
                            {sg.items.map((serviceName) => {
                              const kind = detectServiceKind(div.id, serviceName);
                              const isSelectedInWorkbench =
                                workbenchDivisionId === div.id && workbenchService === serviceName;
                              return (
                                <div
                                  key={serviceName}
                                  className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                                    isSelectedInWorkbench ? 'bg-[#F0F5FA]' : ''
                                  }`}
                                >
                                  <div className="space-y-0.5 min-w-0">
                                    <p className="text-xs font-semibold text-[#111827]">
                                      {serviceName}
                                    </p>
                                    <p className="text-[11px] text-[#4B5563]">
                                      {kind === 'consultoria'
                                        ? 'Configurable por Diagnóstico / Consultoría y Estructura Hora-Hombre'
                                        : kind === 'licencia'
                                        ? 'Configurable por Tipo de Licencia, Asientos y Vigencia'
                                        : 'Solución integral configurable por alcance'}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleSelectServiceInClassifier(div, serviceName)}
                                      className="px-3 py-1.5 text-[11px] font-semibold border border-[#00355F] text-[#00355F] bg-white hover:bg-[#00355F] hover:text-white transition-colors whitespace-nowrap"
                                    >
                                      {kind === 'consultoria'
                                        ? 'Configurar Consultores'
                                        : kind === 'licencia'
                                        ? 'Configurar Licencias'
                                        : 'Configurar'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleQuickAddDirect(div, serviceName)}
                                      className="px-3 py-1.5 text-[11px] font-semibold bg-[#00355F] text-white hover:bg-[#06243F] inline-flex items-center gap-1 whitespace-nowrap"
                                    >
                                      <Plus className="w-3 h-3" />
                                      Directo
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT 5 COLS: Live Cart, Orden de Servicio & SHCP CFDI 4.0 Invoicing */}
        <div className="lg:col-span-5 lg:sticky lg:top-36 space-y-5">
          <div className="border border-[#00355F] bg-white">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 border-b border-[#DCE2E8] bg-[#F6F7F9]">
              <button
                type="button"
                onClick={() => setActionMode('contratar')}
                className={`py-3.5 px-3 text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                  actionMode === 'contratar'
                    ? 'bg-[#00355F] text-white'
                    : 'text-[#4B5563] hover:text-[#00355F]'
                }`}
              >
                <ShoppingCart className="w-4 h-4" />
                Orden de Servicio + CFDI
              </button>
              <button
                type="button"
                onClick={() => setActionMode('cotizar')}
                className={`py-3.5 px-3 text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                  actionMode === 'cotizar'
                    ? 'bg-[#00355F] text-white'
                    : 'text-[#4B5563] hover:text-[#00355F]'
                }`}
              >
                <Calculator className="w-4 h-4" />
                Simulación de Cotización
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Cart Items List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                  <h2 className="font-editorial text-lg font-medium text-[#111827]">
                    Partidas de la Orden de Servicio ({cart.length})
                  </h2>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearCart}
                      className="text-[11px] text-[#4B5563] hover:text-rose-700"
                    >
                      Vaciar partidas
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="p-5 bg-[#F6F7F9] border border-dashed border-[#CBD5E1] text-center space-y-1.5">
                    <p className="text-xs font-semibold text-[#00355F]">Sin partidas en la Orden</p>
                    <p className="text-[11px] text-[#4B5563]">
                      Use el configurador o el clasificador de la izquierda para agregar consultorías hora-hombre o licencias.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {cart.map((item) => {
                      const cSummary = item.consultingConfig
                        ? computeConsultantsTotal(item.consultingConfig.consultants)
                        : null;
                      return (
                        <div
                          key={item.id}
                          className="p-3 border border-[#DCE2E8] bg-[#F6F7F9] flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#00355F]">
                              <span className="truncate">{item.division}</span>
                              <span className="font-mono-tabular shrink-0">
                                SAT {item.satProdServCode || '80101500'}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#111827] leading-snug">
                              {item.service}
                            </p>
                            {cSummary && item.consultingConfig && (
                              <p className="text-[11px] text-[#4B5563]">
                                {cSummary.totalHeadcount} consultores · {cSummary.totalHours} hrs-hombre ({item.consultingConfig.orgSize})
                              </p>
                            )}
                            {item.licenseConfig && (
                              <p className="text-[11px] text-[#4B5563]">
                                {item.licenseConfig.licenseType} · {item.licenseConfig.quantity} licencias · {item.licenseConfig.termMonths}m
                              </p>
                            )}
                            <p className="text-xs font-mono-tabular font-bold text-[#00355F]">
                              ${(item.unitPriceMxn * item.quantity).toLocaleString('es-MX')} MXN
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, -1)}
                              aria-label="Disminuir cantidad"
                              className="p-1 border border-[#CBD5E1] bg-white hover:border-[#00355F]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-mono-tabular font-bold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, 1)}
                              aria-label="Aumentar cantidad"
                              className="p-1 border border-[#CBD5E1] bg-white hover:border-[#00355F]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              aria-label="Quitar partida"
                              className="p-1 text-[#4B5563] hover:text-rose-700 ml-0.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Scale / Urgency / Payment Simulation */}
              <div className="border-t border-[#E5E7EB] pt-4 space-y-3">
                <p className="text-xs font-bold text-[#00355F]">
                  Condiciones Comerciales y Simulación en Tiempo Real
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-[#4B5563] mb-1">Convenio / Escala</label>
                    <select
                      value={scopeTier}
                      onChange={(e) => setScopeTier(e.target.value as ScopeTier)}
                      className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] bg-white"
                    >
                      <option value="estandar">Estándar (0% desc.)</option>
                      <option value="corporativo">Corporativo (-8%)</option>
                      <option value="publico">Gobierno / Causa (-12%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#4B5563] mb-1">Prioridad de Inicio</label>
                    <select
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value as DeliveryUrgency)}
                      className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] bg-white"
                    >
                      <option value="estandar">Agenda Estándar</option>
                      <option value="acelerada">Prioridad 48h (+15%)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#4B5563] mb-1">Esquema de Pago</label>
                  <select
                    value={selectedScheme}
                    onChange={(e) => setSelectedScheme(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] bg-white"
                  >
                    {paymentSchemes.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* SHCP / SAT CFDI 4.0 Billing Configuration (with Persona Física con Actividad Empresarial) */}
              <div className="border border-[#DCE2E8] bg-[#F6F7F9] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-[#00355F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableCfdi}
                      onChange={(e) => setEnableCfdi(e.target.checked)}
                      className="accent-[#00355F]"
                    />
                    <FileText className="w-4 h-4" />
                    Facturación CFDI 4.0 SHCP / SAT
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] text-[#374151] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeIva}
                      onChange={(e) => setIncludeIva(e.target.checked)}
                      className="accent-[#00355F]"
                    />
                    IVA 16%
                  </label>
                </div>

                {enableCfdi && (
                  <div className="space-y-3 pt-1 border-t border-[#DCE2E8]">
                    {/* Emitter Fiscal Regime */}
                    <div>
                      <label className="block text-[11px] font-semibold text-[#111827] mb-1">
                        Régimen Fiscal del Emisor (SHCP / SAT)
                      </label>
                      <select
                        value={emitterType}
                        onChange={(e) =>
                          handleSelectEmitterType(e.target.value as CfdiFiscalData['emitterType'])
                        }
                        className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] bg-white"
                      >
                        <option value="Persona Física con Actividad Empresarial (612)">
                          Persona Física con Actividad Empresarial (Régimen 612)
                        </option>
                        <option value="RESICO Persona Física (626)">
                          RESICO Persona Física (Régimen 626)
                        </option>
                        <option value="Persona Moral Régimen General (601)">
                          Persona Moral Régimen General (Régimen 601)
                        </option>
                      </select>
                    </div>

                    <div className="grid grid-cols-12 gap-2 text-xs">
                      <div className="col-span-5">
                        <label className="block text-[10px] text-[#4B5563] mb-0.5">RFC Emisor</label>
                        <input
                          type="text"
                          value={emitterRfc}
                          onChange={(e) => setEmitterRfc(e.target.value.toUpperCase())}
                          maxLength={13}
                          className="w-full px-2 py-1.5 text-xs font-mono-tabular border border-[#CBD5E1] bg-white uppercase"
                        />
                      </div>
                      <div className="col-span-5">
                        <label className="block text-[10px] text-[#4B5563] mb-0.5">Nombre / Razón Emisor</label>
                        <input
                          type="text"
                          value={emitterName}
                          onChange={(e) => setEmitterName(e.target.value.toUpperCase())}
                          className="w-full px-2 py-1.5 text-xs border border-[#CBD5E1] bg-white uppercase"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[10px] text-[#4B5563] mb-0.5">CP Exp.</label>
                        <input
                          type="text"
                          value={emitterCp}
                          onChange={(e) => setEmitterCp(e.target.value)}
                          maxLength={5}
                          className="w-full px-2 py-1.5 text-xs font-mono-tabular border border-[#CBD5E1] bg-white"
                        />
                      </div>
                    </div>

                    {/* Receptor CFDI 4.0 Mandatory Fields */}
                    <div className="pt-2 border-t border-[#E5E7EB] space-y-2">
                      <p className="text-[11px] font-semibold text-[#00355F] flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" />
                        Datos Fiscales del Receptor (Constancia Situación Fiscal SAT)
                      </p>
                      <div className="grid grid-cols-12 gap-2">
                        <div className="col-span-7">
                          <input
                            type="text"
                            value={receptorRfc}
                            onChange={(e) => setReceptorRfc(e.target.value.toUpperCase())}
                            maxLength={13}
                            placeholder="RFC Receptor (12 o 13 car.)"
                            className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#CBD5E1] bg-white uppercase"
                          />
                        </div>
                        <div className="col-span-5">
                          <input
                            type="text"
                            value={receptorCp}
                            onChange={(e) => setReceptorCp(e.target.value)}
                            maxLength={5}
                            placeholder="CP Fiscal (5 díg.)"
                            className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#CBD5E1] bg-white"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        value={receptorName}
                        onChange={(e) => setReceptorName(e.target.value.toUpperCase())}
                        placeholder="Nombre o Razón Social exacto CSF (sin S.A. de C.V.)"
                        className="w-full px-2.5 py-1.5 text-xs border border-[#CBD5E1] bg-white uppercase"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          aria-label="Régimen fiscal receptor"
                          value={receptorRegimen}
                          onChange={(e) => setReceptorRegimen(e.target.value)}
                          className="w-full px-2 py-1.5 text-[11px] border border-[#CBD5E1] bg-white"
                        >
                          {SAT_REGIMENES_RECEPTOR.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Uso de CFDI"
                          value={usoCfdi}
                          onChange={(e) => setUsoCfdi(e.target.value)}
                          className="w-full px-2 py-1.5 text-[11px] border border-[#CBD5E1] bg-white"
                        >
                          {SAT_USOS_CFDI.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-12 gap-2">
                        <div className="col-span-8">
                          <select
                            aria-label="Forma de pago SAT"
                            value={formaPago}
                            onChange={(e) => setFormaPago(e.target.value)}
                            className="w-full px-2 py-1.5 text-[11px] border border-[#CBD5E1] bg-white"
                          >
                            {SAT_FORMAS_PAGO.map((fp) => (
                              <option key={fp} value={fp}>
                                {fp}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-4">
                          <select
                            aria-label="Método de pago SAT"
                            value={metodoPago}
                            onChange={(e) => setMetodoPago(e.target.value as 'PUE' | 'PPD')}
                            className="w-full px-2 py-1.5 text-[11px] border border-[#CBD5E1] bg-white"
                          >
                            <option value="PUE">PUE (1 exhib.)</option>
                            <option value="PPD">PPD (Diferido)</option>
                          </select>
                        </div>
                      </div>

                      {(emitterType.includes('612') || emitterType.includes('626')) && (
                        <label className="flex items-start gap-2 text-[11px] text-[#374151] pt-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={applyRetentions}
                            onChange={(e) => setApplyRetentions(e.target.checked)}
                            className="accent-[#00355F] mt-0.5"
                          />
                          <span>
                            Aplicar retenciones SHCP cuando receptor es Persona Moral (ISR{' '}
                            {emitterType.includes('626') ? '1.25%' : '10%'} + 2/3 partes de IVA = 10.67%)
                          </span>
                        </label>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Real-Time Financial & SHCP Summary Box */}
              <div className="p-4 bg-[#00223E] text-white space-y-2 text-xs">
                <div className="flex justify-between text-[#CBD5E1]">
                  <span>Subtotal partidas</span>
                  <span className="font-mono-tabular">
                    ${simulation.rawSubtotal.toLocaleString('es-MX')} MXN
                  </span>
                </div>
                {simulation.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Descuento volumen / convenio ({simulation.totalDiscountPct}%)</span>
                    <span className="font-mono-tabular">
                      -${simulation.discountAmount.toLocaleString('es-MX')} MXN
                    </span>
                  </div>
                )}
                {simulation.urgencyFee > 0 && (
                  <div className="flex justify-between text-[#A7C6ED]">
                    <span>Prioridad 48h (+15%)</span>
                    <span className="font-mono-tabular">
                      +${simulation.urgencyFee.toLocaleString('es-MX')} MXN
                    </span>
                  </div>
                )}
                {includeIva && (
                  <div className="flex justify-between text-[#CBD5E1]">
                    <span>IVA Trasladado (16%)</span>
                    <span className="font-mono-tabular">
                      +${simulation.ivaAmount.toLocaleString('es-MX')} MXN
                    </span>
                  </div>
                )}
                {simulation.shouldRetain && (
                  <>
                    <div className="flex justify-between text-amber-300">
                      <span>(-) Retención ISR SHCP ({simulation.isrRetentionPct}%)</span>
                      <span className="font-mono-tabular">
                        -${simulation.isrRetentionMxn.toLocaleString('es-MX')} MXN
                      </span>
                    </div>
                    {simulation.ivaRetentionMxn > 0 && (
                      <div className="flex justify-between text-amber-300">
                        <span>(-) Retención IVA 2/3 partes (10.67%)</span>
                        <span className="font-mono-tabular">
                          -${simulation.ivaRetentionMxn.toLocaleString('es-MX')} MXN
                        </span>
                      </div>
                    )}
                  </>
                )}
                <div className="border-t border-[#1A4A73] pt-2.5 flex items-baseline justify-between">
                  <span className="font-semibold">
                    {actionMode === 'cotizar' ? 'Total Cotizado Neto' : 'Total Neto Orden + CFDI'}
                  </span>
                  <span className="font-editorial text-2xl font-semibold text-white tabular-nums">
                    ${simulation.grandTotal.toLocaleString('es-MX')} MXN
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#A7C6ED]">
                  <span>{simulation.paymentPreviewLabel}</span>
                  <span className="font-mono-tabular font-semibold text-white">
                    ${simulation.paymentPreviewValue.toLocaleString('es-MX')} MXN
                  </span>
                </div>
              </div>

              {/* AI Dictamen Button */}
              {cart.length > 0 && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void handleGetRealtimeAiBrief()}
                    disabled={loadingAi}
                    className="w-full py-2 px-3 border border-[#00355F] text-xs font-semibold text-[#00355F] hover:bg-[#F6F7F9] flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {loadingAi
                      ? 'Validando Orden de Servicio con Ing. Julio Lara IA...'
                      : 'Evaluar Orden y Estructura Hora-Hombre con IA'}
                  </button>
                  {aiOpinion && (
                    <div className="p-3 bg-[#F6F7F9] border border-[#DCE2E8] text-xs text-[#111827] leading-relaxed">
                      <span className="font-semibold text-[#00355F]">Ing. Julio Lara (IA): </span>
                      {aiOpinion}
                    </div>
                  )}
                </div>
              )}

              {/* 1-Step Client Form */}
              <form onSubmit={handleSubmitOrderOrQuote} className="space-y-2.5 pt-2 border-t border-[#E5E7EB]">
                <p className="text-xs font-bold text-[#111827]">
                  Datos del Solicitante para Emisión Inmediata
                </p>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Nombre completo del responsable"
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="Correo corporativo"
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] focus:outline-none focus:border-[#00355F]"
                  />
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Empresa o Institución"
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] bg-white focus:outline-none focus:border-[#00355F]"
                  />
                </div>

                {errorMsg && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || cart.length === 0}
                  className="w-full py-3 px-4 bg-[#00355F] text-white hover:bg-[#06243F] disabled:opacity-50 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#A7C6ED]" />
                  {submitting
                    ? 'Generando Orden de Servicio y CFDI 4.0...'
                    : actionMode === 'cotizar'
                    ? 'Generar Cotización + Orden de Servicio'
                    : enableCfdi
                    ? 'Generar Orden de Servicio y Emitir CFDI 4.0'
                    : 'Confirmar Contratación y Orden de Servicio'}
                </button>
              </form>

              {/* Real-Time Generated Orden de Servicio + CFDI 4.0 Document */}
              {receipt && (
                <div className="p-4 border border-emerald-400 bg-emerald-50 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-emerald-950 border-b border-emerald-200 pb-2">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      {receipt.status === 'Cotización Formal'
                        ? 'Cotización y Orden de Servicio'
                        : 'Orden de Servicio Emitida'}
                    </span>
                    <span className="font-mono-tabular">
                      {receipt.serviceOrderCode || receipt.folio}
                    </span>
                  </div>

                  <div className="space-y-1 text-emerald-900">
                    <p>
                      <strong>Folio Operativo:</strong> {receipt.folio} · <strong>Fecha:</strong> {receipt.createdAt}
                    </p>
                    <p>
                      <strong>Titular:</strong> {receipt.clientName} ({receipt.company})
                    </p>
                    <p className="font-mono-tabular font-bold text-emerald-950">
                      Total Neto: ${receipt.totalMxn.toLocaleString('es-MX')} MXN · {receipt.paymentScheme}
                    </p>
                  </div>

                  {/* Line-item summary inside Service Order */}
                  <div className="bg-white border border-emerald-200 p-2.5 space-y-1.5 text-[11px]">
                    <p className="font-bold text-[#00355F]">Conceptos de la Orden de Servicio:</p>
                    {receipt.items.map((it, i) => (
                      <div key={i} className="flex justify-between gap-2 border-b border-[#F1F5F9] pb-1 last:border-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111827]">{it.service}</p>
                          {it.details && <p className="text-[#4B5563]">{it.details}</p>}
                          <p className="text-[10px] font-mono-tabular text-[#4B5563]">
                            ClaveProdServ SAT: {it.satProdServCode || '80101500'}
                          </p>
                        </div>
                        <span className="font-mono-tabular font-semibold text-[#00355F] shrink-0">
                          ${it.priceMxn.toLocaleString('es-MX')}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* CFDI 4.0 SHCP Fiscal Block */}
                  {receipt.fiscalInvoice?.enabled && (
                    <div className="bg-white border border-[#00355F] p-3 space-y-1.5 text-[11px] text-[#111827]">
                      <div className="flex items-center justify-between font-bold text-[#00355F] border-b border-[#E5E7EB] pb-1">
                        <span>COMPROBANTE FISCAL CFDI 4.0 (SHCP / SAT)</span>
                        <span className="font-mono-tabular">Exportación 01</span>
                      </div>
                      <p>
                        <strong>Emisor:</strong> {receipt.fiscalInvoice.emitterName} ·{' '}
                        <span className="font-mono-tabular">{receipt.fiscalInvoice.emitterRfc}</span>
                      </p>
                      <p>
                        <strong>Régimen Emisor:</strong> {receipt.fiscalInvoice.emitterType} · CP{' '}
                        {receipt.fiscalInvoice.emitterCp}
                      </p>
                      <p>
                        <strong>Receptor:</strong> {receipt.fiscalInvoice.receptorName} ·{' '}
                        <span className="font-mono-tabular">{receipt.fiscalInvoice.receptorRfc}</span> · CP{' '}
                        {receipt.fiscalInvoice.receptorCp}
                      </p>
                      <p>
                        <strong>Régimen Receptor:</strong> {receipt.fiscalInvoice.receptorRegimen}
                      </p>
                      <p>
                        <strong>Uso CFDI:</strong> {receipt.fiscalInvoice.usoCfdi} ·{' '}
                        <strong>Pago:</strong> {receipt.fiscalInvoice.formaPago} ({receipt.fiscalInvoice.metodoPago})
                      </p>
                      {(receipt.fiscalInvoice.isrRetentionMxn > 0 ||
                        receipt.fiscalInvoice.ivaRetentionMxn > 0) && (
                        <p className="text-amber-800 font-mono-tabular font-semibold">
                          Retenciones SHCP aplicadas: ISR -$
                          {receipt.fiscalInvoice.isrRetentionMxn.toLocaleString('es-MX')} · IVA -$
                          {receipt.fiscalInvoice.ivaRetentionMxn.toLocaleString('es-MX')}
                        </p>
                      )}
                      <div className="bg-[#F6F7F9] p-2 font-mono-tabular text-[10px] break-all space-y-0.5 border border-[#DCE2E8]">
                        <p>
                          <strong>UUID Fiscal:</strong> {receipt.fiscalInvoice.uuid}
                        </p>
                        <p>
                          <strong>No. Certificado SAT:</strong> {receipt.fiscalInvoice.satCertNumber}
                        </p>
                        <p>
                          <strong>Sello Digital CFDI:</strong> {receipt.fiscalInvoice.digitalSeal.slice(0, 48)}...
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-emerald-400 text-emerald-950 font-semibold hover:bg-emerald-100"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Imprimir / Guardar PDF (Orden + CFDI)
                    </button>
                    {cart[0] && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenJulioLara({
                            division: cart[0].division,
                            service: cart[0].service,
                            priceMxn: simulation.grandTotal,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00355F] text-white font-semibold hover:bg-[#06243F]"
                      >
                        Revisar en Sala RV con Ing. Julio Lara
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
