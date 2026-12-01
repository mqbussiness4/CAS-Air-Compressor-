import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, UnitSystem } from '../types/domain';

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  unitSystem: UnitSystem;
  setUnitSystem: (u: UnitSystem) => void;
  route: string;
  navigate: (to: string) => void;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  quotaExceeded: boolean;
  setQuotaExceeded: (val: boolean) => void;
  t: (typeof TRANSLATIONS)['en'] | (typeof TRANSLATIONS)['ar'];
  formatFlow: (m3min: number) => string;
  formatFlowRange: (minM3: number, maxM3: number) => string;
  formatPressure: (bar: number) => string;
  formatPressureRange: (minBar: number, maxBar: number) => string;
  formatPowerRange: (minKw: number, maxKw: number) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || '/');
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    const onQuota = () => setQuotaExceeded(true);

    window.addEventListener('popstate', onPopState);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('gmp-quota-exceeded', onQuota);
    };
  }, []);

  const navigate = useCallback((to: string) => {
    const clean = to.startsWith('/') ? to : `/${to}`;
    if (clean !== window.location.pathname) {
      window.history.pushState({}, '', clean);
      setRoute(clean.split('?')[0]);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const formatFlow = useCallback(
    (m3min: number) => {
      if (unitSystem === 'metric') {
        return `${m3min.toFixed(1)} m³/min`;
      }
      const cfm = m3min * 35.3147;
      return `${Math.round(cfm)} CFM`;
    },
    [unitSystem]
  );

  const formatFlowRange = useCallback(
    (minM3: number, maxM3: number) => {
      if (unitSystem === 'metric') {
        return `${minM3.toFixed(1)} – ${maxM3.toFixed(1)} m³/min`;
      }
      return `${Math.round(minM3 * 35.3147)} – ${Math.round(maxM3 * 35.3147)} CFM`;
    },
    [unitSystem]
  );

  const formatPressure = useCallback(
    (bar: number) => {
      if (unitSystem === 'metric') {
        return `${bar.toFixed(1)} Bar`;
      }
      return `${Math.round(bar * 14.5038)} PSI`;
    },
    [unitSystem]
  );

  const formatPressureRange = useCallback(
    (minBar: number, maxBar: number) => {
      if (unitSystem === 'metric') {
        return `${minBar} – ${maxBar} Bar`;
      }
      return `${Math.round(minBar * 14.5038)} – ${Math.round(maxBar * 14.5038)} PSI`;
    },
    [unitSystem]
  );

  const formatPowerRange = useCallback(
    (minKw: number, maxKw: number) => {
      if (minKw === 0 && maxKw === 0) {
        return language === 'ar' ? 'سلبي (٠ كيلوواط)' : 'Passive (0 kW)';
      }
      if (unitSystem === 'metric') {
        return `${minKw} – ${maxKw} kW`;
      }
      return `${Math.round(minKw * 1.34102)} – ${Math.round(maxKw * 1.34102)} HP`;
    },
    [unitSystem, language]
  );

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        unitSystem,
        setUnitSystem,
        route,
        navigate,
        adminToken,
        setAdminToken,
        quotaExceeded,
        setQuotaExceeded,
        t: TRANSLATIONS[language],
        formatFlow,
        formatFlowRange,
        formatPressure,
        formatPressureRange,
        formatPowerRange,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
