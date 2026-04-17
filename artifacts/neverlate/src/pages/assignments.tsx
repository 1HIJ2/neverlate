import { useState, useMemo } from "react";
import { Plus, Filter, Search } from "lucide-react";
import { useListAssignments, getListAssignmentsQueryKey } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssignmentCard } from "@/components/assignments/AssignmentCard";
import { AssignmentFormModal } from "@/components/assignments/AssignmentFormModal";

export default function Assignments() {
  const { data: assignments, isLoading } = useListAssignments({
    query: { queryKey: getListAssignmentsQueryKey() }
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "completed">("active");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredAssignments = useMemo(() => {
    if (!assignments) return [];
    
    return assignments.filter(assignment => {
      // Status filter
      if (statusFilter === "active" && assignment.completed) return false;
      if (statusFilter === "completed" && !assignment.completed) return false;
      
      // Priority filter
      if (priorityFilter !== "all" && assignment.priority !== priorityFilter) return false;
      
      // Search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          assignment.title.toLowerCase().includes(query) ||
          assignment.subject.toLowerCase().includes(query)
        );
      }
      
      return true;
    }).sort((a, b) => {
      // Sort by urgency/priority by default
      if (statusFilter === "completed") {
        return new Date(b.deadline).getTime() - new Date(a.deadline).getTime();
      }
      return b.priorityScore - a.priorityScore;
    });
  }, [assignments, searchQuery, statusFilter, priorityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Assignments</h1>
          <p className="text-muted-foreground mt-1">Manage your workload and track deadlines.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          New Assignment
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 bg-card p-2 rounded-lg border shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search assignments..."
            className="pl-9 bg-background w-full border-none shadow-none focus-visible:ring-1"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[140px] bg-background">
              <div className="flex items-center gap-2">
                <Filter className="h-3 w-3" />
                <SelectValue placeholder="Priority" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="high">High Priority</SelectItem>
              <SelectItem value="medium">Medium Priority</SelectItem>
              <SelectItem value="low">Low Priority</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="all">Everything</TabsTrigger>
        </TabsList>
        
        <TabsContent value={statusFilter} className="mt-0">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-[140px] w-full rounded-xl" />
              <Skeleton className="h-[140px] w-full rounded-xl" />
              <Skeleton className="h-[140px] w-full rounded-xl" />
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="text-center py-20 px-4 border rounded-xl bg-card/50">
              <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Filter className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">No assignments found</h3>
              <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
                {searchQuery 
                  ? "We couldn't find any assignments matching your search criteria." 
                  : statusFilter === "active" 
                    ? "You have no active assignments! Time to relax or get ahead."
                    : "No assignments match the current filters."}
              </p>
              {searchQuery && (
                <Button variant="outline" className="mt-4" onClick={() => setSearchQuery("")}>
                  Clear Search
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
              {filteredAssignments.map((assignment) => (
                <AssignmentCard key={assignment.id} assignment={assignment} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AssignmentFormModal open={isModalOpen} onOpenChange={setIsModalOpen} />
    </div>
  );
}
