import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  COUNTRY_LANGUAGE_PRESETS,
  WORLD_LANGUAGES_200,
  detectCountryPresetFromBrowser,
  type CountryLanguagePreset,
  type WorldLanguageItem,
} from '../data/worldLanguages200';
import type { CalibratedVoiceProfile } from '../types';
import type { SignGlossStep } from '../components/SignLanguageInterpreterBox';
import { playNaturalHumanVoice, stopNaturalVoicePlayback } from '../utils/naturalVoiceEngine';

interface LanguageCompanionContextValue {
  countryPreset: CountryLanguagePreset;
  selectedLanguage: WorldLanguageItem;
  selectedDialect: string;
  autoTranslatePage: boolean;
  isTranslatingPage: boolean;
  setCountryByCode: (countryCode: string) => void;
  setLanguageByCode: (langCode: string) => void;
  setSelectedDialect: (dialect: string) => void;
  setAutoTranslatePage: (enabled: boolean) => void;
  t: (spanishText: string) => string;
  calibratedProfile: CalibratedVoiceProfile | null;
  setCalibratedProfile: React.Dispatch<React.SetStateAction<CalibratedVoiceProfile | null>>;
  refreshVoiceProfile: () => Promise<void>;
  toggleUserVoiceClone: (enabled: boolean) => Promise<void>;
  signGlosses: SignGlossStep[];
  setSignGlosses: React.Dispatch<React.SetStateAction<SignGlossStep[]>>;
  signSubtitle: string;
  setSignSubtitle: React.Dispatch<React.SetStateAction<string>>;
  showGlobalSignBox: boolean;
  setShowGlobalSignBox: React.Dispatch<React.SetStateAction<boolean>>;
  isBotSpeaking: boolean;
  speakingAmplitude: number;
  setSpeakingAmplitude: React.Dispatch<React.SetStateAction<number>>;
  setIsBotSpeaking: React.Dispatch<React.SetStateAction<boolean>>;
  speakNaturally: (text: string, overrideLangName?: string, overrideBcp47?: string) => Promise<void>;
  stopSpeaking: () => void;
}

const LanguageCompanionContext = createContext<LanguageCompanionContextValue | null>(null);

export const LanguageCompanionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialCountry = detectCountryPresetFromBrowser();
  const initialLang =
    WORLD_LANGUAGES_200.find((l) => l.code === initialCountry.defaultLangCode) || WORLD_LANGUAGES_200[0];

  const [countryPreset, setCountryPreset] = useState<CountryLanguagePreset>(initialCountry);
  const [selectedLanguage, setSelectedLanguage] = useState<WorldLanguageItem>(initialLang);
  const [selectedDialect, setSelectedDialect] = useState<string>(initialCountry.dialects[0] || initialLang.nameEs);
  const [autoTranslatePage, setAutoTranslatePage] = useState<boolean>(true);
  const [isTranslatingPage, setIsTranslatingPage] = useState<boolean>(false);

  // Translation dictionary keyed by `${langCode}::${dialect}::${spanishText}`
  const [translationCache, setTranslationCache] = useState<Record<string, string>>({});
  const pendingTextsRef = useRef<Set<string>>(new Set());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [calibratedProfile, setCalibratedProfile] = useState<CalibratedVoiceProfile | null>(null);
  const [signGlosses, setSignGlosses] = useState<SignGlossStep[]>([
    { gloss: 'BIENVENIDOS', gestureType: 'saludo' },
    { gloss: 'JJM TECNOLOGÍAS', gestureType: 'tecnologia' },
    { gloss: 'ACCESIBILIDAD', gestureType: 'concepto' },
    { gloss: 'EN LÍNEA', gestureType: 'accion' },
  ]);
  const [signSubtitle, setSignSubtitle] = useState<string>(
    'Asistente IA en Línea · Traducción simultánea en 215+ idiomas y Lengua de Señas.'
  );
  const [showGlobalSignBox, setShowGlobalSignBox] = useState<boolean>(false);
  const [isBotSpeaking, setIsBotSpeaking] = useState<boolean>(false);
  const [speakingAmplitude, setSpeakingAmplitude] = useState<number>(0);

  const refreshVoiceProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/ai/voice-profile');
      const data = await res.json();
      if (data.profile) setCalibratedProfile(data.profile);
    } catch {
      // ignore transient startup error
    }
  }, []);

  useEffect(() => {
    void refreshVoiceProfile();
  }, [refreshVoiceProfile]);

  const toggleUserVoiceClone = useCallback(async (enabled: boolean) => {
    try {
      const res = await fetch('/api/ai/voice-profile/toggle', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      });
      const data = await res.json();
      if (res.ok && data.profile) setCalibratedProfile(data.profile);
    } catch {
      // ignore
    }
  }, []);

  const setCountryByCode = useCallback((countryCode: string) => {
    const found = COUNTRY_LANGUAGE_PRESETS.find((c) => c.countryCode === countryCode);
    if (!found) return;
    setCountryPreset(found);
    const lang = WORLD_LANGUAGES_200.find((l) => l.code === found.defaultLangCode) || WORLD_LANGUAGES_200[0];
    setSelectedLanguage(lang);
    setSelectedDialect(found.dialects[0] || lang.nameEs);
    setAutoTranslatePage(true);
  }, []);

  const setLanguageByCode = useCallback((langCode: string) => {
    const lang = WORLD_LANGUAGES_200.find((l) => l.code === langCode);
    if (!lang) return;
    setSelectedLanguage(lang);
    setSelectedDialect(lang.nativeName || lang.nameEs);
    setAutoTranslatePage(true);
  }, []);

  const flushBatchTranslations = useCallback(async () => {
    if (!autoTranslatePage || selectedLanguage.code === 'es') {
      pendingTextsRef.current.clear();
      return;
    }

    const allPending = Array.from(pendingTextsRef.current);
    pendingTextsRef.current.clear();
    if (allPending.length === 0) return;

    const chunks: string[][] = [];
    for (let i = 0; i < allPending.length; i += 40) {
      chunks.push(allPending.slice(i, i + 40));
    }

    setIsTranslatingPage(true);
    try {
      const results = await Promise.all(
        chunks.map(async (chunk) => {
          const res = await fetch('/api/ai/translate-batch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              texts: chunk,
              targetLanguage: `${selectedLanguage.nameEs} (${selectedLanguage.nativeName})`,
              country: countryPreset.countryNameEs,
              dialect: selectedDialect,
            }),
          });
          const data = await res.json();
          if (res.ok && Array.isArray(data.translations)) {
            return { chunk, translations: data.translations as string[] };
          }
          return { chunk, translations: chunk };
        })
      );

      const prefix = `${selectedLanguage.code}::${selectedDialect}::`;
      setTranslationCache((prev) => {
        const next = { ...prev };
        for (const { chunk, translations } of results) {
          chunk.forEach((orig, idx) => {
            next[`${prefix}${orig}`] = translations[idx] || orig;
          });
        }
        return next;
      });
    } catch {
      // keep original text cleanly if network fails
    } finally {
      setIsTranslatingPage(false);
    }
  }, [autoTranslatePage, selectedLanguage, selectedDialect, countryPreset.countryNameEs]);

  // Clear pending queue & update HTML lang attribute when language/country changes
  useEffect(() => {
    pendingTextsRef.current.clear();
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = selectedLanguage.bcp47 || selectedLanguage.code || 'es-MX';
    }
  }, [selectedLanguage.code, selectedLanguage.bcp47, selectedDialect]);

  // Canonical Spanish storage for DOM text nodes so switching countries/languages translates EVERY screen automatically
  const originalDomTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const knownTranslatedSetRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    Object.values(translationCache).forEach((val) => {
      if (val) knownTranslatedSetRef.current.add(val.trim());
    });
  }, [translationCache]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const rootEl = document.getElementById('root') || document.body;
    const prefix = `${selectedLanguage.code}::${selectedDialect}::`;

    const isSkipNode = (node: Text): boolean => {
      const parent = node.parentElement;
      if (!parent) return true;
      const tag = parent.tagName;
      if (
        tag === 'SCRIPT' ||
        tag === 'STYLE' ||
        tag === 'NOSCRIPT' ||
        tag === 'TEXTAREA' ||
        tag === 'INPUT' ||
        tag === 'SELECT' ||
        tag === 'OPTION' ||
        tag === 'CODE' ||
        tag === 'PRE' ||
        parent.closest('[data-no-translate]')
      ) {
        return true;
      }
      const raw = (node.nodeValue || '').trim();
      if (!raw || raw.length < 2) return true;
      if (/^[\d\s.,:%$€¥£+\-–—/·()]+$/.test(raw)) return true;
      return false;
    };

    const scanAndApply = () => {
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
      const batchToFetch = new Set<string>();
      const nodes: Text[] = [];
      let current = walker.nextNode();
      while (current) {
        if (current.nodeType === Node.TEXT_NODE) {
          const tNode = current as Text;
          if (!isSkipNode(tNode)) {
            nodes.push(tNode);
          }
        }
        current = walker.nextNode();
      }

      if (!autoTranslatePage || selectedLanguage.code === 'es') {
        for (const tNode of nodes) {
          const orig = originalDomTextMapRef.current.get(tNode);
          if (orig !== undefined && tNode.nodeValue !== orig) {
            tNode.nodeValue = orig;
          }
        }
        return;
      }

      for (const tNode of nodes) {
        const curRaw = tNode.nodeValue || '';
        const curTrimmed = curRaw.trim();
        if (!originalDomTextMapRef.current.has(tNode) && !knownTranslatedSetRef.current.has(curTrimmed)) {
          originalDomTextMapRef.current.set(tNode, curRaw);
        }
        const origRaw = originalDomTextMapRef.current.get(tNode);
        if (!origRaw) continue;
        const trimmed = origRaw.trim();
        if (!trimmed) continue;

        const translated = translationCache[`${prefix}${trimmed}`];
        if (translated) {
          knownTranslatedSetRef.current.add(translated.trim());
          const leading = origRaw.match(/^\s*/)?.[0] || '';
          const trailing = origRaw.match(/\s*$/)?.[0] || '';
          const nextVal = `${leading}${translated}${trailing}`;
          if (tNode.nodeValue !== nextVal) {
            tNode.nodeValue = nextVal;
          }
        } else if (!pendingTextsRef.current.has(trimmed)) {
          batchToFetch.add(trimmed);
        }
      }

      if (batchToFetch.size > 0) {
        batchToFetch.forEach((txt) => pendingTextsRef.current.add(txt));
        if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
        flushTimerRef.current = setTimeout(() => {
          void flushBatchTranslations();
        }, 160);
      }
    };

    scanAndApply();

    let mutTimer: ReturnType<typeof setTimeout> | null = null;
    const observer = new MutationObserver(() => {
      if (mutTimer) clearTimeout(mutTimer);
      mutTimer = setTimeout(scanAndApply, 180);
    });
    observer.observe(rootEl, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (mutTimer) clearTimeout(mutTimer);
    };
  }, [autoTranslatePage, selectedLanguage.code, selectedDialect, translationCache, flushBatchTranslations]);

  const t = useCallback(
    (spanishText: string): string => {
      if (!autoTranslatePage || selectedLanguage.code === 'es' || !spanishText.trim()) {
        return spanishText;
      }
      const key = `${selectedLanguage.code}::${selectedDialect}::${spanishText}`;
      const hit = translationCache[key];
      if (hit) return hit;

      if (!pendingTextsRef.current.has(spanishText)) {
        pendingTextsRef.current.add(spanishText);
        if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
        flushTimerRef.current = setTimeout(() => {
          void flushBatchTranslations();
        }, 120);
      }
      return spanishText;
    },
    [autoTranslatePage, selectedLanguage.code, selectedDialect, translationCache, flushBatchTranslations]
  );

  const speakNaturally = useCallback(
    async (text: string, overrideLangName?: string, overrideBcp47?: string) => {
      await playNaturalHumanVoice({
        text,
        targetLanguage: overrideLangName || `${selectedLanguage.nameEs} (${selectedDialect})`,
        targetBcp47: overrideBcp47 || selectedLanguage.bcp47,
        calibratedProfile,
        onAmplitude: setSpeakingAmplitude,
        onStart: () => setIsBotSpeaking(true),
        onEnd: () => {
          setIsBotSpeaking(false);
          setSpeakingAmplitude(0);
        },
      });
    },
    [selectedLanguage, selectedDialect, calibratedProfile]
  );

  const stopSpeaking = useCallback(() => {
    stopNaturalVoicePlayback();
    setIsBotSpeaking(false);
    setSpeakingAmplitude(0);
  }, []);

  return (
    <LanguageCompanionContext.Provider
      value={{
        countryPreset,
        selectedLanguage,
        selectedDialect,
        autoTranslatePage,
        isTranslatingPage,
        setCountryByCode,
        setLanguageByCode,
        setSelectedDialect,
        setAutoTranslatePage,
        t,
        calibratedProfile,
        setCalibratedProfile,
        refreshVoiceProfile,
        toggleUserVoiceClone,
        signGlosses,
        setSignGlosses,
        signSubtitle,
        setSignSubtitle,
        showGlobalSignBox,
        setShowGlobalSignBox,
        isBotSpeaking,
        speakingAmplitude,
        setSpeakingAmplitude,
        setIsBotSpeaking,
        speakNaturally,
        stopSpeaking,
      }}
    >
      {children}
    </LanguageCompanionContext.Provider>
  );
};

export function useLanguageCompanion() {
  const ctx = useContext(LanguageCompanionContext);
  if (!ctx) {
    throw new Error('useLanguageCompanion debe usarse dentro de LanguageCompanionProvider');
  }
  return ctx;
}
