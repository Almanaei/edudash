import i18n from '../src/lib/i18n.ts'

console.log('🔍 Debugging i18n configuration...')

// Check if i18n is initialized
if (i18n.isInitialized) {
  console.log('✅ i18n is initialized')
  console.log('Current language:', i18n.language)
  console.log('Available languages:', i18n.languages)
  console.log('Loaded namespaces:', i18n.options.ns)
  
  // Check settings namespace
  const settingsResources = i18n.getResourceBundle('en', 'settings')
  console.log('Settings resources (EN):', Object.keys(settingsResources || {}))
  
  // Test specific keys
  const testKeys = [
    'title',
    'description', 
    'categories.general',
    'saved',
    'saveFailed'
  ]
  
  console.log('\n🧪 Testing translation keys:')
  testKeys.forEach(key => {
    const translated = i18n.t(key, { ns: 'settings' })
    console.log(`${key} -> ${translated}`)
  })
  
} else {
  console.log('❌ i18n is not initialized')
}