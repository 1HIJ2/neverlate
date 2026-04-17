import { Link, useLocation } from "wouter";
import { LayoutDashboard, ListTodo, CalendarDays, MessageSquareText } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Assignments", href: "/assignments", icon: ListTodo },
  { name: "Calendar", href: "/calendar", icon: CalendarDays },
  { name: "Study Chat", href: "/chat", icon: MessageSquareText },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <div className="hidden w-64 border-r bg-card md:flex flex-col">
        <div className="flex h-16 shrink-0 items-center px-6 border-b">
          <h1 className="text-xl font-bold tracking-tight text-primary">NEVERLATE.AI</h1>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "group flex items-center rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover-elevate",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon
                  className={cn(
                    "mr-3 h-5 w-5 flex-shrink-0 transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  )}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t">
          <div className="bg-primary/5 rounded-lg p-4 text-sm">
            <p className="font-medium text-primary mb-1">Stay on track</p>
            <p className="text-muted-foreground text-xs leading-relaxed">
              Your future self will thank you.
            </p>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto bg-background/50">
          <div className="mx-auto max-w-6xl p-4 md:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
