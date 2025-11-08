'use client'

import { useTranslation } from 'react-i18next'
import { useEffect } from 'react'

export default function SimpleTranslationTest() {
  const { t, i18n, ready } = useTranslation('settings')

  useEffect(() => {
    console.log('🔍 Translation Debug:')
    console.log('i18n ready:', ready)
    console.log('current language:', i18n.language)
    console.log('loaded languages:', i18n.languages)
    console.log('loaded namespaces:', Object.keys(i18n.services.resourceStore.data[i18n.language] || {}))
    console.log('settings namespace loaded:', i18n.hasResourceBundle('en', 'settings'))
    console.log('title translation:', t('title'))
  }, [ready, i18n, t])

  if (!ready) {
    return <div>Loading translations...</div>
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>Translation Test</h1>
      <div>Ready: {ready ? '✅' : '❌'}</div>
      <div>Language: {i18n.language}</div>
      <div>Title: {t('title')}</div>
      <div>Description: {t('description')}</div>
      <div>General Category: {t('categories.general')}</div>
      
      <h2>Debug Info:</h2>
      <pre style={{ background: '#f0f0f0', padding: '10px' }}>
        {JSON.stringify({
          ready,
          language: i18n.language,
          loadedLanguages: i18n.languages,
          hasSettings: i18n.hasResourceBundle(i18n.language, 'settings'),
          translations: {
            title: t('title'),
            description: t('description'),
            'categories.general': t('categories.general')
          }
        }, null, 2)}
      </pre>
    </div>
  )
}