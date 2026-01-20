import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ptBR from './locales/pt-BR.json';

export const resources = {
  en: { translation: en },
  'pt-BR': { translation: ptBR },
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
  compatibilityJSON: 'v4',
});

export default i18n;

export const changeLanguage = (lang: 'en' | 'pt-BR') => {
  i18n.changeLanguage(lang);
};

export const getCurrentLanguage = () => i18n.language as 'en' | 'pt-BR';
