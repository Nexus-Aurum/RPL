import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AppSettings, Language } from '../types';
import { loadSettings, saveSettings } from '../services/settingsService';

interface SettingsContextType {
  settings: AppSettings;
  isLoading: boolean;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  setUiLanguage: (lang: Language) => Promise<void>;
  setReportLanguage: (lang: Language) => Promise<void>;
  setIncludeComments: (include: boolean) => Promise<void>;
  setPageSize: (size: 'A4' | 'LETTER') => Promise<void>;
}

const defaultSettings: AppSettings = {
  uiLanguage: 'en',
  reportLanguage: 'en',
  includeComments: true,
  pageSize: 'A4',
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings()
      .then(setSettings)
      .finally(() => setIsLoading(false));
  }, []);

  const updateSettings = useCallback(async (updates: Partial<AppSettings>) => {
    const newSettings = { ...settings, ...updates };
    await saveSettings(newSettings);
    setSettings(newSettings);
  }, [settings]);

  const setUiLanguage = useCallback(async (lang: Language) => {
    await updateSettings({ uiLanguage: lang });
  }, [updateSettings]);

  const setReportLanguage = useCallback(async (lang: Language) => {
    await updateSettings({ reportLanguage: lang });
  }, [updateSettings]);

  const setIncludeComments = useCallback(async (include: boolean) => {
    await updateSettings({ includeComments: include });
  }, [updateSettings]);

  const setPageSize = useCallback(async (size: 'A4' | 'LETTER') => {
    await updateSettings({ pageSize: size });
  }, [updateSettings]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        isLoading,
        updateSettings,
        setUiLanguage,
        setReportLanguage,
        setIncludeComments,
        setPageSize,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
