import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-primary shadow-card">
        <Sparkles className="h-6 w-6 text-primary-foreground" aria-hidden="true" />
      </span>
      {showWordmark ? (
        <span className="font-heading text-2xl font-extrabold tracking-tight text-foreground">
          Mind<span className="text-primary">Lift</span>
        </span>
      ) : null}
    </div>
  );
}
