import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, GitPullRequest, Settings as SettingsIcon, ChevronLeft, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const loc = useLocation();

  const navItems = [
    { title: "Dashboard", icon: LayoutDashboard, path: "/" },
    { title: "Reviews", icon: GitPullRequest, path: "/reviews" },
    { title: "Settings", icon: SettingsIcon, path: "/settings" },
  ];

  return (
    <aside
      className={cn("border-r border-border bg-card transition-all duration-200", collapsed ? "w-16" : "w-64")}
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          {!collapsed && (
            <button
              className="font-semibold text-left hover:opacity-80"
              onClick={() => window.location.reload()}
              title="Reload"
            >
              AI Code Review
            </button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setCollapsed(!collapsed)} className="h-8 w-8 p-0">
            <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          </Button>
        </div>

        <nav className="flex-1 space-y-1 p-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = loc.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-muted",
                  active && "bg-[hsl(var(--accent))] text-white",
                  collapsed && "justify-center"
                )}
              >
                <Icon className="h-4 w-4" />
                {!collapsed && <span>{item.title}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
            <div className="h-8 w-8 rounded-full bg-muted grid place-items-center">
              <User className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div>
                <div className="text-sm font-medium">You</div>
                <div className="text-xs text-muted-foreground">Logged in</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
