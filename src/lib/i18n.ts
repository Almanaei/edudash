import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import Backend from 'i18next-http-backend'

// Client-side configuration with HTTP backend for loading translations from /public/locales
i18n
  .use(Backend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common', 'dashboard', 'students', 'courses', 'teachers', 'financial', 'settings', 'profile', 'auth', 'errors', 'reports'],
    
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
      crossDomain: false,
      requestOptions: {
        cache: 'default',
      },
    },

    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
      lookupLocalStorage: 'language',
    },

    interpolation: {
      escapeValue: false,
    },

    react: {
      useSuspense: false,
    },

    // Enable debug in development
    debug: process.env.NODE_ENV === 'development',

    // Prevent hydration mismatch
    lng: typeof window !== 'undefined' ? undefined : 'en',
  })

export default i18n