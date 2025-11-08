setTimeout(async () => {
  try {
    console.log('🧪 Testing translation file accessibility...')
    
    const response = await fetch('http://localhost:3000/locales/en/settings.json')
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Settings translation file accessible')
      console.log('Sample keys:', Object.keys(data).slice(0, 5))
      console.log('Title:', data.title)
      console.log('Description:', data.description)
      
      // Test common file
      const commonResponse = await fetch('http://localhost:3000/locales/en/common.json')
      if (commonResponse.ok) {
        const commonData = await commonResponse.json()
        console.log('✅ Common translation file accessible')
        console.log('Save translation:', commonData.save)
        console.log('Enabled translation:', commonData.enabled)
      } else {
        console.log('❌ Common translation file not accessible:', commonResponse.status)
      }
      
    } else {
      console.log('❌ Settings translation file not accessible:', response.status)
    }
    
  } catch (error) {
    console.log('❌ Error accessing translation files:', error.message)
  }
}, 2000)