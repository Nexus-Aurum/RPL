import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, Language } from '../types';
import { changeLanguage } from '../i18n';

const SETTINGS_KEY = '@inspection_app_settings';

const DEFAULT_SETTINGS: AppSettings = {
  uiLanguage: 'en',
  reportLanguage: 'en',
  includeComments: true,
  pageSize: 'A4',
};

export async function loadSettings(): Promise<AppSettings> {
  try {
    const stored = await AsyncStorage.getItem(SETTINGS_KEY);
    if (stored) {
      const settings = JSON.parse(stored) as AppSettings;
      // Apply UI language
      changeLanguage(settings.uiLanguage);
      return { ...DEFAULT_SETTINGS, ...settings };
    }
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    // Apply UI language change
    changeLanguage(settings.uiLanguage);
  } catch (error) {
    console.error('Failed to save settings:', error);
    throw error;
  }
}

export async function updateSetting<K extends keyof AppSettings>(
  key: K,
  value: AppSettings[K]
): Promise<AppSettings> {
  const current = await loadSettings();
  const updated = { ...current, [key]: value };
  await saveSettings(updated);
  return updated;
}
