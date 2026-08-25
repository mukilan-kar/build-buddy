import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-3xl bg-card p-5 shadow-card", className)}>{children}</section>
  );
}

export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <SectionCard className="text-center">
      <h2 className="font-heading text-lg font-bold text-foreground">{title}</h2>
      <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      <span className="mt-4 inline-flex items-center rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-secondary-foreground">
        Coming in the next phase
      </span>
    </SectionCard>
  );
}
