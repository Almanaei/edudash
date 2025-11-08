import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { subscribeWithSelector } from 'zustand/middleware'

interface User {
  id: string
  name: string
  email: string
  role: string
  avatar?: string
  languagePreference: string
}

interface AppState {
  // User state
  user: User | null
  isAuthenticated: boolean
  
  // UI state
  language: 'en' | 'ar'
  theme: 'light' | 'dark'
  sidebarCollapsed: boolean
  isLoading: boolean
  
  // Notifications
  notifications: Notification[]
  
  // Actions
  setUser: (user: User | null) => void
  setAuthenticated: (authenticated: boolean) => void
  setLanguage: (language: 'en' | 'ar') => void
  setTheme: (theme: 'light' | 'dark') => void
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setLoading: (loading: boolean) => void
  addNotification: (notification: Omit<Notification, 'id'>) => void
  removeNotification: (id: string) => void
  clearNotifications: () => void
}

interface Notification {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
}

export const useAppStore = create<AppState>()(
  subscribeWithSelector(
    persist(
      (set, get) => ({
        // Initial state
        user: null,
        isAuthenticated: false,
        language: 'en',
        theme: 'light',
        sidebarCollapsed: false,
        isLoading: false,
        notifications: [],

        // Actions
        setUser: (user) => set({ user }),
        
        setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
        
        setLanguage: (language) => {
          set({ language })
          // Update document direction only on client side
          if (typeof document !== 'undefined') {
            document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
            document.documentElement.lang = language
          }
        },
        
        setTheme: (theme) => {
          set({ theme })
          // Update document class only on client side
          if (typeof document !== 'undefined') {
            if (theme === 'dark') {
              document.documentElement.classList.add('dark')
            } else {
              document.documentElement.classList.remove('dark')
            }
          }
        },
        
        toggleSidebar: () => set((state) => ({ 
          sidebarCollapsed: !state.sidebarCollapsed 
        })),
        
        setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
        
        setLoading: (isLoading) => set({ isLoading }),
        
        addNotification: (notification) => {
          const id = Math.random().toString(36).substr(2, 9)
          const newNotification = { ...notification, id }
          
          set((state) => ({
            notifications: [...state.notifications, newNotification]
          }))
          
          // Auto remove after duration
          if (notification.duration !== 0) {
            setTimeout(() => {
              get().removeNotification(id)
            }, notification.duration || 5000)
          }
        },
        
        removeNotification: (id) => set((state) => ({
          notifications: state.notifications.filter(n => n.id !== id)
        })),
        
        clearNotifications: () => set({ notifications: [] }),
      }),
      {
        name: 'eduadmin-store',
        partialize: (state) => ({
          language: state.language,
          theme: state.theme,
          sidebarCollapsed: state.sidebarCollapsed,
        }),
        // Add server-side compatibility
        skipHydration: true,
      }
    )
  )
)

// Selectors with proper memoization
export const useUser = () => useAppStore((state) => state.user)
export const useLanguage = () => useAppStore((state) => state.language)
export const useTheme = () => useAppStore((state) => state.theme)
export const useIsAuthenticated = () => useAppStore((state) => state.isAuthenticated)

// Fixed sidebar selector to avoid object recreation
export const useSidebarCollapsed = () => useAppStore((state) => state.sidebarCollapsed)
export const useSidebarToggle = () => useAppStore((state) => state.toggleSidebar)
export const useSidebarSetCollapsed = () => useAppStore((state) => state.setSidebarCollapsed)

// Alternative combined selector with shallow comparison
export const useSidebar = () => {
  const collapsed = useAppStore((state) => state.sidebarCollapsed)
  const toggle = useAppStore((state) => state.toggleSidebar)
  const setCollapsed = useAppStore((state) => state.setSidebarCollapsed)
  
  return { collapsed, toggle, setCollapsed }
}

// Fixed notifications selector to avoid object recreation
export const useNotificationsData = () => useAppStore((state) => state.notifications)
export const useAddNotification = () => useAppStore((state) => state.addNotification)
export const useRemoveNotification = () => useAppStore((state) => state.removeNotification)
export const useClearNotifications = () => useAppStore((state) => state.clearNotifications)

export const useNotifications = () => {
  const notifications = useNotificationsData()
  const add = useAddNotification()
  const remove = useRemoveNotification()
  const clear = useClearNotifications()
  
  return { notifications, add, remove, clear }
}