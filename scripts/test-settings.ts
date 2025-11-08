import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testSettings() {
  try {
    console.log('🧪 Testing settings functionality...')

    // Test 1: Get all settings
    console.log('\n1. Fetching all settings...')
    const allSettings = await prisma.setting.findMany({
      orderBy: [
        { category: 'asc' },
        { key: 'asc' },
      ]
    })
    console.log(`   ✅ Found ${allSettings.length} settings`)

    // Group by category
    const settingsByCategory = allSettings.reduce((acc, setting) => {
      if (!acc[setting.category]) {
        acc[setting.category] = []
      }
      acc[setting.category].push(setting)
      return acc
    }, {} as Record<string, typeof allSettings>)

    console.log('\n2. Settings by category:')
    Object.entries(settingsByCategory).forEach(([category, settings]) => {
      console.log(`   📁 ${category}: ${settings.length} settings`)
    })

    // Test 3: Update a setting
    console.log('\n3. Testing setting update...')
    const testSetting = await prisma.setting.update({
      where: { key: 'app_name' },
      data: { value: 'EduDash Pro' }
    })
    console.log(`   ✅ Updated ${testSetting.key} to: ${testSetting.value}`)

    // Test 4: Test localized values
    console.log('\n4. Testing localized values...')
    const localizedSettings = allSettings.filter(s => s.valueAr)
    console.log(`   🌍 Found ${localizedSettings.length} settings with Arabic translations`)

    // Test 5: System vs user settings
    const systemSettings = allSettings.filter(s => s.isSystem)
    const userSettings = allSettings.filter(s => !s.isSystem)
    console.log(`\n5. Settings breakdown:`)
    console.log(`   🔒 System settings: ${systemSettings.length}`)
    console.log(`   👤 User settings: ${userSettings.length}`)

    console.log('\n🎉 All tests passed!')
  } catch (error) {
    console.error('❌ Test failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testSettings()