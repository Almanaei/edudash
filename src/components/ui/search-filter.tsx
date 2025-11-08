'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Search, X, Filter, SortAsc, SortDesc } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface FilterOption {
  label: string
  value: string
  count?: number
}

interface SortOption {
  label: string
  value: string
  direction?: 'asc' | 'desc'
}

interface SearchAndFilterProps {
  placeholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  filters?: Record<string, FilterOption[]>
  activeFilters?: Record<string, string>
  onFilterChange?: (key: string, value: string) => void
  sortOptions?: SortOption[]
  activeSortBy?: string
  activeSortDirection?: 'asc' | 'desc'
  onSortChange?: (sortBy: string, direction: 'asc' | 'desc') => void
  onClearAll?: () => void
  className?: string
  showResults?: boolean
  resultCount?: number
  totalCount?: number
}

const SearchAndFilter: React.FC<SearchAndFilterProps> = ({
  placeholder = 'Search...',
  searchValue = '',
  onSearchChange,
  filters = {},
  activeFilters = {},
  onFilterChange,
  sortOptions = [],
  activeSortBy,
  activeSortDirection = 'asc',
  onSortChange,
  onClearAll,
  className,
  showResults = false,
  resultCount,
  totalCount,
}) => {
  const [localSearchValue, setLocalSearchValue] = React.useState(searchValue)
  const [searchDebounceTimeout, setSearchDebounceTimeout] = React.useState<NodeJS.Timeout>()

  const activeFilterCount = Object.values(activeFilters).filter(Boolean).length
  const hasActiveFilters = activeFilterCount > 0 || localSearchValue.length > 0

  React.useEffect(() => {
    setLocalSearchValue(searchValue)
  }, [searchValue])

  const handleSearchChange = (value: string) => {
    setLocalSearchValue(value)

    if (searchDebounceTimeout) {
      clearTimeout(searchDebounceTimeout)
    }

    const timeout = setTimeout(() => {
      onSearchChange?.(value)
    }, 300)

    setSearchDebounceTimeout(timeout)
  }

  const clearSearch = () => {
    setLocalSearchValue('')
    onSearchChange?.('')
  }

  const clearFilter = (key: string) => {
    onFilterChange?.(key, '')
  }

  const handleClearAll = () => {
    setLocalSearchValue('')
    onClearAll?.()
  }

  const toggleSortDirection = () => {
    if (activeSortBy && onSortChange) {
      const newDirection = activeSortDirection === 'asc' ? 'desc' : 'asc'
      onSortChange(activeSortBy, newDirection)
    }
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Search and Controls Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={placeholder}
            value={localSearchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10 pr-10"
          />
          {localSearchValue && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter Dropdown */}
        {Object.keys(filters).length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="relative">
                <Filter className="h-4 w-4 mr-2" />
                Filters
                {activeFilterCount > 0 && (
                  <Badge className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center">
                    {activeFilterCount}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {Object.entries(filters).map(([key, options]) => (
                <div key={key}>
                  <DropdownMenuLabel className="text-xs uppercase tracking-wider">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={activeFilters[key] || ''}
                    onValueChange={(value) => onFilterChange?.(key, value)}
                  >
                    <DropdownMenuRadioItem value="">
                      All
                    </DropdownMenuRadioItem>
                    {options.map((option) => (
                      <DropdownMenuRadioItem key={option.value} value={option.value}>
                        <span className="flex-1">{option.label}</span>
                        {option.count !== undefined && (
                          <span className="text-xs text-muted-foreground ml-2">
                            ({option.count})
                          </span>
                        )}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                </div>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Sort Dropdown */}
        {sortOptions.length > 0 && (
          <div className="flex items-center gap-2">
            <Select
              value={activeSortBy}
              onValueChange={(value) => onSortChange?.(value, activeSortDirection)}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Sort by..." />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {activeSortBy && (
              <Button
                variant="outline"
                size="sm"
                onClick={toggleSortDirection}
                className="px-2"
              >
                {activeSortDirection === 'asc' ? (
                  <SortAsc className="h-4 w-4" />
                ) : (
                  <SortDesc className="h-4 w-4" />
                )}
              </Button>
            )}
          </div>
        )}

        {/* Clear All */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearAll}
            className="text-muted-foreground"
          >
            Clear All
          </Button>
        )}
      </div>

      {/* Active Filters Row */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(activeFilters)
            .filter(([_, value]) => value)
            .map(([key, value]) => {
              const filterOptions = filters[key] || []
              const option = filterOptions.find(opt => opt.value === value)
              const label = option?.label || value

              return (
                <Badge key={`${key}-${value}`} variant="secondary" className="gap-1">
                  <span className="text-xs text-muted-foreground">
                    {key.replace(/([A-Z])/g, ' $1').trim()}:
                  </span>
                  <span>{label}</span>
                  <button
                    onClick={() => clearFilter(key)}
                    className="ml-1 hover:text-foreground transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )
            })}
        </div>
      )}

      {/* Results Count */}
      {showResults && (resultCount !== undefined || totalCount !== undefined) && (
        <div className="text-sm text-muted-foreground">
          {resultCount !== undefined && totalCount !== undefined ? (
            <>
              Showing {resultCount.toLocaleString()} of {totalCount.toLocaleString()} results
              {hasActiveFilters && ' (filtered)'}
            </>
          ) : resultCount !== undefined ? (
            <>
              {resultCount.toLocaleString()} results
              {hasActiveFilters && ' (filtered)'}
            </>
          ) : null}
        </div>
      )}
    </div>
  )
}

export { SearchAndFilter }
export type { SearchAndFilterProps, FilterOption, SortOption }