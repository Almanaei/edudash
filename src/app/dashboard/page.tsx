'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { 
  Users, 
  BookOpen, 
  UserCheck, 
  DollarSign, 
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Calendar,
  Clock,
  Activity,
  BarChart3,
  PieChart,
  FileText,
  Bell,
  Download,
  Filter,
  Plus,
} from 'lucide-react'

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState('month')

  // Enhanced mock data
  const mockData = {
    totalStudents: 1234,
    totalCourses: 45,
    totalTeachers: 67,
    totalRevenue: 125000,
    enrollmentGrowth: 8.7,
    revenueGrowth: 9.2,
    completionRate: 78,
    activeStudents: 1156,
    newEnrollments: 156,
    monthlyRevenue: [
      { month: 'Jan', value: 98000 },
      { month: 'Feb', value: 105000 },
      { month: 'Mar', value: 118000 },
      { month: 'Apr', value: 125000 },
    ],
    topCourses: [
      { name: 'Mathematics Advanced', students: 234, completion: 85 },
      { name: 'Physics Fundamentals', students: 189, completion: 92 },
      { name: 'Chemistry Basics', students: 167, completion: 78 },
      { name: 'Biology Advanced', students: 145, completion: 81 },
    ],
    recentPayments: [
      { student: 'Ahmed Mohammed', amount: 1200, course: 'Math Advanced', date: '2 hours ago' },
      { student: 'Sarah Johnson', amount: 950, course: 'Physics Fund.', date: '5 hours ago' },
      { student: 'Omar Hassan', amount: 800, course: 'Chemistry', date: '1 day ago' },
    ]
  }

  const StatCard = ({ title, value, change, icon: Icon, color, subtitle, href }: any) => {
    const cardContent = (
      <Card className="stat-card card-hover cursor-pointer transition-all hover:shadow-md">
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
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1">
              {subtitle}
            </p>
          )}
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

    return href ? (
      <Link href={href}>
        {cardContent}
      </Link>
    ) : cardContent
  }

  const handleRefresh = () => {
    setIsLoading(true)
    setTimeout(() => setIsLoading(false), 1000)
  }

  return (
    <div className="space-y-6">
      {/* Enhanced Header */}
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
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-32">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          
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

      {/* Enhanced Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Students"
          value={mockData.totalStudents}
          change={mockData.enrollmentGrowth}
          icon={Users}
          color="text-blue-500"
          subtitle={`${mockData.activeStudents} active`}
          href="/dashboard/students"
        />
        <StatCard
          title="Total Courses"
          value={mockData.totalCourses}
          icon={BookOpen}
          color="text-green-500"
          subtitle={`${mockData.completionRate}% completion rate`}
          href="/dashboard/courses"
        />
        <StatCard
          title="Total Teachers"
          value={mockData.totalTeachers}
          icon={UserCheck}
          color="text-purple-500"
          subtitle="All active"
          href="/dashboard/teachers"
        />
        <StatCard
          title="Total Revenue"
          value={mockData.totalRevenue}
          change={mockData.revenueGrowth}
          icon={DollarSign}
          color="text-yellow-500"
          subtitle="This month"
          href="/dashboard/financial"
        />
      </div>

      {/* Charts and Analytics Section */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Revenue Chart */}
        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Revenue Trends
            </CardTitle>
            <CardDescription>
              Monthly revenue performance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockData.monthlyRevenue.map((item, _index) => (
                <div key={item.month} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{item.month}</span>
                  <div className="flex items-center gap-3 flex-1 ml-4">
                    <Progress 
                      value={(item.value / 130000) * 100} 
                      className="flex-1" 
                    />
                    <span className="text-sm text-muted-foreground">
                      ${item.value.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Courses */}
        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Top Performing Courses
            </CardTitle>
            <CardDescription>
              Courses with highest enrollment and completion rates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockData.topCourses.map((course, _index) => (
                <div key={course.name} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{course.name}</span>
                    <span className="text-muted-foreground">{course.students} students</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={course.completion} className="flex-1" />
                    <span className="text-xs text-muted-foreground w-10">
                      {course.completion}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Enhanced Info Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Recent Activities */}
        <Card className="lg:col-span-2 card-hover">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                <CardTitle>Recent Activities</CardTitle>
              </div>
              <Button variant="ghost" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
            </div>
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
              
              <div className="flex items-center justify-between border-b pb-3">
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

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <DollarSign className="h-4 w-4 text-green-500" />
                  <div>
                    <p className="text-sm font-medium">Payment received</p>
                    <p className="text-xs text-muted-foreground">$1,200 from Ahmed Mohammed</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="secondary" className="text-xs">Payment</Badge>
                  <p className="text-xs text-muted-foreground mt-1">3 hours ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions & Management */}
        <div className="space-y-6">
          <Card className="card-hover">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link href="/dashboard/students/add">
                <Button className="w-full justify-start" variant="outline">
                  <Users className="h-4 w-4 mr-2" />
                  Add Student
                </Button>
              </Link>
              <Link href="/dashboard/courses/add">
                <Button className="w-full justify-start" variant="outline">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Add Course
                </Button>
              </Link>
              <Link href="/dashboard/teachers/add">
                <Button className="w-full justify-start" variant="outline">
                  <UserCheck className="h-4 w-4 mr-2" />
                  Add Teacher
                </Button>
              </Link>
              <Link href="/dashboard/users/add">
                <Button className="w-full justify-start" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add User
                </Button>
              </Link>
              <Link href="/dashboard/reports">
                <Button className="w-full justify-start" variant="outline">
                  <FileText className="h-4 w-4 mr-2" />
                  Generate Report
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Recent Payments */}
          <Card className="card-hover">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Recent Payments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockData.recentPayments.map((payment, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{payment.student}</p>
                      <p className="text-xs text-muted-foreground">{payment.course}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-green-600">
                        ${payment.amount.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">{payment.date}</p>
                    </div>
                  </div>
                ))}
              </div>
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

      {/* Notifications and Alerts */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* System Notifications */}
        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              System Notifications
            </CardTitle>
            <CardDescription>
              Important updates and alerts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                <div className="flex-1">
                  <p className="text-sm font-medium">New Feature Available</p>
                  <p className="text-xs text-muted-foreground">
                    Student progress tracking is now available in the courses section.
                  </p>
                </div>
                <Badge variant="secondary" className="text-xs">New</Badge>
              </div>
              
              <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg border-l-4 border-yellow-400">
                <div className="flex-1">
                  <p className="text-sm font-medium">System Maintenance</p>
                  <p className="text-xs text-muted-foreground">
                    Scheduled maintenance on Sunday, 2 AM - 4 AM UTC.
                  </p>
                </div>
                <Badge variant="outline" className="text-xs">Scheduled</Badge>
              </div>
              
              <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border-l-4 border-green-400">
                <div className="flex-1">
                  <p className="text-sm font-medium">Backup Completed</p>
                  <p className="text-xs text-muted-foreground">
                    Daily backup completed successfully at 3:00 AM.
                  </p>
                </div>
                <Badge variant="secondary" className="text-xs">Success</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats Summary */}
        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Quick Statistics
            </CardTitle>
            <CardDescription>
              Key performance indicators at a glance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Student Attendance</span>
                <div className="flex items-center gap-2">
                  <Progress value={92} className="w-20" />
                  <span className="text-sm font-medium">92%</span>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Course Completion</span>
                <div className="flex items-center gap-2">
                  <Progress value={78} className="w-20" />
                  <span className="text-sm font-medium">78%</span>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Payment Collection</span>
                <div className="flex items-center gap-2">
                  <Progress value={89} className="w-20" />
                  <span className="text-sm font-medium">89%</span>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Student Satisfaction</span>
                <div className="flex items-center gap-2">
                  <Progress value={94} className="w-20" />
                  <span className="text-sm font-medium">94%</span>
                </div>
              </div>

              <div className="pt-2 border-t">
                <Link href="/dashboard/reports">
                  <Button className="w-full" variant="outline" size="sm">
                    <FileText className="h-4 w-4 mr-2" />
                    View Detailed Reports
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}