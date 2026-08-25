import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { User } from "lucide-react";
import { BottomNav } from "./BottomNav";

type AppShellProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  showProfile?: boolean;
};

export function AppShell({ title, subtitle, children, showProfile = true }: AppShellProps) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-gradient-calm">
      <header className="sticky top-0 z-30 bg-background/80 px-5 pb-3 pt-6 backdrop-blur">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground">{title}</h1>
            {subtitle ? (
              <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          {showProfile ? (
            <Link
              to="/profile"
              aria-label="Open profile"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary shadow-soft transition-transform active:scale-95"
            >
              <User className="h-5 w-5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </header>

      <main className="flex-1 px-5 pb-28 pt-2">{children}</main>

      <BottomNav />
    </div>
  );
}
