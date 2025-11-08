'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  ChevronDown, 
  ChevronRight, 
  MoreHorizontal, 
  Plus,
  Minus,
  CheckCircle,
  Circle,
  AlertCircle,
  Clock,
  User,
  Calendar,
  Tag,
  ExternalLink,
  Eye,
  Edit,
  Trash2
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Checkbox } from '@/components/ui/checkbox'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

interface InteractiveListItem {
  id: string
  title: string
  subtitle?: string
  description?: string
  status?: 'active' | 'inactive' | 'pending' | 'completed' | 'error' | 'warning'
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  tags?: Array<{
    label: string
    color?: string
    variant?: 'default' | 'secondary' | 'destructive' | 'outline'
  }>
  avatar?: {
    src?: string
    fallback: string
  }
  metadata?: Array<{
    icon: React.ReactNode
    label: string
    value: string
  }>
  progress?: {
    value: number
    max: number
    showPercentage?: boolean
  }
  actions?: Array<{
    label: string
    icon?: React.ReactNode
    onClick: () => void
    variant?: 'default' | 'destructive'
  }>
  href?: string
  isExpandable?: boolean
  isExpanded?: boolean
  children?: InteractiveListItem[]
  isSelectable?: boolean
  isSelected?: boolean
}

interface InteractiveListProps {
  items: InteractiveListItem[]
  className?: string
  variant?: 'default' | 'cards' | 'compact' | 'detailed'
  showSelection?: boolean
  selectedItems?: Set<string>
  onSelectionChange?: (selectedIds: Set<string>) => void
  onItemClick?: (item: InteractiveListItem) => void
  onItemExpand?: (itemId: string, isExpanded: boolean) => void
  isLoading?: boolean
  emptyState?: React.ReactNode
}

const InteractiveList: React.FC<InteractiveListProps> = ({
  items,
  className,
  variant = 'default',
  showSelection = false,
  selectedItems = new Set(),
  onSelectionChange,
  onItemClick,
  onItemExpand,
  isLoading = false,
  emptyState,
}) => {
  const handleSelectionToggle = (itemId: string) => {
    if (!onSelectionChange) return
    
    const newSelection = new Set(selectedItems)
    if (newSelection.has(itemId)) {
      newSelection.delete(itemId)
    } else {
      newSelection.add(itemId)
    }
    onSelectionChange(newSelection)
  }

  const handleSelectAll = () => {
    if (!onSelectionChange) return
    
    const allIds = items.map(item => item.id)
    const allSelected = allIds.every(id => selectedItems.has(id))
    
    if (allSelected) {
      onSelectionChange(new Set())
    } else {
      onSelectionChange(new Set(allIds))
    }
  }

  const getStatusIcon = (status?: InteractiveListItem['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'active':
        return <Circle className="h-4 w-4 text-blue-600 fill-current" />
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-600" />
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-orange-600" />
      case 'inactive':
        return <Circle className="h-4 w-4 text-gray-400" />
      default:
        return null
    }
  }

  const getPriorityColor = (priority?: InteractiveListItem['priority']) => {
    switch (priority) {
      case 'urgent':
        return 'border-l-red-500 bg-red-50 dark:bg-red-950/10'
      case 'high':
        return 'border-l-orange-500 bg-orange-50 dark:bg-orange-950/10'
      case 'medium':
        return 'border-l-yellow-500 bg-yellow-50 dark:bg-yellow-950/10'
      case 'low':
        return 'border-l-green-500 bg-green-50 dark:bg-green-950/10'
      default:
        return ''
    }
  }

  const renderListItem = (item: InteractiveListItem, level: number = 0) => {
    const isSelected = selectedItems.has(item.id)
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = item.isExpanded ?? false

    const itemClasses = cn(
      'group relative transition-all duration-200',
      {
        'p-3 border rounded-lg mb-2': variant === 'cards',
        'py-2 border-b last:border-b-0': variant === 'compact',
        'p-4 border-b last:border-b-0': variant === 'default' || variant === 'detailed',
        'bg-muted/30': isSelected,
        'hover:bg-muted/50': onItemClick,
        'cursor-pointer': onItemClick,
        'border-l-4': item.priority,
      },
      getPriorityColor(item.priority)
    )

    return (
      <div key={item.id}>
        <div className={itemClasses} style={{ marginLeft: level * 20 }}>
          <div className="flex items-start gap-3">
            {/* Selection Checkbox */}
            {showSelection && (
              <Checkbox
                checked={isSelected}
                onCheckedChange={() => handleSelectionToggle(item.id)}
                className="mt-1"
              />
            )}

            {/* Expand/Collapse Button */}
            {hasChildren && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 mt-0.5"
                onClick={() => onItemExpand?.(item.id, !isExpanded)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            )}

            {/* Avatar */}
            {item.avatar && (
              <Avatar className="h-8 w-8 mt-0.5">
                <AvatarImage src={item.avatar.src} />
                <AvatarFallback>{item.avatar.fallback}</AvatarFallback>
              </Avatar>
            )}

            {/* Content */}
            <div 
              className="flex-1 min-w-0"
              onClick={() => onItemClick?.(item)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  {/* Title and Status */}
                  <div className="flex items-center gap-2 mb-1">
                    {getStatusIcon(item.status)}
                    <h4 className="font-medium text-sm truncate">{item.title}</h4>
                    {item.href && (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>

                  {/* Subtitle */}
                  {item.subtitle && (
                    <p className="text-sm text-muted-foreground mb-1">
                      {item.subtitle}
                    </p>
                  )}

                  {/* Description */}
                  {item.description && variant === 'detailed' && (
                    <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                      {item.description}
                    </p>
                  )}

                  {/* Progress */}
                  {item.progress && (
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex-1 bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all duration-300"
                          style={{
                            width: `${(item.progress.value / item.progress.max) * 100}%`
                          }}
                        />
                      </div>
                      {item.progress.showPercentage && (
                        <span className="text-xs text-muted-foreground">
                          {Math.round((item.progress.value / item.progress.max) * 100)}%
                        </span>
                      )}
                    </div>
                  )}

                  {/* Metadata */}
                  {item.metadata && item.metadata.length > 0 && (
                    <div className="flex items-center gap-4 mb-2 text-xs text-muted-foreground">
                      {item.metadata.map((meta, index) => (
                        <div key={index} className="flex items-center gap-1">
                          {meta.icon}
                          <span>{meta.label}: {meta.value}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Tags */}
                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {item.tags.map((tag, index) => (
                        <Badge
                          key={index}
                          variant={tag.variant || 'secondary'}
                          className="text-xs"
                        >
                          {tag.label}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                {item.actions && item.actions.length > 0 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {item.actions.map((action, index) => (
                        <React.Fragment key={index}>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation()
                              action.onClick()
                            }}
                            className={cn(
                              action.variant === 'destructive' && 'text-destructive focus:text-destructive'
                            )}
                          >
                            {action.icon && <span className="mr-2">{action.icon}</span>}
                            {action.label}
                          </DropdownMenuItem>
                          {item.actions && index < item.actions.length - 1 && <DropdownMenuSeparator />}
                        </React.Fragment>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Children */}
        {hasChildren && isExpanded && (
          <div className="ml-4">
            {item.children!.map(child => renderListItem(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className={cn('space-y-4', className)}>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="animate-pulse">
            <div className="flex items-center gap-3 p-4">
              <div className="h-8 w-8 bg-muted rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (items.length === 0 && emptyState) {
    return <div className={className}>{emptyState}</div>
  }

  return (
    <div className={cn('space-y-1', className)}>
      {/* Select All Header */}
      {showSelection && items.length > 0 && (
        <div className="flex items-center gap-2 p-2 border-b">
          <Checkbox
            checked={items.length > 0 && items.every(item => selectedItems.has(item.id))}
            onCheckedChange={handleSelectAll}
          />
          <span className="text-sm text-muted-foreground">
            {selectedItems.size} of {items.length} selected
          </span>
        </div>
      )}

      {/* Items */}
      {items.map(item => renderListItem(item))}
    </div>
  )
}

export { InteractiveList }
export type { InteractiveListProps, InteractiveListItem }