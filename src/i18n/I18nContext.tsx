import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { SupportedLanguage, TranslationKey } from './types';
import { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, getLanguageConfig } from './languages';
import { TRANSLATIONS } from './translations';

const STORAGE_KEY = 'jeonseung_preferred_language';

interface I18nContextType {
  currentLanguage: SupportedLanguage;
  setLanguage: (langCode: string) => void;
  resetToEnglish: () => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  allLanguages: SupportedLanguage[];
  isRtl: boolean;
  formatNumber: (num: number, options?: Intl.NumberFormatOptions) => string;
  formatDate: (date: Date | string | number, options?: Intl.DateTimeFormatOptions) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentLanguage, setCurrentLanguageState] = useState<SupportedLanguage>(() => {
    // 1. Check saved explicit user preference in localStorage
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return getLanguageConfig(saved);
      }
    } catch {
      // storage unavailable
    }

    // 2. Automatic browser language detection
    try {
      if (typeof navigator !== 'undefined') {
        const browserLang = navigator.language || (navigator.languages && navigator.languages[0]);
        if (browserLang) {
          const detected = getLanguageConfig(browserLang);
          if (detected) return detected;
        }
      }
    } catch {
      // ignore
    }

    // 3. Fallback to default English
    return getLanguageConfig(DEFAULT_LANGUAGE);
  });

  const setLanguage = (langCode: string) => {
    const config = getLanguageConfig(langCode);
    setCurrentLanguageState(config);
    try {
      localStorage.setItem(STORAGE_KEY, config.code);
    } catch {
      // ignore
    }
  };

  const resetToEnglish = () => {
    setLanguage(DEFAULT_LANGUAGE);
  };

  // Sync HTML document language and direction
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = currentLanguage.code;
      document.documentElement.dir = currentLanguage.direction;
      if (currentLanguage.direction === 'rtl') {
        document.body.classList.add('rtl-active');
      } else {
        document.body.classList.remove('rtl-active');
      }
    }
  }, [currentLanguage]);

  // Translation lookup with fallback
  const t = useMemo(() => {
    return (key: TranslationKey, params?: Record<string, string | number>): string => {
      const langDict = TRANSLATIONS[currentLanguage.code] || TRANSLATIONS[DEFAULT_LANGUAGE];
      let text = langDict?.[key];

      // Fallback to English dictionary if key is missing in target language
      if (!text && currentLanguage.code !== DEFAULT_LANGUAGE) {
        text = TRANSLATIONS[DEFAULT_LANGUAGE]?.[key];
      }

      // If still missing, return key itself rather than blank
      if (!text) {
        return key;
      }

      // Variable interpolation: e.g. {count} or {name}
      let resolvedText: string = text;
      if (params) {
        Object.entries(params).forEach(([paramKey, val]) => {
          resolvedText = resolvedText.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(val));
        });
      }

      return resolvedText;
    };
  }, [currentLanguage]);

  const formatNumber = (num: number, options?: Intl.NumberFormatOptions): string => {
    try {
      return new Intl.NumberFormat(currentLanguage.code, options).format(num);
    } catch {
      return String(num);
    }
  };

  const formatDate = (date: Date | string | number, options?: Intl.DateTimeFormatOptions): string => {
    try {
      const d = date instanceof Date ? date : new Date(date);
      return new Intl.DateTimeFormat(currentLanguage.code, options || {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(d);
    } catch {
      return String(date);
    }
  };

  return (
    <I18nContext.Provider
      value={{
        currentLanguage,
        setLanguage,
        resetToEnglish,
        t,
        allLanguages: SUPPORTED_LANGUAGES,
        isRtl: currentLanguage.direction === 'rtl',
        formatNumber,
        formatDate,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = (): I18nContextType => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
};
