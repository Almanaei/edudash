export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome to your educational institute dashboard
        </p>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
          <div className="text-2xl font-bold">1,234</div>
          <p className="text-sm text-muted-foreground">Total Students</p>
        </div>
        
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
          <div className="text-2xl font-bold">45</div>
          <p className="text-sm text-muted-foreground">Total Courses</p>
        </div>
        
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
          <div className="text-2xl font-bold">67</div>
          <p className="text-sm text-muted-foreground">Total Teachers</p>
        </div>
        
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
          <div className="text-2xl font-bold">$125,000</div>
          <p className="text-sm text-muted-foreground">Total Revenue</p>
        </div>
      </div>
    </div>
  )
}