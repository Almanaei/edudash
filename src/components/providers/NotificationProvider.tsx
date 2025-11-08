'use client'

import * as React from 'react'
import { notificationUtils, type Notification, type NotificationContextType } from '@/lib/advanced-features'

const NotificationContext = React.createContext<NotificationContextType | null>(null)

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = React.useState<Notification[]>([])
  const [socket, setSocket] = React.useState<any>(null)

  React.useEffect(() => {
    // Initialize WebSocket connection
    const newSocket = notificationUtils.connectWebSocket(
      process.env.NEXT_PUBLIC_WS_URL || '',
      (data) => addNotification(data)
    )

    setSocket(newSocket)

    return () => {
      newSocket?.disconnect()
    }
  }, [])

  const addNotification = React.useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification = notificationUtils.createNotification(notification)
    setNotifications(prev => [newNotification, ...prev])

    // Auto-remove after delay for non-error notifications
    if (notificationUtils.shouldAutoRemove(newNotification)) {
      setTimeout(() => {
        removeNotification(newNotification.id)
      }, notificationUtils.getAutoRemoveDelay())
    }
  }, [])

  const removeNotification = React.useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }, [])

  const markAsRead = React.useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    )
  }, [])

  const markAllAsRead = React.useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  const clearAll = React.useCallback(() => {
    setNotifications([])
  }, [])

  const unreadCount = notifications.filter(n => !n.read).length

  const value: NotificationContextType = {
    notifications,
    addNotification,
    removeNotification,
    markAsRead,
    markAllAsRead,
    clearAll,
    unreadCount,
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => {
  const context = React.useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider')
  }
  return context
}