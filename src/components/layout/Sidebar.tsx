'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { useSidebarCollapsed, useSidebarToggle } from '@/lib/store/useAppStore'
import { useI18n } from '@/lib/hooks/useI18n'
import {
  LayoutDashboard,
  Users,
  BookOpen,
  UserCheck,
  DollarSign,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  GraduationCap,
  Shield,
  UserCog,
  Building,
} from 'lucide-react'

interface SidebarProps {
  className?: string
}

interface NavItem {
  title: string
  titleKey: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  children?: NavItem[]
}

export function Sidebar({ className }: SidebarProps) {
  const { t } = useTranslation(['dashboard', 'common'])
  const { isRTL } = useI18n()
  const pathname = usePathname()
  const collapsed = useSidebarCollapsed()
  const toggle = useSidebarToggle()
  const [openItems, setOpenItems] = useState<string[]>([])

  const navigation: NavItem[] = [
    {
      title: t('dashboard:overview'),
      titleKey: 'overview',
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      title: t('dashboard:students'),
      titleKey: 'students',
      href: '/dashboard/students',
      icon: Users,
      children: [
        {
          title: t('students:management'),
          titleKey: 'management',
          href: '/dashboard/students',
          icon: Users,
        },
        {
          title: t('common:add'),
          titleKey: 'add',
          href: '/dashboard/students/add',
          icon: Users,
        },
      ],
    },
    {
      title: t('dashboard:courses'),
      titleKey: 'courses',
      href: '/dashboard/courses',
      icon: BookOpen,
      children: [
        {
          title: t('courses:management'),
          titleKey: 'management',
          href: '/dashboard/courses',
          icon: BookOpen,
        },
        {
          title: t('common:add'),
          titleKey: 'add',
          href: '/dashboard/courses/add',
          icon: BookOpen,
        },
      ],
    },
    {
      title: t('dashboard:teachers'),
      titleKey: 'teachers',
      href: '/dashboard/teachers',
      icon: UserCheck,
      children: [
        {
          title: t('teachers:management'),
          titleKey: 'management',
          href: '/dashboard/teachers',
          icon: UserCheck,
        },
        {
          title: t('common:add'),
          titleKey: 'add',
          href: '/dashboard/teachers/add',
          icon: UserCheck,
        },
      ],
    },
    {
      title: 'User Management',
      titleKey: 'users',
      href: '/dashboard/users',
      icon: UserCog,
      children: [
        {
          title: 'All Users',
          titleKey: 'management',
          href: '/dashboard/users',
          icon: UserCog,
        },
        {
          title: 'Add User',
          titleKey: 'add',
          href: '/dashboard/users/add',
          icon: UserCog,
        },
        {
          title: 'Permissions',
          titleKey: 'permissions',
          href: '/dashboard/users/permissions',
          icon: Shield,
        },
      ],
    },
    {
      title: t('dashboard:financial'),
      titleKey: 'financial',
      href: '/dashboard/financial',
      icon: DollarSign,
      children: [
        {
          title: 'Financial Overview',
          titleKey: 'overview',
          href: '/dashboard/financial',
          icon: DollarSign,
        },
        {
          title: 'Payments',
          titleKey: 'payments',
          href: '/dashboard/financial/payments',
          icon: DollarSign,
        },
        {
          title: 'Invoices',
          titleKey: 'invoices',
          href: '/dashboard/financial/invoices',
          icon: FileText,
        },
      ],
    },
    {
      title: t('dashboard:reports'),
      titleKey: 'reports',
      href: '/dashboard/reports',
      icon: FileText,
      children: [
        {
          title: 'All Reports',
          titleKey: 'overview',
          href: '/dashboard/reports',
          icon: FileText,
        },
        {
          title: 'Student Reports',
          titleKey: 'students',
          href: '/dashboard/reports/students',
          icon: Users,
        },
        {
          title: 'Financial Reports',
          titleKey: 'financial',
          href: '/dashboard/reports/financial',
          icon: DollarSign,
        },
        {
          title: 'Performance Reports',
          titleKey: 'performance',
          href: '/dashboard/reports/performance',
          icon: FileText,
        },
      ],
    },
    {
      title: t('common:settings'),
      titleKey: 'settings',
      href: '/dashboard/settings',
      icon: Settings,
      children: [
        {
          title: 'General Settings',
          titleKey: 'general',
          href: '/dashboard/settings',
          icon: Settings,
        },
        {
          title: 'System Settings',
          titleKey: 'system',
          href: '/dashboard/settings/system',
          icon: Settings,
        },
        {
          title: 'Institute Profile',
          titleKey: 'institute',
          href: '/dashboard/settings/institute',
          icon: Building,
        },
      ],
    },
  ]

  const toggleCollapsible = (key: string) => {
    setOpenItems(prev => 
      prev.includes(key) 
        ? prev.filter(item => item !== key)
        : [...prev, key]
    )
  }

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === href
    }
    return pathname.startsWith(href)
  }

  const isParentActive = (item: NavItem) => {
    if (isActive(item.href)) return true
    return item.children?.some(child => isActive(child.href)) || false
  }

  const renderNavItem = (item: NavItem, level = 0) => {
    const hasChildren = item.children && item.children.length > 0
    const isItemActive = isActive(item.href)
    const isParentOpen = openItems.includes(item.titleKey)
    const parentActive = isParentActive(item)

    if (hasChildren) {
      return (
        <Collapsible 
          key={item.titleKey}
          open={isParentOpen}
          onOpenChange={() => toggleCollapsible(item.titleKey)}
        >
          <CollapsibleTrigger asChild>
            <Button
              variant={parentActive ? 'secondary' : 'ghost'}
              className={cn(
                'w-full justify-between text-start',
                level > 0 && isRTL ? 'mr-4' : level > 0 ? 'ml-4' : '',
                collapsed && 'px-2',
                parentActive && 'bg-accent'
              )}
              aria-expanded={isParentOpen}
              aria-controls={`nav-submenu-${item.titleKey}`}
            >
              <div className="flex items-center gap-3">
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <span className="flex-1 truncate">{item.title}</span>
                )}
              </div>
              {!collapsed && (
                <ChevronDown 
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform',
                    isParentOpen && 'rotate-180',
                    isRTL && 'rotate-180'
                  )}
                />
              )}
            </Button>
          </CollapsibleTrigger>
          
          {!collapsed && (
            <CollapsibleContent className="space-y-1" id={`nav-submenu-${item.titleKey}`}>
              {item.children?.map(child => renderNavItem(child, level + 1))}
            </CollapsibleContent>
          )}
        </Collapsible>
      )
    }

    return (
      <Link key={item.titleKey} href={item.href}>
        <Button
          variant={isItemActive ? 'secondary' : 'ghost'}
          className={cn(
            'w-full justify-start text-start',
            level > 0 && isRTL ? 'mr-4' : level > 0 ? 'ml-4' : '',
            collapsed && 'px-2',
            isItemActive && 'bg-accent'
          )}
          aria-current={isItemActive ? 'page' : undefined}
        >
          <item.icon className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <span className="ml-3 flex-1 truncate">{item.title}</span>
          )}
        </Button>
      </Link>
    )
  }

  return (
    <div 
      data-testid="sidebar"
      role="navigation"
      aria-label="Main navigation"
      className={cn(
        'relative flex h-screen flex-col border-r bg-sidebar transition-all duration-300',
        collapsed ? 'w-16' : 'w-64',
        isRTL && 'border-l border-r-0',
        className
      )}
    >
      {/* Logo and Toggle */}
      <div className="flex h-16 items-center justify-between px-4 border-b">
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-primary" />
            <span className="font-semibold text-sidebar-foreground">
              {t('common:appName')}
            </span>
          </Link>
        )}
        
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          className={cn(
            'h-8 w-8',
            collapsed && 'mx-auto'
          )}
          aria-label={collapsed ? t('common:expandSidebar') : t('common:collapseSidebar')}
        >
          {collapsed ? (
            isRTL ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
          ) : (
            isRTL ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1" role="navigation" aria-label={t('dashboard:mainNavigation')}>
          {navigation.map(item => renderNavItem(item))}
        </nav>
      </ScrollArea>
    </div>
  )
}