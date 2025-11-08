'use client'

import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function SettingsTestPage() {
  const { t, i18n } = useTranslation('settings')

  return (
    <div className="p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Translation Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <strong>Current Language:</strong> {i18n.language}
          </div>
          <div>
            <strong>Title:</strong> {t('title')}
          </div>
          <div>
            <strong>Description:</strong> {t('description')}
          </div>
          <div>
            <strong>General Category:</strong> {t('categories.general')}
          </div>
          <div>
            <strong>Saved Message:</strong> {t('saved')}
          </div>
          <div>
            <strong>Save Failed:</strong> {t('saveFailed')}
          </div>
          <div>
            <strong>Raw JSON Debug:</strong>
            <pre className="mt-2 text-xs bg-muted p-2 rounded">
              {JSON.stringify({
                title: t('title'),
                description: t('description'),
                categories: {
                  general: t('categories.general'),
                  locale: t('categories.locale'),
                  user: t('categories.user')
                }
              }, null, 2)}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}