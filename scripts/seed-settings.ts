import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function seedSettings() {
  try {
    console.log('🌱 Seeding settings...')

    const settings = [
      // General Settings
      {
        key: 'app_name',
        value: 'EduDash',
        valueAr: 'إيدو داش',
        description: 'Application name displayed throughout the system',
        descriptionAr: 'اسم التطبيق الذي يظهر في جميع أنحاء النظام',
        category: 'general',
        isSystem: false,
      },
      {
        key: 'organization_name',
        value: 'Educational Institute',
        valueAr: 'المعهد التعليمي',
        description: 'Name of the educational organization',
        descriptionAr: 'اسم المؤسسة التعليمية',
        category: 'general',
        isSystem: false,
      },
      {
        key: 'contact_email',
        value: 'info@edudash.com',
        description: 'Main contact email for the institution',
        descriptionAr: 'البريد الإلكتروني الرئيسي للاتصال بالمؤسسة',
        category: 'general',
        isSystem: false,
      },
      {
        key: 'contact_phone',
        value: '+966-12-345-6789',
        description: 'Main contact phone number',
        descriptionAr: 'رقم الهاتف الرئيسي للاتصال',
        category: 'general',
        isSystem: false,
      },

      // Locale Settings
      {
        key: 'default_language',
        value: 'en',
        description: 'Default system language (en/ar)',
        descriptionAr: 'اللغة الافتراضية للنظام (en/ar)',
        category: 'locale',
        isSystem: false,
      },
      {
        key: 'enable_rtl',
        value: 'true',
        description: 'Enable right-to-left text direction support',
        descriptionAr: 'تمكين دعم اتجاه النص من اليمين إلى اليسار',
        category: 'locale',
        isSystem: false,
      },
      {
        key: 'date_format',
        value: 'DD/MM/YYYY',
        description: 'Default date format throughout the system',
        descriptionAr: 'تنسيق التاريخ الافتراضي في النظام',
        category: 'locale',
        isSystem: false,
      },
      {
        key: 'currency_symbol',
        value: 'SAR',
        description: 'Currency symbol for financial displays',
        descriptionAr: 'رمز العملة للعروض المالية',
        category: 'locale',
        isSystem: false,
      },

      // User Settings
      {
        key: 'allow_user_registration',
        value: 'false',
        description: 'Allow users to register new accounts',
        descriptionAr: 'السماح للمستخدمين بتسجيل حسابات جديدة',
        category: 'user',
        isSystem: false,
      },
      {
        key: 'default_user_role',
        value: 'STAFF',
        description: 'Default role assigned to new users',
        descriptionAr: 'الدور الافتراضي المخصص للمستخدمين الجدد',
        category: 'user',
        isSystem: false,
      },
      {
        key: 'session_timeout',
        value: '24',
        description: 'Session timeout in hours',
        descriptionAr: 'انتهاء مهلة الجلسة بالساعات',
        category: 'user',
        isSystem: false,
      },

      // System Settings
      {
        key: 'maintenance_mode',
        value: 'false',
        description: 'Enable maintenance mode for system updates',
        descriptionAr: 'تمكين وضع الصيانة لتحديثات النظام',
        category: 'system',
        isSystem: true,
      },
      {
        key: 'debug_mode',
        value: 'false',
        description: 'Enable debug mode for development',
        descriptionAr: 'تمكين وضع التصحيح للتطوير',
        category: 'system',
        isSystem: true,
      },
      {
        key: 'backup_frequency',
        value: 'daily',
        description: 'Automatic backup frequency (daily/weekly/monthly)',
        descriptionAr: 'تكرار النسخ الاحتياطي التلقائي (يومي/أسبوعي/شهري)',
        category: 'system',
        isSystem: true,
      },
      {
        key: 'max_upload_size',
        value: '10',
        description: 'Maximum file upload size in MB',
        descriptionAr: 'الحد الأقصى لحجم تحميل الملف بالميجابايت',
        category: 'system',
        isSystem: false,
      },

      // Appearance Settings
      {
        key: 'theme_mode',
        value: 'light',
        description: 'Default theme mode (light/dark/system)',
        descriptionAr: 'وضع المظهر الافتراضي (فاتح/داكن/النظام)',
        category: 'appearance',
        isSystem: false,
      },
      {
        key: 'primary_color',
        value: '#3b82f6',
        description: 'Primary brand color for the application',
        descriptionAr: 'اللون الأساسي للعلامة التجارية للتطبيق',
        category: 'appearance',
        isSystem: false,
      },
      {
        key: 'show_sidebar',
        value: 'true',
        description: 'Show navigation sidebar by default',
        descriptionAr: 'إظهار الشريط الجانبي للملاحة افتراضيًا',
        category: 'appearance',
        isSystem: false,
      },

      // Notification Settings
      {
        key: 'enable_email_notifications',
        value: 'true',
        description: 'Enable email notifications for users',
        descriptionAr: 'تمكين إشعارات البريد الإلكتروني للمستخدمين',
        category: 'notifications',
        isSystem: false,
      },
      {
        key: 'notification_frequency',
        value: 'immediate',
        description: 'Notification delivery frequency (immediate/daily/weekly)',
        descriptionAr: 'تكرار تسليم الإشعارات (فوري/يومي/أسبوعي)',
        category: 'notifications',
        isSystem: false,
      },
      {
        key: 'smtp_host',
        value: '',
        description: 'SMTP server host for email delivery',
        descriptionAr: 'مضيف خادم SMTP لتسليم البريد الإلكتروني',
        category: 'notifications',
        isSystem: true,
      },

      // Security Settings
      {
        key: 'password_min_length',
        value: '8',
        description: 'Minimum password length requirement',
        descriptionAr: 'الحد الأدنى لطول كلمة المرور المطلوب',
        category: 'security',
        isSystem: false,
      },
      {
        key: 'require_password_complexity',
        value: 'true',
        description: 'Require complex passwords with mixed characters',
        descriptionAr: 'تتطلب كلمات مرور معقدة بأحرف مختلطة',
        category: 'security',
        isSystem: false,
      },
      {
        key: 'enable_two_factor',
        value: 'false',
        description: 'Enable two-factor authentication',
        descriptionAr: 'تمكين المصادقة الثنائية',
        category: 'security',
        isSystem: false,
      },
      {
        key: 'login_attempt_limit',
        value: '5',
        description: 'Maximum login attempts before lockout',
        descriptionAr: 'الحد الأقصى لمحاولات تسجيل الدخول قبل القفل',
        category: 'security',
        isSystem: false,
      },
    ]

    // Create settings if they don't exist
    for (const settingData of settings) {
      const existing = await prisma.setting.findUnique({
        where: { key: settingData.key }
      })

      if (!existing) {
        await prisma.setting.create({
          data: settingData
        })
        console.log(`✅ Created setting: ${settingData.key}`)
      } else {
        console.log(`⏭️  Setting already exists: ${settingData.key}`)
      }
    }

    console.log('🎉 Settings seeded successfully!')
  } catch (error) {
    console.error('❌ Error seeding settings:', error)
  } finally {
    await prisma.$disconnect()
  }
}

seedSettings()