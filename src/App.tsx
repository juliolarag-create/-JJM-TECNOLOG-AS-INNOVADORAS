import React, { useState } from 'react';
import { Lock, Eye, ArrowLeft, Globe, Languages, Accessibility } from 'lucide-react';
import { JJM_MARK_URL, companyIdentity } from './data/jjmCatalog';
import { COUNTRY_LANGUAGE_PRESETS, WORLD_LANGUAGES_200 } from './data/worldLanguages200';
import {
  LanguageCompanionProvider,
  useLanguageCompanion,
} from './context/LanguageCompanionContext';
import { PublicPortal } from './components/PublicPortal';
import { JulioLaraAssistantView } from './components/JulioLaraAssistantModal';
import { ConferenceAndElearningView, type DirectSessionLink } from './components/ConferenceAndElearning';
import { MobileAppView } from './components/MobileAppView';
import { AdminDashboard } from './components/AdminDashboard';
import { OmnipresentVoiceCompanion } from './components/OmnipresentVoiceCompanion';
import { ShoppingCartCheckout } from './components/ShoppingCartCheckout';
import type { CartLineItem, PublicTab, WorkspaceMode } from './types';

const PUBLIC_NAV_ITEMS: { id: PublicTab; label: string }[] = [
  { id: 'quienes-somos', label: 'Quiénes Somos' },
  { id: 'productos-servicios', label: 'Productos y Servicios' },
  { id: 'alianzas', label: 'Alianzas' },
  { id: 'publicaciones', label: 'Publicaciones' },
  { id: 'contactanos', label: 'Contáctanos' },
];

function AppShell() {
  const {
    countryPreset,
    selectedLanguage,
    selectedDialect,
    autoTranslatePage,
    isTranslatingPage,
    setCountryByCode,
    setLanguageByCode,
    setSelectedDialect,
    setAutoTranslatePage,
    showGlobalSignBox,
    setShowGlobalSignBox,
    t,
  } = useLanguageCompanion();

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('portal');
  const [activeTab, setActiveTab] = useState<PublicTab>('quienes-somos');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [preselectedService, setPreselectedService] = useState<{
    division: string;
    service: string;
    priceMxn: number;
  } | null>(null);
  const [directSessionLink, setDirectSessionLink] = useState<DirectSessionLink | null>(null);
  const [highContrast, setHighContrast] = useState(false);
  const [sharedCart, setSharedCart] = useState<CartLineItem[]>([
    {
      id: 'init-iso',
      division: 'ii. Capacitación y Certificaciones Internacionales',
      service: 'ISO 9000:2015 Sistema de Gestión de la Calidad',
      unitPriceMxn: 22000,
      quantity: 1,
    },
  ]);

  const handleSelectPublicTab = (tab: PublicTab) => {
    setActiveTab(tab);
    setWorkspaceMode('portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenJulioLara = (service?: { division: string; service: string; priceMxn: number }) => {
    setPreselectedService(service ?? null);
    setWorkspaceMode('julio-lara');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddCartItem = (item: Omit<CartLineItem, 'id'>) => {
    setSharedCart((prev) => {
      const existing = prev.find((p) => p.service === item.service && p.division === item.division);
      if (existing) {
        return prev.map((p) =>
          p.id === existing.id ? { ...p, quantity: p.quantity + item.quantity } : p
        );
      }
      return [...prev, { ...item, id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }];
    });
  };

  const handleUpdateCartQty = (id: string, delta: number) => {
    setSharedCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setSharedCart((prev) => prev.filter((item) => item.id !== id));
  };

  const totalCartUnits = sharedCart.reduce((acc, item) => acc + item.quantity, 0);
  const dialectOptions = Array.from(new Set([...countryPreset.dialects, selectedLanguage.nativeName]));

  return (
    <div
      className={`min-h-screen flex flex-col ${
        highContrast ? 'bg-white text-black contrast-125' : 'bg-white text-[#111827]'
      }`}
    >
      {/* Institutional Goldman-style Header: Country/Language Bar + Top Row (2x Logo + Title | Acceso Admin) + 5-Tab Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#DCE2E8]">
        {/* Visual Global Country / 215+ Language & Dialect / Sign Language Accessibility Strip */}
        <div className="bg-[#00223E] text-white border-b border-[#1A4A73]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#A7C6ED]">
                <Globe className="w-3.5 h-3.5 text-emerald-300" />
                {t('Traducción Automática por País (215+ Idiomas)')}
              </span>
              <select
                aria-label="Seleccionar país para traducción automática"
                value={countryPreset.countryCode}
                onChange={(e) => setCountryByCode(e.target.value)}
                className="px-2 py-0.5 bg-[#00355F] border border-[#7399C6]/50 text-white text-[11px] font-medium"
              >
                {COUNTRY_LANGUAGE_PRESETS.map((c) => (
                  <option key={c.countryCode} value={c.countryCode}>
                    {c.countryNameEs} ({c.countryCode})
                  </option>
                ))}
              </select>

              <span className="inline-flex items-center gap-1 text-[#A7C6ED]">
                <Languages className="w-3.5 h-3.5" />
              </span>
              <select
                aria-label="Seleccionar idioma entre más de 215 idiomas"
                value={selectedLanguage.code}
                onChange={(e) => setLanguageByCode(e.target.value)}
                className="px-2 py-0.5 bg-[#00355F] border border-[#7399C6]/50 text-white text-[11px] font-medium max-w-[190px]"
              >
                {WORLD_LANGUAGES_200.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nameEs} — {l.nativeName}
                  </option>
                ))}
              </select>

              <select
                aria-label="Seleccionar dialecto regional"
                value={selectedDialect}
                onChange={(e) => setSelectedDialect(e.target.value)}
                className="hidden md:inline-block px-2 py-0.5 bg-[#00355F] border border-[#7399C6]/50 text-[#E2E8F0] text-[11px] max-w-[175px]"
              >
                {dialectOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isTranslatingPage && (
                <span className="text-[10px] text-amber-300 font-semibold animate-pulse">
                  Traduciendo a {selectedLanguage.nameEs}...
                </span>
              )}
              <button
                type="button"
                onClick={() => setAutoTranslatePage(!autoTranslatePage)}
                className={`px-2 py-0.5 text-[10px] font-semibold border transition-colors ${
                  autoTranslatePage
                    ? 'bg-emerald-700/80 border-emerald-400 text-white'
                    : 'bg-[#06243F] border-[#1A4A73] text-[#CBD5E1]'
                }`}
              >
                {autoTranslatePage ? 'Auto-Traducción ON' : 'Auto-Traducción OFF'}
              </button>
              <button
                type="button"
                onClick={() => setShowGlobalSignBox((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold border transition-colors ${
                  showGlobalSignBox
                    ? 'bg-amber-400 text-[#00223E] border-white'
                    : 'bg-[#00355F] text-amber-200 border-[#7399C6]/60 hover:bg-[#06243F]'
                }`}
              >
                <Accessibility className="w-3 h-3" />
                {t('Intérprete Señas (Sordomudos)')}
              </button>
            </div>
          </div>
        </div>

        {/* Row 1: 2x Transparent Monogram + JJM Tecnologías Innovadoras (Left) & Acceso Admin (Right) */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleSelectPublicTab('quienes-somos')}
            className="flex items-center gap-3.5 sm:gap-5 text-left min-w-0 focus-visible:outline-2 focus-visible:outline-[#00355F]"
          >
            <img
              src={JJM_MARK_URL}
              alt="Monograma JJM Tecnologías Innovadoras"
              referrerPolicy="no-referrer"
              className="h-14 sm:h-16 lg:h-[72px] w-auto object-contain bg-transparent shrink-0"
            />
            <span className="font-editorial text-xl sm:text-3xl lg:text-[34px] font-semibold tracking-tight leading-tight text-[#00355F] truncate">
              JJM Tecnologías Innovadoras
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWorkspaceMode(workspaceMode === 'admin' ? 'portal' : 'admin')}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold bg-[#00355F] text-white hover:bg-[#06243F] transition-colors whitespace-nowrap shrink-0"
          >
            <Lock className="w-4 h-4 text-[#A7C6ED]" />
            {workspaceMode === 'admin' ? t('Vista Pública') : t('Acceso Admin')}
          </button>
        </div>

        {/* Row 2: Always-Visible 5 Corporate Tabs (Below Logo, Above Blue Strip) */}
        <div className="border-t border-[#E5E7EB] bg-white">
          <nav
            className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-7 sm:gap-12 overflow-x-auto"
            aria-label="Navegación principal"
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = workspaceMode === 'portal' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPublicTab(item.id)}
                  className={`py-3.5 sm:py-4 text-base sm:text-[18px] border-b-[3px] transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#00355F] text-[#00355F] font-bold'
                      : 'border-transparent text-[#374151] font-medium hover:text-[#00355F] hover:border-[#7399C6]'
                  }`}
                >
                  {t(item.label)}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Secondary Return Bar inside Interactive Sub-Workspaces */}
      {(workspaceMode === 'julio-lara' ||
        workspaceMode === 'conferencia-elearning' ||
        workspaceMode === 'app-movil' ||
        workspaceMode === 'carrito-contratacion') && (
        <div className="bg-[#F6F7F9] border-b border-[#DCE2E8]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setWorkspaceMode('portal')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00355F] hover:underline whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('Regresar al Portal Corporativo')}
            </button>
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#4B5563]">
              <button
                type="button"
                onClick={() => setWorkspaceMode('carrito-contratacion')}
                className={`hover:text-[#00355F] ${workspaceMode === 'carrito-contratacion' ? 'font-bold text-[#00355F]' : ''}`}
              >
                {t('Carrito y Cotizador')} ({totalCartUnits})
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => handleOpenJulioLara()}
                className={`hover:text-[#00355F] ${workspaceMode === 'julio-lara' ? 'font-bold text-[#00355F]' : ''}`}
              >
                {t('IA & RV Ing. Julio Lara')}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setWorkspaceMode('conferencia-elearning')}
                className={`hover:text-[#00355F] ${workspaceMode === 'conferencia-elearning' ? 'font-bold text-[#00355F]' : ''}`}
              >
                {t('Videoconferencia & E-Learning')}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setWorkspaceMode('app-movil')}
                className={`hover:text-[#00355F] ${workspaceMode === 'app-movil' ? 'font-bold text-[#00355F]' : ''}`}
              >
                {t('App Móvil')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Viewport */}
      <main className="flex-1">
        {workspaceMode === 'portal' && (
          <PublicPortal
            activeTab={activeTab}
            onSelectTab={handleSelectPublicTab}
            onOpenJulioLara={handleOpenJulioLara}
            onOpenConference={() => setWorkspaceMode('conferencia-elearning')}
            onOpenMobileApp={() => setWorkspaceMode('app-movil')}
            onOpenCart={() => {
              setWorkspaceMode('carrito-contratacion');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAddCartItem={(item) => {
              handleAddCartItem(item);
              setWorkspaceMode('carrito-contratacion');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            cartCount={totalCartUnits}
          />
        )}

        {workspaceMode === 'carrito-contratacion' && (
          <ShoppingCartCheckout
            cart={sharedCart}
            onAddCartItem={handleAddCartItem}
            onUpdateQty={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onClearCart={() => setSharedCart([])}
            onOpenJulioLara={handleOpenJulioLara}
          />
        )}

        {workspaceMode === 'julio-lara' && (
          <JulioLaraAssistantView preselectedService={preselectedService} />
        )}

        {workspaceMode === 'conferencia-elearning' && (
          <ConferenceAndElearningView
            directLink={directSessionLink}
            onBackToAdmin={
              adminToken
                ? () => {
                    setWorkspaceMode('admin');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                : undefined
            }
          />
        )}

        {workspaceMode === 'app-movil' && <MobileAppView />}

        {workspaceMode === 'admin' && (
          <AdminDashboard
            adminToken={adminToken}
            onSetAdminToken={setAdminToken}
            onExitAdmin={() => setWorkspaceMode('portal')}
            onLaunchDirectSession={(link) => {
              setDirectSessionLink(link);
              setWorkspaceMode('conferencia-elearning');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      {/* Always-Online Agente J2M 3D Animated AI Voice Chatbot + Sign/Mimicry + Multi-Language Session */}
      <OmnipresentVoiceCompanion
        workspaceMode={workspaceMode}
        activeTab={activeTab}
        onOpenFullVR={handleOpenJulioLara}
        onAddCartItem={handleAddCartItem}
        onOpenCart={() => {
          setWorkspaceMode('carrito-contratacion');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Institutional Midnight Navy Footer (Goldman Sachs Model) */}
      {workspaceMode !== 'admin' && (
        <footer className="bg-[#00355F] text-white border-t border-[#1A4A73]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <img
                src={JJM_MARK_URL}
                alt="JJM Tecnologías Innovadoras"
                referrerPolicy="no-referrer"
                className="h-16 w-auto object-contain bg-transparent shrink-0"
              />
              <div className="space-y-1">
                <p className="font-editorial text-xl font-semibold text-white">
                  {companyIdentity.legalName}
                </p>
                <p className="text-sm text-[#A7C6ED]">
                  {t('Innovación · Tecnología · Transformación Digital')} · {t('Atención')}: +52 55 4475 3194
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#CBD5E1]">
              <button
                type="button"
                onClick={() => setHighContrast((v) => !v)}
                className="inline-flex items-center gap-1.5 font-medium text-[#A7C6ED] hover:text-white transition-colors"
              >
                <Eye className="w-4 h-4" />
                {highContrast ? t('Contraste Estándar') : t('Accesibilidad Alto Contraste')}
              </button>
              <span aria-hidden="true">·</span>
              <span>© 2026 {companyIdentity.legalName}</span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <LanguageCompanionProvider>
      <AppShell />
    </LanguageCompanionProvider>
  );
}
