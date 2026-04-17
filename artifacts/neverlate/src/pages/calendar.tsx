import { useState, useMemo } from "react";
import { format, isSameDay } from "date-fns";
import { useListAssignments, getListAssignmentsQueryKey } from "@workspace/api-client-react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AssignmentCard } from "@/components/assignments/AssignmentCard";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function CalendarView() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const { data: assignments, isLoading } = useListAssignments({
    query: { queryKey: getListAssignmentsQueryKey() }
  });

  const assignmentsByDate = useMemo(() => {
    if (!assignments) return new Map();
    
    const map = new Map();
    assignments.forEach(assignment => {
      const dateKey = format(new Date(assignment.deadline), 'yyyy-MM-dd');
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey).push(assignment);
    });
    return map;
  }, [assignments]);

  const selectedAssignments = useMemo(() => {
    if (!assignments || !selectedDate) return [];
    
    return assignments.filter(assignment => 
      isSameDay(new Date(assignment.deadline), selectedDate)
    ).sort((a, b) => b.priorityScore - a.priorityScore);
  }, [assignments, selectedDate]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Calendar</h1>
        <p className="text-muted-foreground mt-1">Map out your deadlines and plan your attack.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-12 items-start">
        <Card className="md:col-span-5 lg:col-span-4 sticky top-6">
          <CardContent className="p-4">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="w-full flex justify-center"
              modifiers={{
                hasHigh: (date) => {
                  const key = format(date, 'yyyy-MM-dd');
                  const list = assignmentsByDate.get(key) || [];
                  return list.some((a: any) => a.priority === 'high' && !a.completed);
                },
                hasMedium: (date) => {
                  const key = format(date, 'yyyy-MM-dd');
                  const list = assignmentsByDate.get(key) || [];
                  return list.some((a: any) => a.priority === 'medium' && !a.completed);
                },
                hasLow: (date) => {
                  const key = format(date, 'yyyy-MM-dd');
                  const list = assignmentsByDate.get(key) || [];
                  return list.some((a: any) => a.priority === 'low' && !a.completed);
                },
                hasCompleted: (date) => {
                  const key = format(date, 'yyyy-MM-dd');
                  const list = assignmentsByDate.get(key) || [];
                  return list.length > 0 && list.every((a: any) => a.completed);
                }
              }}
              modifiersStyles={{
                hasHigh: { fontWeight: 'bold', textDecoration: 'underline', textDecorationColor: 'hsl(var(--destructive))', textUnderlineOffset: '4px' },
                hasMedium: { fontWeight: 'bold', textDecoration: 'underline', textDecorationColor: 'hsl(var(--accent))', textUnderlineOffset: '4px' },
                hasLow: { fontWeight: 'bold', textDecoration: 'underline', textDecorationColor: 'rgb(34 197 94)', textUnderlineOffset: '4px' },
                hasCompleted: { textDecoration: 'underline', textDecorationColor: 'hsl(var(--muted-foreground))', textUnderlineOffset: '4px', opacity: 0.8 }
              }}
            />
            
            <div className="mt-6 space-y-3 px-4">
              <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Legend</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-destructive"></div>
                  <span>High Priority</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-accent"></div>
                  <span>Medium Priority</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  <span>Low Priority</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-muted-foreground"></div>
                  <span>Completed</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-7 lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              {selectedDate ? format(selectedDate, "EEEE, MMMM do") : "Select a date"}
            </h2>
            <Badge variant="secondary">
              {selectedAssignments.length} {selectedAssignments.length === 1 ? 'assignment' : 'assignments'}
            </Badge>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-[140px] w-full rounded-xl" />
              <Skeleton className="h-[140px] w-full rounded-xl" />
            </div>
          ) : !selectedDate ? (
            <div className="text-center py-16 px-4">
              <p className="text-muted-foreground">Select a date on the calendar to view assignments.</p>
            </div>
          ) : selectedAssignments.length === 0 ? (
            <div className="text-center py-16 px-4 bg-card rounded-xl border border-dashed">
              <div className="bg-primary/5 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarDays className="h-8 w-8 text-primary/40" />
              </div>
              <h3 className="text-lg font-medium text-foreground">Nothing due</h3>
              <p className="text-muted-foreground mt-1 max-w-sm mx-auto">
                You have no assignments due on this date.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {selectedAssignments.map(assignment => (
                <AssignmentCard key={assignment.id} assignment={assignment} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
