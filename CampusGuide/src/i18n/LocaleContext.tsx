import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { LocalizedText, Locale } from '@/data';
import { strings, type TranslationKey } from './strings';

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey) => string;
  localized: (value: LocalizedText) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('fr');

  const t = useCallback((key: TranslationKey) => strings[locale][key], [locale]);

  const localized = useCallback((value: LocalizedText) => value[locale], [locale]);

  const toggleLocale = useCallback(() => {
    setLocale((current) => (current === 'fr' ? 'en' : 'fr'));
  }, []);

  const value = useMemo(
    () => ({ locale, setLocale, toggleLocale, t, localized }),
    [locale, toggleLocale, t, localized],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useI18n(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) {
    throw new Error('useI18n must be used inside LocaleProvider');
  }
  return value;
}
