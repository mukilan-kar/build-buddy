import { Link } from "@tanstack/react-router";
import { Home, BookHeart, Wind, Sprout, ChartLine } from "lucide-react";

const items = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/journal", label: "Journal", icon: BookHeart },
  { to: "/calm", label: "Calm", icon: Wind },
  { to: "/grow", label: "Grow", icon: Sprout },
  { to: "/progress", label: "Progress", icon: ChartLine },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t border-border bg-card/95 shadow-float backdrop-blur safe-bottom"
    >
      <ul className="flex items-stretch justify-between px-2 pt-2">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <Link
              to={to}
              className="flex min-h-12 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors active:bg-muted"
              activeProps={{ className: "text-primary" }}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={
                      isActive
                        ? "flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft"
                        : "flex h-8 w-8 items-center justify-center rounded-full"
                    }
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  {label}
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
