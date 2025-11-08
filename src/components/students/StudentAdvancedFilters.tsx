'use client';

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Filter, X, Calendar, BookOpen, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export interface StudentFilters {
  search: string;
  grade: string[];
  section: string[];
  status: string[];
  course: string[];
  dateRange: {
    from: Date | null;
    to: Date | null;
    type: 'registration' | 'birth' | 'lastActivity';
  };
  hasDocuments: boolean | null;
  emergencyContact: boolean | null;
}

interface StudentAdvancedFiltersProps {
  filters: StudentFilters;
  onFiltersChange: (filters: StudentFilters) => void;
  onExport?: () => void;
  className?: string;
}

const StudentAdvancedFilters: React.FC<StudentAdvancedFiltersProps> = ({
  filters,
  onFiltersChange,
  onExport,
  className,
}) => {
  const { t } = useTranslation(['students', 'common']);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  // Mock data - in real app, fetch from API
  const grades = ['10', '11', '12'];
  const sections = ['A', 'B', 'C', 'D'];
  const statuses = ['active', 'inactive', 'graduated', 'transferred'];
  const courses = [
    'Mathematics', 'Physics', 'Chemistry', 'Biology', 
    'Arabic', 'English', 'History', 'Geography', 'Computer Science'
  ];

  const dateRangeTypes = [
    { value: 'registration', label: t('students:filters.dateRange.registration') },
    { value: 'birth', label: t('students:filters.dateRange.birth') },
    { value: 'lastActivity', label: t('students:filters.dateRange.lastActivity') },
  ];

  useEffect(() => {
    let count = 0;
    if (filters.search) count++;
    if (filters.grade.length > 0) count++;
    if (filters.section.length > 0) count++;
    if (filters.status.length > 0) count++;
    if (filters.course.length > 0) count++;
    if (filters.dateRange.from || filters.dateRange.to) count++;
    if (filters.hasDocuments !== null) count++;
    if (filters.emergencyContact !== null) count++;
    
    setActiveFiltersCount(count);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    onFiltersChange({ ...filters, search: value });
  };

  const handleMultiSelectChange = (
    field: 'grade' | 'section' | 'status' | 'course',
    value: string
  ) => {
    const currentValues = filters[field];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    
    onFiltersChange({ ...filters, [field]: newValues });
  };

  const handleDateRangeChange = (
    field: 'from' | 'to' | 'type',
    value: Date | null | string
  ) => {
    onFiltersChange({
      ...filters,
      dateRange: {
        ...filters.dateRange,
        [field]: value,
      },
    });
  };

  const handleBooleanFilterChange = (
    field: 'hasDocuments' | 'emergencyContact',
    value: boolean | null
  ) => {
    onFiltersChange({ ...filters, [field]: value });
  };

  const clearFilters = () => {
    onFiltersChange({
      search: '',
      grade: [],
      section: [],
      status: [],
      course: [],
      dateRange: { from: null, to: null, type: 'registration' },
      hasDocuments: null,
      emergencyContact: null,
    });
  };

  const clearFilter = (filterType: string, value?: string) => {
    switch (filterType) {
      case 'search':
        onFiltersChange({ ...filters, search: '' });
        break;
      case 'grade':
      case 'section':
      case 'status':
      case 'course':
        if (value) {
          const newValues = filters[filterType].filter(v => v !== value);
          onFiltersChange({ ...filters, [filterType]: newValues });
        } else {
          onFiltersChange({ ...filters, [filterType]: [] });
        }
        break;
      case 'dateRange':
        onFiltersChange({
          ...filters,
          dateRange: { from: null, to: null, type: 'registration' }
        });
        break;
      case 'hasDocuments':
      case 'emergencyContact':
        onFiltersChange({ ...filters, [filterType]: null });
        break;
    }
  };

  const renderActiveFilters = () => {
    const activeFilters = [];

    if (filters.search) {
      activeFilters.push(
        <Badge key="search" variant="secondary" className="gap-1">
          <Search className="h-3 w-3" />
          {filters.search}
          <X
            className="h-3 w-3 cursor-pointer"
            onClick={() => clearFilter('search')}
          />
        </Badge>
      );
    }

    filters.grade.forEach(grade => {
      activeFilters.push(
        <Badge key={`grade-${grade}`} variant="secondary" className="gap-1">
          {t('students:grade')}: {grade}
          <X
            className="h-3 w-3 cursor-pointer"
            onClick={() => clearFilter('grade', grade)}
          />
        </Badge>
      );
    });

    filters.section.forEach(section => {
      activeFilters.push(
        <Badge key={`section-${section}`} variant="secondary" className="gap-1">
          {t('students:section')}: {section}
          <X
            className="h-3 w-3 cursor-pointer"
            onClick={() => clearFilter('section', section)}
          />
        </Badge>
      );
    });

    filters.status.forEach(status => {
      activeFilters.push(
        <Badge key={`status-${status}`} variant="secondary" className="gap-1">
          {t('students:status')}: {t(`students:statuses.${status}`)}
          <X
            className="h-3 w-3 cursor-pointer"
            onClick={() => clearFilter('status', status)}
          />
        </Badge>
      );
    });

    filters.course.forEach(course => {
      activeFilters.push(
        <Badge key={`course-${course}`} variant="secondary" className="gap-1">
          <BookOpen className="h-3 w-3" />
          {course}
          <X
            className="h-3 w-3 cursor-pointer"
            onClick={() => clearFilter('course', course)}
          />
        </Badge>
      );
    });

    if (filters.dateRange.from || filters.dateRange.to) {
      const dateText = filters.dateRange.from && filters.dateRange.to
        ? `${format(filters.dateRange.from, 'MMM dd')} - ${format(filters.dateRange.to, 'MMM dd')}`
        : filters.dateRange.from
        ? `From ${format(filters.dateRange.from, 'MMM dd')}`
        : filters.dateRange.to
        ? `Until ${format(filters.dateRange.to, 'MMM dd')}`
        : '';
      
      activeFilters.push(
        <Badge key="dateRange" variant="secondary" className="gap-1">
          <Calendar className="h-3 w-3" />
          {dateText}
          <X
            className="h-3 w-3 cursor-pointer"
            onClick={() => clearFilter('dateRange')}
          />
        </Badge>
      );
    }

    if (filters.hasDocuments !== null) {
      activeFilters.push(
        <Badge key="hasDocuments" variant="secondary" className="gap-1">
          {filters.hasDocuments ? t('students:filters.hasDocuments') : t('students:filters.noDocuments')}
          <X
            className="h-3 w-3 cursor-pointer"
            onClick={() => clearFilter('hasDocuments')}
          />
        </Badge>
      );
    }

    if (filters.emergencyContact !== null) {
      activeFilters.push(
        <Badge key="emergencyContact" variant="secondary" className="gap-1">
          {filters.emergencyContact ? t('students:filters.hasEmergencyContact') : t('students:filters.noEmergencyContact')}
          <X
            className="h-3 w-3 cursor-pointer"
            onClick={() => clearFilter('emergencyContact')}
          />
        </Badge>
      );
    }

    return activeFilters;
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('students:search.placeholder')}
              value={filters.search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Popover open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Filter className="h-4 w-4" />
                {t('students:filters.advanced')}
                {activeFiltersCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 w-5 p-0 text-xs">
                    {activeFiltersCount}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96 p-6" align="end">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">{t('students:filters.title')}</h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    disabled={activeFiltersCount === 0}
                  >
                    {t('common:clear')}
                  </Button>
                </div>

                {/* Grade Filter */}
                <div className="space-y-2">
                  <Label>{t('students:grade')}</Label>
                  <div className="flex flex-wrap gap-2">
                    {grades.map(grade => (
                      <div key={grade} className="flex items-center space-x-2">
                        <Checkbox
                          id={`grade-${grade}`}
                          checked={filters.grade.includes(grade)}
                          onCheckedChange={() => handleMultiSelectChange('grade', grade)}
                        />
                        <Label htmlFor={`grade-${grade}`} className="text-sm font-normal">
                          {grade}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Section Filter */}
                <div className="space-y-2">
                  <Label>{t('students:section')}</Label>
                  <div className="flex flex-wrap gap-2">
                    {sections.map(section => (
                      <div key={section} className="flex items-center space-x-2">
                        <Checkbox
                          id={`section-${section}`}
                          checked={filters.section.includes(section)}
                          onCheckedChange={() => handleMultiSelectChange('section', section)}
                        />
                        <Label htmlFor={`section-${section}`} className="text-sm font-normal">
                          {section}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Status Filter */}
                <div className="space-y-2">
                  <Label>{t('students:status')}</Label>
                  <div className="space-y-2">
                    {statuses.map(status => (
                      <div key={status} className="flex items-center space-x-2">
                        <Checkbox
                          id={`status-${status}`}
                          checked={filters.status.includes(status)}
                          onCheckedChange={() => handleMultiSelectChange('status', status)}
                        />
                        <Label htmlFor={`status-${status}`} className="text-sm font-normal">
                          {t(`students:statuses.${status}`)}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Course Filter */}
                <div className="space-y-2">
                  <Label>{t('students:filters.courses')}</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder={t('students:filters.selectCourses')} />
                    </SelectTrigger>
                    <SelectContent>
                      {courses.map(course => (
                        <SelectItem
                          key={course}
                          value={course}
                          onSelect={() => handleMultiSelectChange('course', course)}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span>{course}</span>
                            {filters.course.includes(course) && (
                              <X className="h-4 w-4 ml-2" />
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {filters.course.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {filters.course.map(course => (
                        <Badge key={course} variant="secondary" className="text-xs">
                          {course}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <Separator />

                {/* Date Range Filter */}
                <div className="space-y-2">
                  <Label>{t('students:filters.dateRange.title')}</Label>
                  <Select
                    value={filters.dateRange.type}
                    onValueChange={(value) => handleDateRangeChange('type', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {dateRangeTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="flex gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="flex-1">
                          <Calendar className="h-4 w-4 mr-2" />
                          {filters.dateRange.from ? format(filters.dateRange.from, 'MMM dd, yyyy') : t('common:from')}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <CalendarComponent
                          mode="single"
                          selected={filters.dateRange.from || undefined}
                          onSelect={(date) => handleDateRangeChange('from', date || null)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="flex-1">
                          <Calendar className="h-4 w-4 mr-2" />
                          {filters.dateRange.to ? format(filters.dateRange.to, 'MMM dd, yyyy') : t('common:to')}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <CalendarComponent
                          mode="single"
                          selected={filters.dateRange.to || undefined}
                          onSelect={(date) => handleDateRangeChange('to', date || null)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                <Separator />

                {/* Additional Filters */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>{t('students:filters.documents')}</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={filters.hasDocuments === true ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleBooleanFilterChange('hasDocuments', filters.hasDocuments === true ? null : true)}
                      >
                        {t('students:filters.hasDocuments')}
                      </Button>
                      <Button
                        variant={filters.hasDocuments === false ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleBooleanFilterChange('hasDocuments', filters.hasDocuments === false ? null : false)}
                      >
                        {t('students:filters.noDocuments')}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>{t('students:filters.emergencyContact')}</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={filters.emergencyContact === true ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleBooleanFilterChange('emergencyContact', filters.emergencyContact === true ? null : true)}
                      >
                        {t('students:filters.hasEmergencyContact')}
                      </Button>
                      <Button
                        variant={filters.emergencyContact === false ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleBooleanFilterChange('emergencyContact', filters.emergencyContact === false ? null : false)}
                      >
                        {t('students:filters.noEmergencyContact')}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {onExport && (
            <Button variant="outline" onClick={onExport} className="gap-2">
              <Download className="h-4 w-4" />
              {t('common:export')}
            </Button>
          )}
        </div>
      </div>

      {/* Active Filters */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {t('students:filters.active')}:
          </span>
          {renderActiveFilters()}
          {activeFiltersCount > 1 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-6 px-2 text-xs"
            >
              {t('common:clearAll')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default StudentAdvancedFilters;