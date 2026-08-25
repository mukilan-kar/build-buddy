import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Logo } from "./Logo";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  backTo?: "/login" | "/onboarding";
};

export function AuthShell({ title, description, children, backTo }: AuthShellProps) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-gradient-calm px-6 pb-10 pt-8">
      {backTo ? (
        <Link
          to={backTo}
          className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-card text-foreground shadow-soft transition-transform active:scale-95"
          aria-label="Go back"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
      ) : null}

      <div className="mb-6 flex flex-col items-center text-center">
        <Logo />
        <h1 className="mt-5 font-heading text-2xl font-bold text-foreground">{title}</h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>

      <div className="rounded-3xl bg-card p-5 shadow-card">{children}</div>
    </div>
  );
}
