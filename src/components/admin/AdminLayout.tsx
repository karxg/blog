import type { ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/projects", label: "Projects", end: false },
  { to: "/admin/audit-log", label: "Audit log", end: false },
];

export function AdminLayout({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className={cn("mx-auto flex h-16 items-center justify-between px-4 sm:px-6", wide ? "max-w-none" : "max-w-6xl")}>
          <div className="flex items-center gap-8">
            <NavLink to="/admin" className="text-[15px] font-semibold tracking-tight text-text-primary">
              Feedback
            </NavLink>
            <nav className="hidden items-center gap-1 sm:flex">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                      isActive ? "bg-surface-hover text-text-primary" : "text-text-secondary hover:text-text-primary",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-text-secondary sm:inline">{user?.email}</span>
            <button
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
              className="text-sm font-medium text-text-secondary hover:text-text-primary"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className={cn("mx-auto px-4 py-8 sm:px-6", wide ? "max-w-none" : "max-w-6xl")}>{children}</main>
    </div>
  );
}
