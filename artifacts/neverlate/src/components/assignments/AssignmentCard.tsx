import { useState } from "react";
import { format, addDays } from "date-fns";
import { CalendarIcon, Clock, AlertCircle, CheckCircle2, ChevronRight, MoreVertical } from "lucide-react";
import { 
  Assignment, 
  useUpdateAssignment, 
  useDeleteAssignment,
  getListAssignmentsQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetTodaysPlanQueryKey
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AssignmentFormModal } from "./AssignmentFormModal";

interface AssignmentCardProps {
  assignment: Assignment;
}

export function AssignmentCard({ assignment }: AssignmentCardProps) {
  const queryClient = useQueryClient();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  const updateMutation = useUpdateAssignment({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTodaysPlanQueryKey() });
      }
    }
  });

  const deleteMutation = useDeleteAssignment({
    mutation: {
      onSuccess: () => {
        toast.success("Assignment deleted");
        queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTodaysPlanQueryKey() });
      }
    }
  });

  const handleToggleComplete = () => {
    updateMutation.mutate({
      id: assignment.id,
      data: { completed: !assignment.completed }
    });
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this assignment?")) {
      deleteMutation.mutate({ id: assignment.id });
    }
  };

  const priorityColors = {
    high: "bg-destructive/10 text-destructive border-destructive/20",
    medium: "bg-accent/10 text-accent border-accent/20",
    low: "bg-green-500/10 text-green-600 border-green-500/20"
  };

  const difficultyColors = {
    hard: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    medium: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    easy: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
  };

  const isUrgent = assignment.daysUntilDeadline <= 1 && !assignment.completed;
  const shouldStartNow = assignment.startDaysBeforeDeadline >= assignment.daysUntilDeadline && !assignment.completed;

  return (
    <>
      <Card className={cn(
        "transition-all duration-200 overflow-hidden group",
        assignment.completed ? "opacity-60 grayscale-[0.5]" : "hover-elevate",
        isUrgent && !assignment.completed ? "border-destructive shadow-[0_0_0_1px_hsl(var(--destructive))]" : ""
      )}>
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <div className="pt-1">
              <Checkbox 
                checked={assignment.completed} 
                onCheckedChange={handleToggleComplete}
                className={cn(
                  "h-5 w-5 transition-all",
                  assignment.completed ? "data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500" : ""
                )}
              />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className={cn(
                    "font-semibold text-base line-clamp-1",
                    assignment.completed ? "line-through text-muted-foreground" : "text-foreground"
                  )}>
                    {assignment.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{assignment.subject}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge variant="outline" className={cn("capitalize px-2 py-0.5", priorityColors[assignment.priority])}>
                    {assignment.priority} Priority
                  </Badge>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity -mr-2">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setIsEditModalOpen(true)}>
                        Edit Details
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleDelete} className="text-destructive focus:text-destructive">
                        Delete Assignment
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-sm">
                <div className={cn(
                  "flex items-center gap-1.5",
                  assignment.isOverdue && !assignment.completed ? "text-destructive font-medium" : "text-muted-foreground"
                )}>
                  <CalendarIcon className="h-4 w-4" />
                  <span>
                    Due {format(new Date(assignment.deadline), "MMM d, h:mm a")}
                    {assignment.daysUntilDeadline > 0 && ` (${assignment.daysUntilDeadline}d left)`}
                    {assignment.daysUntilDeadline === 0 && ` (Today)`}
                  </span>
                </div>
                
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>~{assignment.estimatedHours}h est.</span>
                </div>

                <Badge variant="secondary" className={cn("text-xs font-normal", difficultyColors[assignment.difficulty])}>
                  {assignment.difficulty}
                </Badge>
              </div>

              {!assignment.completed && shouldStartNow && (
                <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium bg-accent/15 text-accent-foreground px-2.5 py-1 rounded-md">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {assignment.isOverdue ? "OVERDUE — FIX THIS NOW" : "START NOW — Don't wait"}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      
      <AssignmentFormModal 
        assignmentId={assignment.id} 
        open={isEditModalOpen} 
        onOpenChange={setIsEditModalOpen} 
      />
    </>
  );
}
