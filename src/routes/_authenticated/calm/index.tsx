import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/mindlift/AppShell";
import { ComingSoon } from "@/components/mindlift/SectionCard";

export const Route = createFileRoute("/_authenticated/calm/")({
  head: () => ({
    meta: [
      { title: "Calm — MindLift" },
      {
        name: "description",
        content: "Breathing exercises and grounding activities to help you settle and feel calmer.",
      },
      { property: "og:title", content: "Calm — MindLift" },
      { property: "og:description", content: "Breathe, ground yourself and ease tension." },
    ],
  }),
  component: CalmPage,
});

function CalmPage() {
  return (
    <AppShell title="Calm" subtitle="Slow down for a moment">
      <div className="space-y-5">
        <div className="flex flex-col items-center rounded-3xl bg-card p-8 shadow-card">
          <span className="flex h-32 w-32 animate-breathe items-center justify-center rounded-full bg-gradient-sage shadow-card">
            <span className="font-heading text-base font-bold text-sage-foreground">Breathe</span>
          </span>
          <p className="mt-6 text-center text-sm leading-relaxed text-muted-foreground">
            Follow the circle. Inhale as it grows, exhale as it softens.
          </p>
        </div>
        <ComingSoon
          title="Guided breathing & activities"
          description="Box breathing, 4-7-8, body scan and grounding sessions with timers are on the way."
        />
      </div>
    </AppShell>
  );
}
