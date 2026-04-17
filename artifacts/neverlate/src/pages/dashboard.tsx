import { useState } from "react";
import { format } from "date-fns";
import { 
  useGetDashboardSummary, 
  useGetTodaysPlan,
  getGetDashboardSummaryQueryKey,
  getGetTodaysPlanQueryKey
} from "@workspace/api-client-react";
import { 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ListTodo, 
  CalendarDays,
  Flame,
  ArrowRight
} from "lucide-react";
import { Link } from "wouter";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AssignmentCard } from "@/components/assignments/AssignmentCard";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey() }
  });

  const { data: todaysPlan, isLoading: isLoadingPlan } = useGetTodaysPlan({
    query: { queryKey: getGetTodaysPlanQueryKey() }
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Mission Control</h1>
        <p className="text-muted-foreground mt-1">Here is what you need to focus on right now.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <SummaryCard 
          title="Total Active" 
          value={summary?.totalAssignments ?? 0}
          subtitle={`${summary?.completedAssignments ?? 0} completed`}
          icon={<ListTodo className="h-4 w-4 text-muted-foreground" />}
          isLoading={isLoadingSummary}
        />
        <SummaryCard 
          title="Due This Week" 
          value={summary?.dueThisWeekCount ?? 0}
          subtitle={`${summary?.dueTodayCount ?? 0} due today`}
          icon={<CalendarDays className="h-4 w-4 text-muted-foreground" />}
          isLoading={isLoadingSummary}
        />
        <SummaryCard 
          title="High Priority" 
          value={summary?.highPriorityCount ?? 0}
          subtitle="Needs attention"
          icon={<Flame className="h-4 w-4 text-destructive" />}
          isLoading={isLoadingSummary}
          alert={summary?.highPriorityCount && summary.highPriorityCount > 0 ? true : false}
        />
        <SummaryCard 
          title="Overdue" 
          value={summary?.overdueAssignments ?? 0}
          subtitle="Past deadline"
          icon={<AlertCircle className="h-4 w-4 text-destructive" />}
          isLoading={isLoadingSummary}
          alert={summary?.overdueAssignments && summary.overdueAssignments > 0 ? true : false}
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Today's Plan */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Today's Flight Plan</h2>
            <Button variant="outline" size="sm" asChild>
              <Link href="/assignments">View All <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </div>
          
          {isLoadingPlan ? (
            <div className="space-y-4">
              <Skeleton className="h-[120px] w-full rounded-xl" />
              <Skeleton className="h-[120px] w-full rounded-xl" />
            </div>
          ) : !todaysPlan || todaysPlan.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <CheckCircle2 className="h-12 w-12 text-green-500 mb-4 opacity-50" />
                <h3 className="text-lg font-semibold">You are clear for takeoff</h3>
                <p className="text-muted-foreground text-sm max-w-sm mt-2">
                  No critical assignments need your attention today. Take a break or get ahead on future work.
                </p>
                <Button className="mt-6" asChild>
                  <Link href="/assignments">Check future assignments</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {todaysPlan.map((plan) => (
                <div key={plan.assignment.id} className="relative">
                  {/* The AI Reasoning Card */}
                  <div className="absolute -left-3 top-4 bottom-4 w-1 bg-primary rounded-full"></div>
                  <div className="mb-2 ml-4">
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 mb-2">
                      <Clock className="h-3 w-3 mr-1" />
                      Suggested: {plan.suggestedHours}h today
                    </Badge>
                    <p className="text-sm font-medium text-muted-foreground mb-3">{plan.reason}</p>
                  </div>
                  {/* The actual assignment */}
                  <div className="ml-4">
                    <AssignmentCard assignment={plan.assignment} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Stats Breakdown */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight">Radar Breakdown</h2>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                By Subject
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/6" />
                </div>
              ) : summary?.bySubject && summary.bySubject.length > 0 ? (
                <div className="space-y-3">
                  {summary.bySubject.map((sub) => (
                    <div key={sub.subject} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{sub.subject}</span>
                      <Badge variant="secondary">{sub.count}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No data available.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                By Difficulty
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
              ) : summary?.byDifficulty && summary.byDifficulty.length > 0 ? (
                <div className="space-y-3">
                  {summary.byDifficulty.map((diff) => (
                    <div key={diff.difficulty} className="flex items-center justify-between">
                      <span className="text-sm font-medium capitalize">{diff.difficulty}</span>
                      <Badge variant="secondary">{diff.count}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No data available.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ 
  title, 
  value, 
  subtitle, 
  icon, 
  isLoading,
  alert
}: { 
  title: string; 
  value: number; 
  subtitle: string; 
  icon: React.ReactNode;
  isLoading: boolean;
  alert?: boolean;
}) {
  return (
    <Card className={alert ? "border-destructive/50 bg-destructive/5" : ""}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-16 mb-1" />
        ) : (
          <div className={`text-2xl font-bold ${alert ? "text-destructive" : ""}`}>
            {value}
          </div>
        )}
        <p className="text-xs text-muted-foreground mt-1">
          {subtitle}
        </p>
      </CardContent>
    </Card>
  );
}
