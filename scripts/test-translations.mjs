import { execSync } from 'child_process'

async function testTranslations() {
  try {
    console.log('🧪 Testing translation keys in settings page...')
    
    // Test accessing localhost to check if translations are working
    const response = await fetch('http://localhost:3000/dashboard/settings', {
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    })
    
    if (response.ok) {
      const html = await response.text()
      
      // Check if translation keys are resolved
      const hasTranslationKeys = html.includes('settings.title') || 
                                 html.includes('settings.description') || 
                                 html.includes('settings.categories')
      
      if (hasTranslationKeys) {
        console.log('❌ Translation keys still showing as keys')
        console.log('Found unresolved keys in the HTML response')
      } else {
        console.log('✅ Translation keys appear to be resolved')
      }
      
      // Check for specific translated content
      if (html.includes('Settings') && html.includes('General') && html.includes('Language')) {
        console.log('✅ Expected translated content found')
      } else {
        console.log('⚠️  Some expected translated content missing')
      }
      
    } else {
      console.log(`❌ Failed to fetch settings page: ${response.status}`)
    }
    
  } catch (error) {
    console.log('❌ Error testing translations:', error.message)
  }
}

testTranslations()