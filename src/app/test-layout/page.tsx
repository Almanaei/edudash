'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Users, 
  BookOpen, 
  UserCheck, 
  DollarSign,
  Moon,
  Sun,
  Globe,
  Bell
} from 'lucide-react'

// Test page for layout consistency testing without authentication
export default function TestLayoutPage() {
  const [isDark, setIsDark] = useState(false)

  const toggleTheme = () => {
    const newIsDark = !isDark
    setIsDark(newIsDark)
    
    if (newIsDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }

  useEffect(() => {
    // Set initial theme
    document.documentElement.classList.remove('dark')
  }, [])
  return (
    <div className="min-h-screen bg-background">
      {/* Test Header */}
      <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
        <div className="flex-1 max-w-sm">
          <div className="relative">
            <input 
              placeholder="Search..." 
              className="w-full bg-muted/50 pl-9 pr-3 py-2 rounded-md border"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
          >
            <Globe className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            data-testid="theme-toggle"
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            role="button"
            onClick={toggleTheme}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          <Button variant="ghost" size="icon" className="h-9 w-9 relative">
            <Bell className="h-4 w-4" />
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs"
            >
              3
            </Badge>
          </Button>
        </div>
      </header>

      <div className="flex">
        {/* Test Sidebar */}
        <aside 
          data-testid="sidebar"
          role="navigation"
          aria-label="Main navigation"
          className="relative flex h-screen flex-col border-r bg-sidebar w-64"
        >
          <div className="flex h-16 items-center justify-between px-4 border-b">
            <div className="flex items-center gap-2">
              <Users className="h-6 w-6 text-primary" />
              <span className="font-semibold">EduAdmin Pro</span>
            </div>
          </div>

          <nav className="space-y-1 px-3 py-4">
            <Button variant="secondary" className="w-full justify-start">
              <Users className="h-4 w-4 mr-3" />
              Dashboard
            </Button>
            <Button variant="ghost" className="w-full justify-start">
              <BookOpen className="h-4 w-4 mr-3" />
              Courses
            </Button>
            <Button variant="ghost" className="w-full justify-start">
              <UserCheck className="h-4 w-4 mr-3" />
              Teachers
            </Button>
            <Button variant="ghost" className="w-full justify-start">
              <DollarSign className="h-4 w-4 mr-3" />
              Financial
            </Button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <div className="space-y-6">
            <h1 className="text-3xl font-bold">Test Layout Page</h1>
            
            {/* Test Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card className="stat-card">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Students
                  </CardTitle>
                  <Users className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">1,234</div>
                  <p className="text-xs text-muted-foreground">+8.7% from last month</p>
                </CardContent>
              </Card>

              <Card className="stat-card">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Courses
                  </CardTitle>
                  <BookOpen className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">45</div>
                  <p className="text-xs text-muted-foreground">78% completion rate</p>
                </CardContent>
              </Card>

              <Card className="stat-card">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Teachers
                  </CardTitle>
                  <UserCheck className="h-4 w-4 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">67</div>
                  <p className="text-xs text-muted-foreground">All active</p>
                </CardContent>
              </Card>

              <Card className="stat-card">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Revenue
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">$125,000</div>
                  <p className="text-xs text-muted-foreground">+9.2% from last month</p>
                </CardContent>
              </Card>
            </div>

            {/* Test Buttons */}
            <div className="flex gap-4">
              <Button>Primary Button</Button>
              <Button variant="secondary">Secondary Button</Button>
              <Button variant="outline">Outline Button</Button>
              <Button variant="ghost">Ghost Button</Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Test Card 1</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>This is a test card with some content to verify styling consistency.</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Test Card 2</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>Another test card with consistent styling and layout.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}