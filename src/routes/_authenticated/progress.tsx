import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/mindlift/AppShell";
import { ComingSoon } from "@/components/mindlift/SectionCard";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => ({
    meta: [
      { title: "Progress — MindLift" },
      {
        name: "description",
        content: "See your mood trends, streaks and personal goals as your MindLift journey grows.",
      },
      { property: "og:title", content: "Progress — MindLift" },
      { property: "og:description", content: "Mood trends, streaks and goals in one calm view." },
    ],
  }),
  component: ProgressPage;
});

function ProgressPage() {
  return (
    <AppShell title="Progress" subtitle="Your journey, gently tracked">
      <ComingSoon
        title="Insights & goals"
        description="Mood trends, streaks, goal milestones and weekly summaries are coming next."
      />
    </AppShell>
  );
}
