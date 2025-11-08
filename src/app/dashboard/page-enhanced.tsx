'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Users, 
  BookOpen, 
  UserCheck, 
  DollarSign, 
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Clock,
  Activity,
} from 'lucide-react'

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(false)

  // Mock data
  const mockData = {
    totalStudents: 1234,
    totalCourses: 45,
    totalTeachers: 67,
    totalRevenue: 125000,
    enrollmentGrowth: 8.7,
    revenueGrowth: 9.2
  }

  const StatCard = ({ title, value, change, icon: Icon, color }: any) => (
    <Card className="stat-card card-hover">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className={`h-4 w-4 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">
          {typeof value === 'number' 
            ? title.includes('Revenue') 
              ? `$${value.toLocaleString()}`
              : value.toLocaleString()
            : value
          }
        </div>
        {change && (
          <div className="flex items-center text-xs text-muted-foreground mt-1">
            {change > 0 ? (
              <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
            ) : (
              <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
            )}
            <span className={change > 0 ? 'text-green-500' : 'text-red-500'}>
              {change > 0 ? '+' : ''}{change}%
            </span>
            <span className="ml-1">from last month</span>
          </div>
        )}
      </CardContent>
    </Card>
  )

  const handleRefresh = () => {
    setIsLoading(true)
    setTimeout(() => setIsLoading(false), 1000)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="text-muted-foreground">
            Welcome to your educational institute dashboard
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          <Button 
            onClick={handleRefresh} 
            variant="outline" 
            size="sm"
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Students"
          value={mockData.totalStudents}
          change={mockData.enrollmentGrowth}
          icon={Users}
          color="text-blue-500"
        />
        <StatCard
          title="Total Courses"
          value={mockData.totalCourses}
          icon={BookOpen}
          color="text-green-500"
        />
        <StatCard
          title="Total Teachers"
          value={mockData.totalTeachers}
          icon={UserCheck}
          color="text-purple-500"
        />
        <StatCard
          title="Total Revenue"
          value={mockData.totalRevenue}
          change={mockData.revenueGrowth}
          icon={DollarSign}
          color="text-yellow-500"
        />
      </div>

      {/* Quick Info Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Recent Activities */}
        <Card className="lg:col-span-2 card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Recent Activities
            </CardTitle>
            <CardDescription>
              Latest activities in your educational institute
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-3">
                  <Users className="h-4 w-4 text-blue-500" />
                  <div>
                    <p className="text-sm font-medium">New student enrolled</p>
                    <p className="text-xs text-muted-foreground">Ahmed Mohammed</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="secondary" className="text-xs">Student</Badge>
                  <p className="text-xs text-muted-foreground mt-1">2 hours ago</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-3">
                  <BookOpen className="h-4 w-4 text-green-500" />
                  <div>
                    <p className="text-sm font-medium">New course created</p>
                    <p className="text-xs text-muted-foreground">Mathematics Advanced</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="secondary" className="text-xs">Course</Badge>
                  <p className="text-xs text-muted-foreground mt-1">5 hours ago</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <UserCheck className="h-4 w-4 text-purple-500" />
                  <div>
                    <p className="text-sm font-medium">Teacher joined</p>
                    <p className="text-xs text-muted-foreground">Dr. Sarah Wilson</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="secondary" className="text-xs">Teacher</Badge>
                  <p className="text-xs text-muted-foreground mt-1">1 day ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="space-y-6">
          <Card className="card-hover">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full justify-start" variant="outline">
                <Users className="h-4 w-4 mr-2" />
                Add Student
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <BookOpen className="h-4 w-4 mr-2" />
                Add Course
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <UserCheck className="h-4 w-4 mr-2" />
                Add Teacher
              </Button>
            </CardContent>
          </Card>

          {/* Upcoming Courses */}
          <Card className="card-hover">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Upcoming Courses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Physics Fundamentals</p>
                    <p className="text-xs text-muted-foreground">Starting Jan 15, 2025</p>
                  </div>
                  <Badge variant="outline" className="text-xs">23 students</Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Chemistry Basics</p>
                    <p className="text-xs text-muted-foreground">Starting Jan 22, 2025</p>
                  </div>
                  <Badge variant="outline" className="text-xs">31 students</Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Biology Advanced</p>
                    <p className="text-xs text-muted-foreground">Starting Feb 1, 2025</p>
                  </div>
                  <Badge variant="outline" className="text-xs">18 students</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}