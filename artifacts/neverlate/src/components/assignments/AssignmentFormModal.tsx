import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { CalendarIcon, Loader2 } from "lucide-react";
import { 
  CreateAssignmentInput,
  UpdateAssignmentInput,
  useCreateAssignment, 
  useUpdateAssignment,
  useGetAssignment,
  getGetAssignmentQueryKey,
  getListAssignmentsQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetTodaysPlanQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

const formSchema = z.object({
  title: z.string().min(1, "Title is required").max(100),
  subject: z.string().min(1, "Subject is required").max(50),
  deadline: z.date({
    required_error: "A deadline is required.",
  }),
  difficulty: z.enum(["easy", "medium", "hard"]),
  estimatedHours: z.coerce.number().min(0.5, "Must be at least 0.5 hours").max(100, "Be realistic"),
});

interface AssignmentFormModalProps {
  assignmentId?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AssignmentFormModal({ assignmentId, open, onOpenChange }: AssignmentFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = !!assignmentId;

  const { data: assignment, isLoading: isLoadingAssignment } = useGetAssignment(
    assignmentId as number,
    { query: { enabled: !!assignmentId && open, queryKey: getGetAssignmentQueryKey(assignmentId as number) } }
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      subject: "",
      difficulty: "medium",
      estimatedHours: 2,
    },
  });

  useEffect(() => {
    if (open && assignment) {
      form.reset({
        title: assignment.title,
        subject: assignment.subject,
        deadline: new Date(assignment.deadline),
        difficulty: assignment.difficulty,
        estimatedHours: assignment.estimatedHours,
      });
    } else if (open && !assignmentId) {
      form.reset({
        title: "",
        subject: "",
        deadline: undefined,
        difficulty: "medium",
        estimatedHours: 2,
      });
    }
  }, [open, assignment, assignmentId, form]);

  const createMutation = useCreateAssignment({
    mutation: {
      onSuccess: () => {
        toast.success("Assignment created!");
        queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTodaysPlanQueryKey() });
        onOpenChange(false);
      },
      onError: () => {
        toast.error("Failed to create assignment.");
      }
    }
  });

  const updateMutation = useUpdateAssignment({
    mutation: {
      onSuccess: () => {
        toast.success("Assignment updated!");
        queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTodaysPlanQueryKey() });
        if (assignmentId) {
          queryClient.invalidateQueries({ queryKey: getGetAssignmentQueryKey(assignmentId) });
        }
        onOpenChange(false);
      },
      onError: () => {
        toast.error("Failed to update assignment.");
      }
    }
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const formattedData = {
      ...values,
      deadline: values.deadline.toISOString(),
    };

    if (isEditing && assignmentId) {
      updateMutation.mutate({
        id: assignmentId,
        data: formattedData as UpdateAssignmentInput,
      });
    } else {
      createMutation.mutate({
        data: formattedData as CreateAssignmentInput,
      });
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Assignment" : "New Assignment"}</DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Update the details of your assignment below." 
              : "Add a new assignment. NEVERLATE.AI will figure out when you should start it."}
          </DialogDescription>
        </DialogHeader>
        {isEditing && isLoadingAssignment ? (
          <div className="flex justify-center items-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Final History Paper" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. HIST 101" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="difficulty"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Difficulty</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select difficulty" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="easy">Easy (Routine)</SelectItem>
                          <SelectItem value="medium">Medium (Standard)</SelectItem>
                          <SelectItem value="hard">Hard (Complex)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="deadline"
                  render={({ field }) => (
                    <FormItem className="flex flex-col pt-2">
                      <FormLabel>Deadline</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date < new Date(new Date().setHours(0, 0, 0, 0))
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="estimatedHours"
                  render={({ field }) => (
                    <FormItem className="pt-2">
                      <FormLabel>Estimated Hours</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.5" min="0.5" {...field} />
                      </FormControl>
                      <FormDescription className="text-xs">
                        How long will this take?
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isEditing ? "Save Changes" : "Create Assignment"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
